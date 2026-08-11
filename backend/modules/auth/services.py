# Auth business logic

import logging
import secrets
from datetime import datetime, timedelta, timezone
from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from passlib.context import CryptContext
from authlib.integrations.httpx_client import AsyncOAuth2Client
import jwt

from core.config import settings
from core.redis import redis_manager
from modules.auth import schemas as auth_schemas
from modules.auth import repository as auth_repo

# Setup isolated logger for security auditing
logger = logging.getLogger("nexdb.auth.services")

# Password hashing context configuration (Bcrypt)
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

PASSWORD_RESET_TTL_SECONDS = 15 * 60
PASSWORD_RESET_MESSAGE = "If an account exists for that email, password reset instructions have been generated."


def hash_password(password: str) -> str:
    """Generates a secure salted Bcrypt hash from a plaintext string."""
    return pwd_context.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Validates an inbound plain text string against a stored database hash."""
    return pwd_context.verify(plain_password, hashed_password)


def create_access_token(data: dict, expires_delta: timedelta | None = None) -> str:
    """
    Constructs a cryptographically signed JSON Web Token (JWT).
    Enforces expiration claims using timezone-aware constraints.
    """
    to_encode = data.copy()

    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)

    # Inject expiration claim into payload token block
    to_encode.update({"exp": int(expire.timestamp())})

    # Signs the token block using the SHA256 architecture
    encoded_jwt = jwt.encode(to_encode, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)
    return encoded_jwt


async def register_user(db: AsyncSession, user_data: auth_schemas.UserCreate):
    """
    Orchestrates the verification, encryption, and storage pipeline for registration.
    """
    existing_email = await auth_repo.get_user_by_email(db, email=user_data.email)
    if existing_email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The requested email address is already bound to another account."
        )

    existing_username = await auth_repo.get_user_by_username(db, username=user_data.username)
    if existing_username:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The requested username is taken. Choose an alternative variant."
        )

    secure_password_hash = hash_password(user_data.password)

    new_user = await auth_repo.create_user(
        db,
        email=user_data.email,
        username=user_data.username,
        full_name=user_data.full_name,
        hashed_password=secure_password_hash
    )

    logger.info(f"User registration success. User ID: {new_user.userid}")
    return new_user


async def authenticate_user(db: AsyncSession, credentials: auth_schemas.UserLogin) -> dict:
    """
    Validates inbound lifecycle records and returns access token claims.
    """
    user = await auth_repo.get_user_by_email_or_username(db, identifier=credentials.email_or_username)

    invalid_credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Incorrect username, email, or authentication security key phrase.",
        headers={"WWW-Authenticate": "Bearer"},
    )

    if not user:
        raise invalid_credentials_exception

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This user entity account has been locked or suspended."
        )

    if not verify_password(credentials.password, user.hashed_password):
        logger.warning(f"Failed password validation attempt recorded against Username: {user.username}")
        raise invalid_credentials_exception

    token_claims = {
        "sub": str(user.userid),
        "username": user.username,
        "email": user.email
    }

    access_token = create_access_token(data=token_claims)

    return {
        "access_token": access_token,
        "token_type": "bearer"
    }


async def authenticate_google_user(db: AsyncSession, auth_code: str, redirect_uri: str) -> dict:
    """
    Exchanges an inbound Google auth code for profile info using Authlib's Async Client.
    Implements Just-In-Time (JIT) provisioning for non-existent local database users.
    """
    # 1. Exchange the Authorization Code for access and ID tokens via Authlib
    async with AsyncOAuth2Client(
        client_id=settings.GOOGLE_CLIENT_ID,
        client_secret=settings.GOOGLE_CLIENT_SECRET
    ) as client:
        try:
            token_endpoint = "https://googleapis.com"
            token_response = await client.fetch_token(
                url=token_endpoint,
                code=auth_code,
                redirect_uri=redirect_uri,
                grant_type="authorization_code"
            )
        except Exception as e:
            logger.error(f"Google OAuth token exchange handshake failed: {str(e)}")
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Failed to authenticate validation parameters with Google OpenID token servers."
            )

    # 2. Extract profile payloads from the signed id_token
    id_token = token_response.get("id_token")
    if not id_token:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Google authorization server did not return a valid OIDC identity token token block."
        )

    try:
        # Decode without verification checks since we fetched it securely directly from Google's endpoint via TLS
        user_info = jwt.decode(id_token, options={"verify_signature": False})
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Identity payload block parsing error. Token structure is corrupted."
        )

    email = user_info.get("email")
    google_name = user_info.get("name", "").replace(" ", "").lower()
    full_name = user_info.get("name", "") or email.split("@")[0]
    avatar_url = user_info.get("picture", "")

    if not email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Google scope constraints did not provide a primary user email identifier."
        )

    # 3. Check database to evaluate if user account profile already exists
    user = await auth_repo.get_user_by_email(db, email=email)

    if not user:
        # Just-In-Time (JIT) User Account Provisioning Setup
        # Create a unique username if Google's default name collides inside the system
        base_username = google_name if google_name else email.split("@")[0]
        username = base_username
        counter = 1

        while await auth_repo.get_user_by_username(db, username=username):
            username = f"{base_username}{counter}"
            counter += 1

        # Use an unmatchable blank string block since password parameters don't apply to SSO strategies
        placeholder_hash = hash_password(f"SSO_BOUND_SECRET_{settings.JWT_SECRET_KEY}")

        user = await auth_repo.create_user(
            db,
            email=email,
            username=username,
            full_name=full_name,
            hashed_password=placeholder_hash
        )

        # Manually link the third-party avatar provided during creation through the repository boundary.
        await auth_repo.update_user(db, userid=user.userid, avatar_url=avatar_url)
        logger.info(f"Dynamically provisioned new local database account via Google SSO. User ID: {user.userid}")

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This user entity account has been locked or suspended by administrator routines."
        )

    # 4. Synthesize the local platform JWT access claims mapping
    token_claims = {
        "sub": str(user.userid),
        "username": user.username,
        "email": user.email
    }

    access_token = create_access_token(data=token_claims)

    return {
        "access_token": access_token,
        "token_type": "bearer"
    }


async def request_password_reset(db: AsyncSession, email: str) -> dict:
    token = secrets.token_urlsafe(32)
    user = await auth_repo.get_user_by_email(db, email=email)

    if user:
        redis_key = f"pwreset:{token}"
        await redis_manager.client.setex(redis_key, PASSWORD_RESET_TTL_SECONDS, str(user.userid))

    # DEV-ONLY: return the token directly until an email service exists. Do not ship this behavior.
    logger.warning("Temporary dev-only password reset token returned directly in API response.")
    return {
        "message": PASSWORD_RESET_MESSAGE,
        "reset_token": token,
    }


async def reset_password(db: AsyncSession, reset_token: str, new_password: str) -> dict:
    redis_key = f"pwreset:{reset_token}"
    user_id = await redis_manager.client.get(redis_key)
    if not user_id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Reset token is invalid or expired")

    secure_password_hash = hash_password(new_password)
    user = await auth_repo.update_user(db, userid=int(user_id), hashed_password=secure_password_hash)
    if not user:
        await redis_manager.client.delete(redis_key)
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Reset token is invalid or expired")

    await redis_manager.client.delete(redis_key)
    # Known limitation: existing JWTs are stateless and remain valid until their normal expiration.
    return {"message": "Password reset successfully."}

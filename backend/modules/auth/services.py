# Auth business logic

import logging
from datetime import datetime, timedelta, timezone
from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from authlib.integrations.httpx_client import AsyncOAuth2Client

from core.config import settings
from core.security import hash_password, verify_password, create_access_token, create_refresh_token
from modules.auth import schemas as auth_schemas
from modules.auth import repository as auth_repo

# Setup isolated logger for security auditing
logger = logging.getLogger("nexdb.auth.services")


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
        hashed_password=secure_password_hash
    )
    
    logger.info(f"User registration success. User ID: {new_user.userid}")
    return new_user


async def authenticate_user(db: AsyncSession, credentials: auth_schemas.UserLogin) -> dict:
    """
    Validates inbound lifecycle records and returns access token claims plus refresh token.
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
        "email": user.email,
        "type": "access"
    }

    access_token = create_access_token(data=token_claims)
    refresh_token = create_refresh_token(data={"sub": str(user.userid), "type": "refresh"})
    
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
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
            # CORRECTED: Use official Google OAuth 2.0 token endpoint
            token_endpoint = "https://oauth2.googleapis.com/token"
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

        access_token = token_response.get("access_token")
        if not access_token:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Google authorization server did not return an access token."
            )

        try:
            userinfo_endpoint = "https://openidconnect.googleapis.com/v1/userinfo"
            userinfo_response = await client.get(
                userinfo_endpoint,
                headers={"Authorization": f"Bearer {access_token}"}
            )
            user_info = userinfo_response.json()
        except Exception as e:
            logger.error(f"Failed to fetch Google user info: {str(e)}")
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Unable to retrieve valid user profile information from Google."
            )

        if not isinstance(user_info, dict):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Received malformed user profile data from Google."
            )

    email = user_info.get("email")
    google_name = user_info.get("name", "").replace(" ", "").lower()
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
            hashed_password=placeholder_hash
        )
        
        # Manually link the third-party avatar provided during creation
        user.avatar_url = avatar_url
        db.add(user)
        await db.flush()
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
        "email": user.email,
        "type": "access"
    }

    access_token = create_access_token(data=token_claims)
    refresh_token = create_refresh_token(data={"sub": str(user.userid), "type": "refresh"})
    
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer"
    }

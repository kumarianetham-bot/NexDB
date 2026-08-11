from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.ext.asyncio import AsyncSession
from core.database import get_db
from core.security import get_current_user_id, limiter
from modules.auth import repository as auth_repo
from modules.auth import services as auth_services
from modules.auth import schemas as auth_schemas

router = APIRouter(
    prefix="/auth",
    tags=["Authentication Layout"],
    responses={
        status.HTTP_404_NOT_FOUND: {"description": "Resource identifier not found"},
        status.HTTP_429_TOO_MANY_REQUESTS: {"description": "Rate limit exceeded"}
    },
)


@router.post(
    "/register", 
    response_model=auth_schemas.UserRespond, 
    status_code=status.HTTP_201_CREATED,
    summary="Register a new system user"
)
@limiter.limit("3/minute")
async def register(
    request: Request,
    user_in: auth_schemas.UserCreate, 
    db: AsyncSession = Depends(get_db)
):
    """
    Registers a unique user credential block into the database system.
    
    - **Enforces**: Email and Username uniqueness constraints.
    - **Security**: Strict rate-limiting applied to prevent account creation flooding.
    """
    return await auth_services.register_user(db=db, user_data=user_in)


@router.post(
    "/login", 
    response_model=auth_schemas.Token, 
    status_code=status.HTTP_200_OK,
    summary="Authenticate credentials and retrieve access tokens"
)
@limiter.limit("5/minute")
async def login(
    request: Request,
    credentials_in: auth_schemas.UserLogin, 
    db: AsyncSession = Depends(get_db)
):
    """
    Validates plain text client credentials against crypto-hashed blocks.
    
    - **Returns**: A short-lived JSON Web Token (JWT) bearer string upon match success.
    - **Security**: Strictly rate-limited to mitigate aggressive dictionary attacks.
    """
    return await auth_services.authenticate_user(db=db, credentials=credentials_in)


@router.post(
    "/google/callback", 
    response_model=auth_schemas.Token, 
    status_code=status.HTTP_200_OK,
    summary="Handle Google OAuth redirection token exchange"
)
@limiter.limit("5/minute")
async def google_callback(
    request: Request,
    payload: auth_schemas.GoogleAuthCallbackPayload, # Nouveau schéma de validation
    db: AsyncSession = Depends(get_db)
):
    """
    Exchanges a front-end intercepted Google authorization code for a system JWT.
    
    - **Step 1**: Receives authorization parameters.
    - **Step 2**: Delegates token validations and JIT provisioning to auth services.
    """
    return await auth_services.authenticate_google_user(
        db=db, 
        auth_code=payload.code, 
        redirect_uri=payload.redirect_uri
    )


@router.get(
    "/me",
    response_model=auth_schemas.UserRespond,
    status_code=status.HTTP_200_OK,
    summary="Fetch the authenticated user's profile",
)
async def get_me(
    db: AsyncSession = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id),
):
    user = await auth_repo.get_user_by_id(db, userid=current_user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    return user


@router.post(
    "/forgot-password",
    response_model=auth_schemas.ForgotPasswordResponse,
    status_code=status.HTTP_200_OK,
    summary="Request a password reset token",
)
async def forgot_password(
    payload: auth_schemas.ForgotPasswordRequest,
    db: AsyncSession = Depends(get_db),
):
    return await auth_services.request_password_reset(db=db, email=str(payload.email))


@router.post(
    "/reset-password",
    status_code=status.HTTP_200_OK,
    summary="Reset a password with a short-lived token",
)
async def reset_password(
    payload: auth_schemas.ResetPasswordRequest,
    db: AsyncSession = Depends(get_db),
):
    return await auth_services.reset_password(
        db=db,
        reset_token=payload.reset_token,
        new_password=payload.new_password,
    )

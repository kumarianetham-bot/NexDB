from datetime import datetime
from typing import Optional
from pydantic import BaseModel, EmailStr, Field, ConfigDict


class UserBase(BaseModel):
    """
    Core metadata container configuration.
    Enables smooth mapping conversion from SQLAlchemy ORM entities to JSON.
    """
    model_config = ConfigDict(from_attributes=True)


class UserCreate(UserBase):

    email: EmailStr = Field(..., description="Valid and unique user email address")
    username: str = Field(..., min_length=3, max_length=50, pattern=r"^[a-zA-Z0-9_-]+$")
    full_name: str = Field(..., min_length=1, max_length=100, description="Display name, spaces allowed")
    password: str = Field(..., min_length=8, max_length=128, description="Plaintext password to hash in services")


class UserLogin(BaseModel):

    email_or_username: str = Field(..., description="Can accept plain username or registered email")
    password: str = Field(..., description="Plaintext password to evaluate against DB hash")


class UserRespond(UserBase):

    userid: int = Field(..., description="Database primary unique identifier")
    username: str = Field(..., min_length=3, max_length=50)
    full_name: str = Field(..., description="Display name, spaces allowed")
    email: EmailStr
    avatar_url: str = Field("", description="Cloudinary media source locator")
    bio: str = Field("", max_length=500)
    is_active: bool = Field(True)
    created_at: datetime = Field(..., alias="created_at") # Fixes typo 'creat_at'
    updated_at: datetime = Field(..., alias="updated_at") # Fixes typo 'update_at'


class Token(BaseModel):

    access_token: str = Field(..., description="Cryptographic secure string block")
    token_type: str = Field("bearer", description="Standard token delivery protocol format")


class TokenData(BaseModel):

    userid: Optional[int] = None
    username: Optional[str] = None
    email: Optional[str] = None


class GoogleAuthCallbackPayload(BaseModel):

    code: str = Field(..., description="The authorization code string issued by Google's client screen")
    redirect_uri: str = Field(..., description="The matching callback configuration URI bound during initialization")


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ForgotPasswordResponse(BaseModel):
    """
    TODO: remove reset_token from this response once real email sending exists.
    Returning it directly is a temporary local-development behavior only.
    """
    message: str
    reset_token: str


class ResetPasswordRequest(BaseModel):
    reset_token: str
    new_password: str = Field(..., min_length=8)

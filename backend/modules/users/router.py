from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from fastapi.encoders import jsonable_encoder
from sqlalchemy.ext.asyncio import AsyncSession

from core.cloudinary_client import CloudinaryNotConfiguredError, upload_image
from core.database import get_db
from core.security import get_current_user_id
from modules.auth import repository as auth_repo
from modules.auth.schemas import UserRespond
from modules.users.schemas import AvatarUploadResponse, UpdateProfileRequest

router = APIRouter(prefix="/users", tags=["Users"])


@router.patch("/me", response_model=UserRespond)
async def update_me(
    payload: UpdateProfileRequest,
    db: AsyncSession = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id),
):
    user = await auth_repo.update_user(
        db,
        userid=current_user_id,
        full_name=payload.full_name,
        bio=payload.bio,
    )
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    return jsonable_encoder(user)


@router.post("/me/avatar", response_model=AvatarUploadResponse)
async def upload_my_avatar(
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id),
):
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Avatar must be an image")

    try:
        avatar_url = await upload_image(file)
    except CloudinaryNotConfiguredError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc

    user = await auth_repo.update_user(db, userid=current_user_id, avatar_url=avatar_url)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    return jsonable_encoder({"avatar_url": avatar_url})

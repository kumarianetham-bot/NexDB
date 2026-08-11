from fastapi import UploadFile

import cloudinary
import cloudinary.uploader

from core.config import settings


class CloudinaryNotConfiguredError(Exception):
    pass


async def upload_image(file: UploadFile) -> str:
    if not settings.CLOUDINARY_URL:
        raise CloudinaryNotConfiguredError("Cloudinary not configured")

    cloudinary.config(cloudinary_url=settings.CLOUDINARY_URL, secure=True)
    await file.seek(0)
    result = cloudinary.uploader.upload(file.file, resource_type="image")
    return str(result["secure_url"])

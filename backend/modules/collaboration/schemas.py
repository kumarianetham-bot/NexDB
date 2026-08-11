"""Pydantic schemas for collaboration API payloads and responses."""
from datetime import datetime

from pydantic import BaseModel, Field


class ChatMessageRequest(BaseModel):
    user_id: str = Field(..., min_length=1)
    content: str = Field(..., min_length=1)


class ChatMessageResponse(BaseModel):
    id: str
    deb_id: str
    user_id: str
    content: str
    created_at: datetime


class CommentRequest(BaseModel):
    user_id: str = Field(..., min_length=1)
    content: str = Field(..., min_length=1)
    target_line: int | None = None


class CommentResponse(BaseModel):
    id: str
    deb_id: str
    user_id: str
    target_line: int | None
    content: str
    resolved: bool
    created_at: datetime


class ResolveCommentRequest(BaseModel):
    resolved: bool = True

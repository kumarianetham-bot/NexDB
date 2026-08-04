# Collaboration Pydantic schemas

from datetime import datetime
from typing import List, Optional, Literal
from pydantic import BaseModel, EmailStr, Field, ConfigDict


class InvitePayload(BaseModel):
    """Payload for inviting a collaborator."""
    email: EmailStr = Field(..., description="Email of user to invite")
    role: Literal["viewer", "editor", "owner"] = Field(default="editor", description="Collaboration role")


class CollaborationResponse(BaseModel):
    """Response after creating collaboration relationship."""
    id: int = Field(..., description="Collaboration record ID")
    deb_id: int
    user_id: int
    role: str
    status: str  # invited, accepted, rejected
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)


class CollaboratorInfo(BaseModel):
    """Information about a collaborator."""
    user_id: int
    username: str
    email: str
    role: str  # viewer, editor, owner
    joined_at: datetime
    avatar_url: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)


class PermissionPayload(BaseModel):
    """Payload for updating permissions."""
    role: Literal["viewer", "editor"] = Field(..., description="New role for collaborator")


class PermissionUpdate(BaseModel):
    """Response after updating permissions."""
    user_id: int
    role: str
    updated_at: datetime


class PendingInvitation(BaseModel):
    """Pending invitation details."""
    id: int
    deb_id: int
    deb_title: str
    inviter_username: str
    role: str
    created_at: datetime
    expires_at: datetime


class ActivityLog(BaseModel):
    """Activity log entry for workspace changes."""
    id: int
    deb_id: int
    user_id: int
    username: str
    action: str  # created, updated, deleted, shared, unshared
    resource_type: str  # deb, schema, column, index
    details: Optional[str] = None
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)

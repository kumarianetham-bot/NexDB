# Debs Pydantic schemas

from datetime import datetime
from typing import Optional, Dict, Any
from pydantic import BaseModel, Field, ConfigDict, field_validator
from modules.debs.models import DebVisibility
import json


class DebBase(BaseModel):
    """
    Core metadata container configuration for Deb Workspaces.
    Enables seamless serialization from SQLAlchemy models into valid JSON.
    """
    model_config = ConfigDict(
        from_attributes=True,
        use_enum_values=True  # Automatically serializes Enums into plain strings ("public", etc.)
    )


class DebCreate(DebBase):
    """
    Schema validating the initial creation payload of a Deb workspace.
    Enforces structure before passing data forward to storage engines.
    """
    title: str = Field(..., min_length=3, max_length=255, description="Unique, descriptive workspace title")
    description: str = Field(..., max_length=1000, description="Detailed layout summary or contextual notes")
    visibility: DebVisibility = Field(default=DebVisibility.PRIVATE, description="Access permissions paradigm")
    sql_ddl_url: str = Field(..., max_length=500, description="Cloud infrastructure link storing the raw source code text")
    json_schema: str = Field(..., max_length=50000, description="Stringified JSON dictionary mapping the ERD structure")

    @field_validator("json_schema")
    @classmethod
    def validate_json_structure(cls, value: str) -> str:
        """
        Defensive Programming: Rejects incoming requests immediately at the API gate
        if the schema payload cannot be successfully parsed as valid JSON.
        """
        try:
            json.loads(value)
        except json.JSONDecodeError:
            raise ValueError("The provided json_schema attribute is not a valid stringified JSON block.")
        return value


class DebUpdateMetadata(BaseModel):
    """
    Schema for partial configuration modifications (PATCH/PUT settings updates).
    All fields are optional to support flexible individual transformations.
    """
    title: Optional[str] = Field(None, min_length=3, max_length=255)
    description: Optional[str] = Field(None, max_length=1000)
    visibility: Optional[DebVisibility] = Field(None)


class DebUpdateSchema(BaseModel):
    """
    Internal orchestration schema used when updating code content structures
    and recalculating health quality metrics (e.g., after an AI analysis).
    """
    sql_ddl_url: str = Field(..., max_length=500)
    json_schema: str = Field(..., max_length=50000)
    health_score: int = Field(..., ge=0, le=100, description="Computed quality metrics bounded tightly between 0 and 100")

    @field_validator("json_schema")
    @classmethod
    def validate_json_structure(cls, value: str) -> str:
        try:
            json.loads(value)
        except json.JSONDecodeError:
            raise ValueError("The provided json_schema attribute is not a valid stringified JSON block.")
        return value


class DebResponse(DebBase):
    """
    Secure out-of-network data transfer object (DTO) for client communications.
    Exposes unified object graphs safely without leaks.
    """
    debid: int = Field(..., description="Primary unique database key locator")
    owner_id: int = Field(..., description="The user identifier who created the workspace")
    title: str
    description: str
    visibility: str
    sql_ddl_url: str
    json_schema: str
    health_score: int
    is_active: bool
    created_at: datetime
    updated_at: datetime


class DebInternalContext(BaseModel):
    """
    Tailored read-only snapshot shared across squad boundaries.
    Provides Squad B with the absolute minimal context required for AI or Chat operations,
    effectively protecting token bounds and preventing coupling bugs.
    """
    debid: int
    title: str
    sql_ddl_url: str
    json_schema: str
    current_health_score: int


class ExecuteSqlRequest(BaseModel):
    sql: str = Field(..., min_length=1)


class ExecuteSqlResponse(BaseModel):
    columns: list[str]
    rows: list[dict]
    row_count: int
    message: str | None


class CollaboratorInvite(BaseModel):
    identifier: str = Field(..., min_length=1)
    role: str = Field(default="viewer", max_length=20)


class CollaboratorResponse(BaseModel):
    user_id: int
    username: str
    full_name: str
    role: str
    invited_at: datetime

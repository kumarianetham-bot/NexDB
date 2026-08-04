# AI Review Pydantic schemas

from datetime import datetime
from typing import Optional, Dict, Any, List
from pydantic import BaseModel, Field, ConfigDict


class AnalysisResult(BaseModel):
    """Response for queued analysis job submission."""
    job_id: str = Field(..., description="Unique job identifier for tracking")
    status: str = Field(..., description="Current job status: queued, processing, completed, failed")
    analysis_type: str = Field(..., description="Type of analysis: optimize, fix, explain, etc.")
    message: str = Field(..., description="Human-readable status message")
    model_config = ConfigDict(from_attributes=True)


class JobStatus(BaseModel):
    """Status information for a background job."""
    job_id: str
    status: str  # queued, processing, completed, failed
    analysis_type: str
    progress: Optional[float] = None  # 0-100 for long-running jobs
    result: Optional[Dict[str, Any]] = None
    error: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    model_config = ConfigDict(from_attributes=True)


class AnalysisResultFull(BaseModel):
    """Complete analysis result stored in database."""
    id: int
    deb_id: int
    analysis_type: str
    status: str
    result_data: Dict[str, Any]
    created_at: datetime
    updated_at: datetime
    model_config = ConfigDict(from_attributes=True)

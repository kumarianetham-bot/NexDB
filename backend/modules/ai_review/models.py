"""
SQLAlchemy persistence model for ai_review.
"""
import uuid
from datetime import datetime

from sqlalchemy import String, DateTime, JSON, Integer
from sqlalchemy.orm import Mapped, mapped_column

from core.database import Base


class AnalysisResultModel(Base):
    __tablename__ = "ai_analysis_results"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    deb_id: Mapped[str] = mapped_column(String, index=True)
    skill: Mapped[str] = mapped_column(String, index=True)  # e.g. "review", "explain", "generate"
    result: Mapped[dict] = mapped_column(JSON)
    prompt_tokens: Mapped[int] = mapped_column(Integer, default=0)
    completion_tokens: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
# Debs models

import enum
from datetime import datetime, timezone
from sqlalchemy import String, Boolean, ForeignKey, SmallInteger, Enum, DateTime
from sqlalchemy.orm import Mapped, mapped_column, relationship
from core.database import Base

from modules.auth.models import User


class DebVisibility(str, enum.Enum):
    """Enumeration defining database visibility constraints (Squad A Domain)."""
    PUBLIC = "public"
    PRIVATE = "private"
    SHARED = "shared"


class Debs(Base):
    """
    SQLAlchemy Model representing the main 'Deb' workspace (Squad A Aggregate Root).
    Enforces modern, highly performant SQLAlchemy 2.0 type-safe mappings.
    """
    __tablename__ = "debs"

    debid: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    owner_id: Mapped[int] = mapped_column(
        ForeignKey("users.userid", ondelete="CASCADE"), 
        nullable=False,
        index=True
    )
    title: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    description: Mapped[str] = mapped_column(String(1000), nullable=False)
    visibility: Mapped[DebVisibility] = mapped_column(
        Enum(DebVisibility, name="deb_visibility_enum"), 
        default=DebVisibility.PRIVATE, 
        nullable=False
    )
    sql_ddl_url: Mapped[str] = mapped_column(String(500), nullable=True, default=None)
    json_schema: Mapped[str] = mapped_column(String(50000), nullable=True, default=None)
    health_score: Mapped[int] = mapped_column(SmallInteger, default=100, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), 
        default=lambda: datetime.now(timezone.utc), 
        nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False
    )

    owner: Mapped["User"] = relationship("User", back_populates="items")

    def __repr__(self) -> str:
        return (
            f"<Debs(debid={self.debid}, title='{self.title}', "
            f"visibility='{self.visibility.value}', health_score={self.health_score})>"
        )

    def __str__(self) -> str:
        return (
            f"<Debs(debid={self.debid}, title='{self.title}', "
            f"visibility='{self.visibility.value}', health_score={self.health_score})>"
        )

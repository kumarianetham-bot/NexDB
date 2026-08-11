from datetime import datetime, timezone

from sqlalchemy import DateTime, ForeignKey, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from core.database import Base


class DebCollaborator(Base):
    __tablename__ = "deb_collaborators"
    __table_args__ = (
        UniqueConstraint("debid", "user_id", name="uq_deb_collaborator_debid_user_id"),
    )

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    debid: Mapped[int] = mapped_column(ForeignKey("debs.debid", ondelete="CASCADE"), nullable=False, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("user.userid", ondelete="CASCADE"), nullable=False, index=True)
    role: Mapped[str] = mapped_column(String(20), default="viewer", nullable=False)
    invited_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    deb = relationship("Debs")
    user = relationship("User")

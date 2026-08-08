from datetime import datetime, timezone
from sqlalchemy import String, Text, DateTime
from sqlalchemy.orm import Mapped, mapped_column
from pgvector.sqlalchemy import Vector  # Native integration for PostgreSQL pgvector extension
from core.database import Base


class KnowledgeChunk(Base):
    """
    SQLAlchemy Model representing vector database storage for RAG (Squad A Infrastructure).
    Stores parsed database optimization rules, anti-patterns, and vulnerability signatures.
    """
    __tablename__ = "knowledge_chunks"

    # --- Identifiers & Attributes ---
    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    category: Mapped[str] = mapped_column(String(100), index=True, nullable=False)  # e.g., 'indexing', 'security'
    content: Mapped[str] = mapped_column(Text, nullable=False)  # The raw textual database optimization guideline

    # --- Vector Storage Column ---
    # 1536 is the native dimension mapping requirement for OpenAI's text-embedding-3-small or text-embedding-ada-002 models
    embedding: Mapped[Vector] = mapped_column(Vector(1536), nullable=False)

    # --- Audit Timestamps ---
    # Security: Using timezone-aware datetimes blocks cross-server clock drift anomalies inside Docker containers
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

    def __repr__(self) -> str:
        return f"<KnowledgeChunk(id={self.id}, category='{self.category}', content_length={len(self.content)})>"

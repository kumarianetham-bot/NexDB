from datetime import datetime, timezone
from typing import List
from sqlalchemy import String, DateTime
from sqlalchemy.orm import Mapped, mapped_column
from pgvector.sqlalchemy import Vector
from core.database import Base


class KnowledgeChunk(Base):
    """
    SQLAlchemy Model representing RAG knowledge base chunks (Squad A Vector Highway).
    Stores database optimization rules, patterns, and contextual information for similarity search.
    """
    __tablename__ = "knowledge_chunks"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    
    category: Mapped[str] = mapped_column(String(100), index=True, nullable=False)
    content: Mapped[str] = mapped_column(String(5000), nullable=False)
    
    # pgvector embedding (OpenAI text-embedding-3-small produces 1536-dimensional vectors)
    embedding: Mapped[List[float]] = mapped_column(Vector(1536), nullable=False, index=True)
    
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
        return f"<KnowledgeChunk(id={self.id}, category='{self.category}')>"

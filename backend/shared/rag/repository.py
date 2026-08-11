from typing import Any

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from shared.rag.models import KnowledgeChunk


class RagKnowledgeRepository:
    def __init__(self, session: AsyncSession):
        self._session = session

    async def has_chunks(self) -> bool:
        stmt = select(func.count(KnowledgeChunk.id))
        result = await self._session.execute(stmt)
        return bool(result.scalar_one())

    async def add_chunk(self, *, category: str, content: str, embedding: list[float]) -> KnowledgeChunk:
        chunk = KnowledgeChunk(category=category, content=content, embedding=embedding)
        self._session.add(chunk)
        await self._session.commit()
        await self._session.refresh(chunk)
        return chunk

    async def retrieve_relevant_rules(
        self,
        query_embedding: list[float],
        *,
        limit: int = 5,
        min_similarity: float = 0.70,
    ) -> list[dict[str, Any]]:
        safe_limit = min(max(1, limit), 25)
        safe_similarity = min(max(0.0, min_similarity), 1.0)
        max_distance = 1.0 - safe_similarity
        distance_expression = KnowledgeChunk.embedding.cosine_distance(query_embedding)

        stmt = (
            select(
                KnowledgeChunk.category,
                KnowledgeChunk.content,
                distance_expression.label("distance"),
            )
            .where(distance_expression <= max_distance)
            .order_by("distance")
            .limit(safe_limit)
        )
        result = await self._session.execute(stmt)

        return [
            {
                "category": row.category,
                "content": row.content,
                "confidence_score": round(1.0 - float(row.distance), 4),
            }
            for row in result.all()
        ]

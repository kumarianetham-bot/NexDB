import logging
from typing import Any

from shared.ai.client import AIClient
from shared.rag.repository import RagKnowledgeRepository

# Isolate the logger framework specifically for vector highway diagnostic auditing
logger = logging.getLogger("nexdb.shared.rag.retriever")


class VectorRetriever:
    """
    Asynchronous RAG Data Retrieval Engine (Squad A Vector Highway).
    Exposes clean, high-performance vector scanning features to extract optimization rules.
    Contains no AI business logic or prompt layouts to maintain low module coupling.
    """

    def __init__(self, repository: RagKnowledgeRepository, ai_client: AIClient):
        self._repository = repository
        self._ai_client = ai_client

    async def retrieve_for_query(self, query: str, *, limit: int = 5) -> list[dict[str, Any]]:
        if not query or not query.strip():
            return []
        query_embedding = await self._ai_client.embed(query.strip())
        return await self.retrieve_relevant_rules(query_embedding=query_embedding, limit=limit)

    async def retrieve_relevant_rules(
        self,
        query_embedding: list[float],
        limit: int = 5, 
        min_similarity: float = 0.70
    ) -> list[dict[str, Any]]:
        """
        Executes a localized K-Nearest Neighbor (KNN) search inside PostgreSQL via pgvector.
        Uses Cosine Distance checking thresholds to filter out unrelated information chunks.
        
        - Cosine Distance = 1.0 - Cosine Similarity.
        - Therefore, a Minimum Similarity of 0.70 maps to a Maximum Distance of 0.30.
        """
        # Defensive Input Validation: OpenAI embeddings must be exactly 1536 float dimensions
        if not query_embedding or len(query_embedding) != 1536:
            logger.error("Vector Retrieval aborted. Inbound embedding vector dimension mismatch or empty.")
            return []

        # Defensive Parameter Tuning: Enforce safe bounds on query constraints to block database starvation
        safe_limit = min(max(1, limit), 25)
        safe_similarity = min(max(0.0, min_similarity), 1.0)
        
        # Convert user-friendly similarity threshold into database operator distance boundary
        max_distance = 1.0 - safe_similarity

        try:
            retrieved_payloads = await self._repository.retrieve_relevant_rules(
                query_embedding,
                limit=safe_limit,
                min_similarity=safe_similarity,
            )
            logger.info(f"Vector Retrieval executed. Extracted {len(retrieved_payloads)} match chunks safely.")
            return retrieved_payloads

        except Exception as error:
            logger.error(f"Failed to execute vector search similarity scan inside pgvector: {str(error)}")
            return []

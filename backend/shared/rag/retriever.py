import logging
from typing import List, Dict, Any
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from shared.rag.models import KnowledgeChunk

# Isolate the logger framework specifically for vector highway diagnostic auditing
logger = logging.getLogger("nexdb.shared.rag.retriever")


class VectorRetriever:
    """
    Asynchronous RAG Data Retrieval Engine (Squad A Vector Highway).
    Exposes clean, high-performance vector scanning features to extract optimization rules.
    Contains no AI business logic or prompt layouts to maintain low module coupling.
    """

    @staticmethod
    async def retrieve_relevant_rules(
        db: AsyncSession, 
        query_embedding: List[float], 
        limit: int = 5, 
        min_similarity: float = 0.70
    ) -> List[Dict[str, Any]]:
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
            # 1. Build the mathematical vector distance operation expression
            # .cosine_distance() maps natively to the '<=>' pgvector index operator in PostgreSQL
            distance_expression = KnowledgeChunk.embedding.cosine_distance(query_embedding)

            # 2. Formulate the highly performant selection query statement
            stmt = (
                select(
                    KnowledgeChunk.category,
                    KnowledgeChunk.content,
                    distance_expression.label("distance")
                )
                .where(distance_expression <= max_distance)
                .order_by("distance")  # Closest vectors (shortest distance) float to the top
                .limit(safe_limit)
            )

            # 3. Execute query statement inside the active shared async connection transaction stream
            result = await db.execute(stmt)
            rows = result.all()

            # 4. Transform native tuple rows into clean, decoupled context payloads for Squad B skills
            retrieved_payloads = []
            for row in rows:
                # Math conversion back to standard user-friendly similarity percentage score metric
                similarity_score = 1.0 - float(row.distance)
                
                retrieved_payloads.append({
                    "category": row.category,
                    "content": row.content,
                    "confidence_score": round(similarity_score, 4)
                })

            logger.info(f"Vector Retrieval executed. Extracted {len(retrieved_payloads)} match chunks safely.")
            return retrieved_payloads

        except Exception as error:
            logger.error(f"Failed to execute vector search similarity scan inside pgvector: {str(error)}")
            return []

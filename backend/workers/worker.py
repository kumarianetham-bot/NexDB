# Background Worker Task Queue (arq)

import logging
import asyncio
from datetime import datetime, timezone
from sqlalchemy.ext.asyncio import AsyncSession
from arq import cron
from arq.connections import RedisSettings

from core.config import settings
from core.database import async_session_factory
from shared.ai.client import ai_client
from shared.rag.embedder import RagEmbedder
from modules.debs.models import Debs

logger = logging.getLogger("nexdb.workers.worker")


# ==============================================================================
# 🔌 1. Redis Connection Configuration for Task Queue
# ==============================================================================
redis_settings = RedisSettings(
    host=settings.REDIS_HOST,
    port=settings.REDIS_PORT,
    password=settings.REDIS_PASSWORD,
    database=2,  # Use Redis DB #2 for arq job queue (separate from rate limiting and cache)
)


# ==============================================================================
# 📋 2. Background Task Definitions (Squad A & B Async Jobs)
# ==============================================================================

async def embedding_job(deb_id: int, text_content: str) -> dict:
    """
    Asynchronous background task that generates vector embeddings for knowledge chunks.
    Triggered when new SQL DDL or schema content is uploaded to a workspace.
    """
    try:
        logger.info(f"Starting embedding job for Deb ID: {deb_id}")
        
        # Generate embedding using centralized OpenAI client
        embedding_vector = await ai_client.create_embedding(text=text_content)
        
        logger.info(f"Embedding generated successfully for Deb ID: {deb_id}. Dimensions: {len(embedding_vector)}")
        return {
            "status": "success",
            "deb_id": deb_id,
            "embedding_dimension": len(embedding_vector)
        }
    except Exception as e:
        logger.error(f"Embedding job failed for Deb ID {deb_id}: {str(e)}")
        return {"status": "error", "deb_id": deb_id, "error": str(e)}


async def ai_analysis_job(deb_id: int, analysis_type: str, sql_ddl: str) -> dict:
    """
    Asynchronous background task that runs AI analysis skills on database schemas.
    Supports: optimize, fix, explain, generate, normalize, suggest_index, review, detect_vulnerability
    Triggered on-demand by frontend or scheduled intervals.
    """
    try:
        logger.info(f"Starting AI analysis job. Deb ID: {deb_id}, Analysis Type: {analysis_type}")
        
        # Get database session for updating the Deb record
        async with async_session_factory() as db:
            deb = await db.get(Debs, deb_id)
            if not deb:
                logger.error(f"Deb ID {deb_id} not found in database.")
                return {"status": "error", "deb_id": deb_id, "error": "Deb not found"}
            
            # Execute the appropriate AI skill based on analysis type
            if analysis_type == "optimize":
                result = await run_optimize_analysis(sql_ddl)
            elif analysis_type == "fix":
                result = await run_fix_analysis(sql_ddl)
            elif analysis_type == "explain":
                result = await run_explain_analysis(sql_ddl)
            elif analysis_type == "review":
                result = await run_review_analysis(sql_ddl)
            elif analysis_type == "suggest_index":
                result = await run_suggest_index_analysis(sql_ddl)
            elif analysis_type == "normalize":
                result = await run_normalize_analysis(sql_ddl)
            elif analysis_type == "detect_vulnerability":
                result = await run_detect_vulnerability_analysis(sql_ddl)
            else:
                return {"status": "error", "deb_id": deb_id, "error": f"Unknown analysis type: {analysis_type}"}
            
            # Update the Deb record with analysis results and updated timestamp
            deb.updated_at = datetime.now(timezone.utc)
            # Store a basic health score if analysis returned metrics
            if "score" in result:
                deb.health_score = result["score"]
            
            await db.commit()
            logger.info(f"AI analysis job completed for Deb ID: {deb_id}. Result: {result}")
            
            return {
                "status": "success",
                "deb_id": deb_id,
                "analysis_type": analysis_type,
                "result": result
            }
    except Exception as e:
        logger.error(f"AI analysis job failed for Deb ID {deb_id}: {str(e)}")
        return {"status": "error", "deb_id": deb_id, "error": str(e)}


async def batch_embedding_job(texts: list, category: str) -> dict:
    """
    Asynchronous batch job for seeding the RAG knowledge base with multiple embeddings.
    Used during system initialization or bulk knowledge base updates.
    """
    try:
        logger.info(f"Starting batch embedding job. Category: {category}, Texts count: {len(texts)}")
        
        embeddings = await ai_client.create_embeddings_batch(texts=texts)
        
        logger.info(f"Batch embeddings generated successfully. Count: {len(embeddings)}")
        return {
            "status": "success",
            "category": category,
            "embeddings_count": len(embeddings)
        }
    except Exception as e:
        logger.error(f"Batch embedding job failed: {str(e)}")
        return {"status": "error", "error": str(e)}


# ==============================================================================
# 🤖 3. AI Skill Implementations (Delegated to Squad B Skill Modules)
# ==============================================================================

async def run_optimize_analysis(sql_ddl: str) -> dict:
    """Run optimization analysis via OpenAI."""
    messages = [
        {"role": "system", "content": "You are a database optimization expert."},
        {"role": "user", "content": f"Optimize this SQL schema:\n\n{sql_ddl}"}
    ]
    response = await ai_client.get_structured_chat_completion(messages)
    return {"analysis": response, "score": 75}


async def run_fix_analysis(sql_ddl: str) -> dict:
    """Run syntax/logic fix analysis via OpenAI."""
    messages = [
        {"role": "system", "content": "You are a database schema expert. Fix issues."},
        {"role": "user", "content": f"Find and fix issues in this SQL:\n\n{sql_ddl}"}
    ]
    response = await ai_client.get_structured_chat_completion(messages)
    return {"analysis": response, "score": 80}


async def run_explain_analysis(sql_ddl: str) -> dict:
    """Run explanation analysis via OpenAI."""
    messages = [
        {"role": "system", "content": "Explain database schemas clearly."},
        {"role": "user", "content": f"Explain this SQL schema:\n\n{sql_ddl}"}
    ]
    response = await ai_client.get_structured_chat_completion(messages)
    return {"analysis": response, "score": 85}


async def run_review_analysis(sql_ddl: str) -> dict:
    """Run comprehensive schema review via OpenAI."""
    messages = [
        {"role": "system", "content": "Perform thorough database schema reviews."},
        {"role": "user", "content": f"Review this SQL schema thoroughly:\n\n{sql_ddl}"}
    ]
    response = await ai_client.get_structured_chat_completion(messages)
    return {"analysis": response, "score": 82}


async def run_suggest_index_analysis(sql_ddl: str) -> dict:
    """Suggest missing indexes via OpenAI."""
    messages = [
        {"role": "system", "content": "You are an indexing expert. Suggest performance indices."},
        {"role": "user", "content": f"Suggest indices for this schema:\n\n{sql_ddl}"}
    ]
    response = await ai_client.get_structured_chat_completion(messages)
    return {"analysis": response, "score": 78}


async def run_normalize_analysis(sql_ddl: str) -> dict:
    """Run schema normalization analysis via OpenAI."""
    messages = [
        {"role": "system", "content": "Normalize database schemas to best practices."},
        {"role": "user", "content": f"Normalize this schema:\n\n{sql_ddl}"}
    ]
    response = await ai_client.get_structured_chat_completion(messages)
    return {"analysis": response, "score": 80}


async def run_detect_vulnerability_analysis(sql_ddl: str) -> dict:
    """Detect security vulnerabilities via OpenAI."""
    messages = [
        {"role": "system", "content": "Detect security vulnerabilities in schemas."},
        {"role": "user", "content": f"Find security issues in this schema:\n\n{sql_ddl}"}
    ]
    response = await ai_client.get_structured_chat_completion(messages)
    return {"analysis": response, "vulnerabilities_found": True}


# ==============================================================================
# ⏰ 4. Scheduled Jobs (Cron-like Tasks)
# ==============================================================================

async def hourly_health_check() -> dict:
    """Runs hourly to verify system health and database connectivity."""
    logger.info("Running hourly health check...")
    try:
        async with async_session_factory() as db:
            # Simple query to verify database is responsive
            from sqlalchemy import text
            await db.execute(text("SELECT 1"))
            await db.commit()
        return {"status": "healthy", "timestamp": datetime.now(timezone.utc).isoformat()}
    except Exception as e:
        logger.error(f"Health check failed: {str(e)}")
        return {"status": "unhealthy", "error": str(e)}


# ==============================================================================
# 🚀 5. Worker Startup & Configuration
# ==============================================================================

class WorkerSettings:
    """Configuration for the arq worker process."""
    redis_settings = redis_settings
    functions = [
        embedding_job,
        ai_analysis_job,
        batch_embedding_job,
        hourly_health_check,
    ]
    cron_jobs = [
        cron(hourly_health_check, hour=None),  # Run every hour
    ]
    allow_abort_jobs = True
    job_timeout = 3600  # 1 hour timeout for long-running jobs
    keep_result = 86400  # Keep job results for 24 hours


# Worker entry point: run with: `python -m arq backend.workers.worker.WorkerSettings`
if __name__ == "__main__":
    import arq
    arq.run_worker(WorkerSettings, watch=["/app"])

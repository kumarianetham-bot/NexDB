# AI Review services

import logging
from typing import Dict, Any, List, Optional
from arq.connections import create_pool, RedisSettings
from sqlalchemy.ext.asyncio import AsyncSession

from core.config import settings

logger = logging.getLogger("nexdb.ai_review.services")


# Redis settings for job queue (DB #2)
redis_settings = RedisSettings(
    host=settings.REDIS_HOST,
    port=settings.REDIS_PORT,
    password=settings.REDIS_PASSWORD,
    database=2,
)


async def queue_analysis_job(
    deb_id: int,
    analysis_type: str,
    sql_content: str
) -> str:
    """
    Queues an analysis job in the background worker queue.
    Returns job_id for status polling.
    """
    try:
        redis = await create_pool(redis_settings)
        
        # Queue the job using the appropriate function name
        job = await redis.enqueue_job(
            "ai_analysis_job",
            deb_id=deb_id,
            analysis_type=analysis_type,
            sql_ddl=sql_content,
            job_id=f"analysis_{deb_id}_{analysis_type}_{int(__import__('time').time())}"
        )
        
        logger.info(f"Queued {analysis_type} analysis for Deb {deb_id}. Job ID: {job.job_id}")
        return job.job_id
    except Exception as e:
        logger.error(f"Failed to queue analysis job: {str(e)}")
        raise


async def get_job_status(job_id: str) -> Dict[str, Any]:
    """
    Retrieves the current status and results of a job.
    """
    try:
        redis = await create_pool(redis_settings)
        job = await redis.get_job(job_id)
        
        if not job:
            return {"status": "not_found", "job_id": job_id}
        
        return {
            "job_id": job_id,
            "status": job.get_status(),
            "analysis_type": job.kwargs.get("analysis_type", "unknown"),
            "result": job.result if hasattr(job, 'result') else None,
            "error": job.exc_info if hasattr(job, 'exc_info') else None,
            "created_at": job.enqueue_time if hasattr(job, 'enqueue_time') else None,
            "updated_at": job.start_time if hasattr(job, 'start_time') else None,
        }
    except Exception as e:
        logger.error(f"Failed to get job status: {str(e)}")
        return {"status": "error", "job_id": job_id, "error": str(e)}


async def get_workspace_analysis_results(deb_id: int) -> List[Dict[str, Any]]:
    """
    Retrieves all completed analysis results for a workspace.
    (In production, store results in database; for now, return empty list)
    """
    # TODO: Implement persistent storage of analysis results in database
    # Create an AnalysisResult model and repository to store results
    logger.info(f"Fetching analysis results for Deb {deb_id}")
    return []

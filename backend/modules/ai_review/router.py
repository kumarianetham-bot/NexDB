# AI Review router endpoints - Database schema analysis and optimization

from fastapi import APIRouter, Depends, Request, status, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List, Dict, Any
from arq.connections import create_pool

from core.database import get_db
from core.security import get_current_user_id, limiter
from core.config import settings
from modules.debs import repository as debs_repo
from modules.ai_review import schemas as ai_review_schemas
from modules.ai_review import services as ai_review_services

router = APIRouter(
    prefix="/ai-review",
    tags=["AI Database Schema Analysis & Optimization"],
    responses={
        status.HTTP_404_NOT_FOUND: {"description": "Resource not found"},
        status.HTTP_429_TOO_MANY_REQUESTS: {"description": "Rate limit exceeded"},
        status.HTTP_503_SERVICE_UNAVAILABLE: {"description": "AI service unavailable"}
    },
)


# ==============================================================================
# 🚀 1. On-Demand AI Analysis Endpoints
# ==============================================================================

@router.post(
    "/{deb_id}/analyze/optimize",
    response_model=ai_review_schemas.AnalysisResult,
    status_code=status.HTTP_202_ACCEPTED,
    summary="Trigger database schema optimization analysis"
)
@limiter.limit("3/minute")
async def analyze_optimize(
    request: Request,
    deb_id: int,
    db: AsyncSession = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id)
):
    """
    Launches an asynchronous AI analysis job to optimize a database schema.
    Returns immediately with job ID for polling status.
    """
    deb = await debs_repo.get_deb_by_id(db, deb_id)
    if not deb:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Deb not found")
    
    if deb.owner_id != current_user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Unauthorized access")
    
    if not deb.sql_ddl_url:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="SQL DDL content is required before analysis"
        )
    
    job_id = await ai_review_services.queue_analysis_job(
        deb_id=deb_id,
        analysis_type="optimize",
        sql_content=deb.sql_ddl_url
    )
    
    return ai_review_schemas.AnalysisResult(
        job_id=job_id,
        status="queued",
        analysis_type="optimize",
        message="Optimization analysis queued successfully"
    )


@router.post(
    "/{deb_id}/analyze/fix",
    response_model=ai_review_schemas.AnalysisResult,
    status_code=status.HTTP_202_ACCEPTED,
    summary="Trigger schema error detection and fixing"
)
@limiter.limit("3/minute")
async def analyze_fix(
    request: Request,
    deb_id: int,
    db: AsyncSession = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id)
):
    """Launches AI fix analysis to detect and suggest corrections."""
    deb = await debs_repo.get_deb_by_id(db, deb_id)
    if not deb or deb.owner_id != current_user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Unauthorized access")
    
    if not deb.sql_ddl_url:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="SQL DDL required")
    
    job_id = await ai_review_services.queue_analysis_job(
        deb_id=deb_id,
        analysis_type="fix",
        sql_content=deb.sql_ddl_url
    )
    
    return ai_review_schemas.AnalysisResult(
        job_id=job_id,
        status="queued",
        analysis_type="fix",
        message="Fix analysis queued successfully"
    )


@router.post(
    "/{deb_id}/analyze/explain",
    response_model=ai_review_schemas.AnalysisResult,
    status_code=status.HTTP_202_ACCEPTED,
    summary="Trigger AI explanation of schema structure"
)
@limiter.limit("5/minute")
async def analyze_explain(
    request: Request,
    deb_id: int,
    db: AsyncSession = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id)
):
    """Launches AI explanation analysis for understanding schema design."""
    deb = await debs_repo.get_deb_by_id(db, deb_id)
    if not deb or deb.owner_id != current_user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Unauthorized access")
    
    if not deb.sql_ddl_url:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="SQL DDL required")
    
    job_id = await ai_review_services.queue_analysis_job(
        deb_id=deb_id,
        analysis_type="explain",
        sql_content=deb.sql_ddl_url
    )
    
    return ai_review_schemas.AnalysisResult(
        job_id=job_id,
        status="queued",
        analysis_type="explain",
        message="Explanation analysis queued successfully"
    )


@router.post(
    "/{deb_id}/analyze/review",
    response_model=ai_review_schemas.AnalysisResult,
    status_code=status.HTTP_202_ACCEPTED,
    summary="Trigger comprehensive schema review"
)
@limiter.limit("3/minute")
async def analyze_review(
    request: Request,
    deb_id: int,
    db: AsyncSession = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id)
):
    """Launches comprehensive review covering performance, design, security."""
    deb = await debs_repo.get_deb_by_id(db, deb_id)
    if not deb or deb.owner_id != current_user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Unauthorized access")
    
    if not deb.sql_ddl_url:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="SQL DDL required")
    
    job_id = await ai_review_services.queue_analysis_job(
        deb_id=deb_id,
        analysis_type="review",
        sql_content=deb.sql_ddl_url
    )
    
    return ai_review_schemas.AnalysisResult(
        job_id=job_id,
        status="queued",
        analysis_type="review",
        message="Comprehensive review queued successfully"
    )


@router.post(
    "/{deb_id}/analyze/suggest-index",
    response_model=ai_review_schemas.AnalysisResult,
    status_code=status.HTTP_202_ACCEPTED,
    summary="Trigger index optimization suggestions"
)
@limiter.limit("3/minute")
async def analyze_suggest_index(
    request: Request,
    deb_id: int,
    db: AsyncSession = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id)
):
    """Launches analysis to suggest missing indices for performance."""
    deb = await debs_repo.get_deb_by_id(db, deb_id)
    if not deb or deb.owner_id != current_user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Unauthorized access")
    
    if not deb.sql_ddl_url:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="SQL DDL required")
    
    job_id = await ai_review_services.queue_analysis_job(
        deb_id=deb_id,
        analysis_type="suggest_index",
        sql_content=deb.sql_ddl_url
    )
    
    return ai_review_schemas.AnalysisResult(
        job_id=job_id,
        status="queued",
        analysis_type="suggest_index",
        message="Index suggestion analysis queued successfully"
    )


@router.post(
    "/{deb_id}/analyze/normalize",
    response_model=ai_review_schemas.AnalysisResult,
    status_code=status.HTTP_202_ACCEPTED,
    summary="Trigger schema normalization analysis"
)
@limiter.limit("3/minute")
async def analyze_normalize(
    request: Request,
    deb_id: int,
    db: AsyncSession = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id)
):
    """Launches analysis to normalize schema to best practices."""
    deb = await debs_repo.get_deb_by_id(db, deb_id)
    if not deb or deb.owner_id != current_user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Unauthorized access")
    
    if not deb.sql_ddl_url:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="SQL DDL required")
    
    job_id = await ai_review_services.queue_analysis_job(
        deb_id=deb_id,
        analysis_type="normalize",
        sql_content=deb.sql_ddl_url
    )
    
    return ai_review_schemas.AnalysisResult(
        job_id=job_id,
        status="queued",
        analysis_type="normalize",
        message="Normalization analysis queued successfully"
    )


@router.post(
    "/{deb_id}/analyze/detect-vulnerability",
    response_model=ai_review_schemas.AnalysisResult,
    status_code=status.HTTP_202_ACCEPTED,
    summary="Trigger security vulnerability detection"
)
@limiter.limit("3/minute")
async def analyze_detect_vulnerability(
    request: Request,
    deb_id: int,
    db: AsyncSession = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id)
):
    """Launches security analysis to detect vulnerabilities."""
    deb = await debs_repo.get_deb_by_id(db, deb_id)
    if not deb or deb.owner_id != current_user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Unauthorized access")
    
    if not deb.sql_ddl_url:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="SQL DDL required")
    
    job_id = await ai_review_services.queue_analysis_job(
        deb_id=deb_id,
        analysis_type="detect_vulnerability",
        sql_content=deb.sql_ddl_url
    )
    
    return ai_review_schemas.AnalysisResult(
        job_id=job_id,
        status="queued",
        analysis_type="detect_vulnerability",
        message="Vulnerability detection queued successfully"
    )


# ==============================================================================
# 📊 2. Analysis Results & Job Status Endpoints
# ==============================================================================

@router.get(
    "/job/{job_id}/status",
    response_model=ai_review_schemas.JobStatus,
    status_code=status.HTTP_200_OK,
    summary="Check status of an analysis job"
)
async def check_job_status(
    job_id: str,
    current_user_id: int = Depends(get_current_user_id)
):
    """Polls the status and results of an asynchronous analysis job."""
    status_info = await ai_review_services.get_job_status(job_id)
    if status_info["status"] == "not_found":
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")
    
    return ai_review_schemas.JobStatus(**status_info)


@router.get(
    "/{deb_id}/results",
    response_model=List[ai_review_schemas.AnalysisResultFull],
    status_code=status.HTTP_200_OK,
    summary="Retrieve all completed analysis results for a workspace"
)
async def get_analysis_results(
    deb_id: int,
    db: AsyncSession = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id)
):
    """Fetches stored analysis results for a specific workspace."""
    deb = await debs_repo.get_deb_by_id(db, deb_id)
    if not deb or deb.owner_id != current_user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Unauthorized access")
    
    results = await ai_review_services.get_workspace_analysis_results(deb_id)
    return results

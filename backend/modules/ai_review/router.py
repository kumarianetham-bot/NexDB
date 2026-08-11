from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from core.database import get_session
from shared.ai.client import AIClient, get_ai_client
from modules.ai_review.repository import AIAnalysisRepository
from modules.ai_review.services import AIReviewService
from shared.rag.repository import RagKnowledgeRepository
from shared.rag.retriever import VectorRetriever
from modules.ai_review.schemas import (
    ChatRequest,
    ChatResponse,
    DetectVulnerabilityRequest,
    DetectVulnerabilityResponse,
    ExplainSqlRequest,
    ExplainSqlResponse,
    FixSqlRequest,
    FixSqlResponse,
    GenerateSqlRequest,
    GenerateSqlResponse,
    NormalizeRequest,
    NormalizeResponse,
    ReviewSqlRequest,
    ReviewSqlResponse,
    SuggestIndexRequest,
    SuggestIndexResponse,
)

router = APIRouter(prefix="/ai", tags=["ai_review"])


def get_ai_review_service(
    session: AsyncSession = Depends(get_session),
    ai_client: AIClient = Depends(get_ai_client),
) -> AIReviewService:
    repository = AIAnalysisRepository(session)
    rag_repository = RagKnowledgeRepository(session)
    retriever = VectorRetriever(rag_repository, ai_client)
    return AIReviewService(ai_client, repository, retriever)


@router.post("/explain", response_model=ExplainSqlResponse)
async def explain_sql_endpoint(
    payload: ExplainSqlRequest,
    service: AIReviewService = Depends(get_ai_review_service),
):
    return await service.explain(payload.sql)


@router.post("/generate", response_model=GenerateSqlResponse)
async def generate_sql_endpoint(
    payload: GenerateSqlRequest,
    service: AIReviewService = Depends(get_ai_review_service),
):
    return await service.generate(payload.prompt, payload.schema_context)


@router.post("/review", response_model=ReviewSqlResponse)
async def review_sql_endpoint(
    payload: ReviewSqlRequest,
    service: AIReviewService = Depends(get_ai_review_service),
):
    return await service.review(payload.sql, payload.deb_id)


@router.post("/fix", response_model=FixSqlResponse)
async def fix_sql_endpoint(
    payload: FixSqlRequest,
    service: AIReviewService = Depends(get_ai_review_service),
):
    return await service.fix(payload.sql, payload.error_message)


@router.post("/chat", response_model=ChatResponse)
async def chat_endpoint(
    payload: ChatRequest,
    service: AIReviewService = Depends(get_ai_review_service),
):
    return await service.chat(payload)


@router.post("/suggest-index", response_model=SuggestIndexResponse)
async def suggest_index_endpoint(
    payload: SuggestIndexRequest,
    service: AIReviewService = Depends(get_ai_review_service),
):
    return await service.suggest_index(payload.sql, payload.schema_context)


@router.post("/normalize", response_model=NormalizeResponse)
async def normalize_endpoint(
    payload: NormalizeRequest,
    service: AIReviewService = Depends(get_ai_review_service),
):
    return await service.normalize(payload.schema_context)


@router.post("/detect-vulnerability", response_model=DetectVulnerabilityResponse)
async def detect_vulnerability_endpoint(
    payload: DetectVulnerabilityRequest,
    service: AIReviewService = Depends(get_ai_review_service),
):
    return await service.detect_vulnerability(payload.sql)


# TODO (Squad B): add /ai/optimize, /ai/suggest-index,
# and /ai/normalize endpoints as each skill lands — same three-line pattern
# as review_sql_endpoint above.

"""
Orchestration only. This file never imports `openai` or touches a SQLAlchemy
session directly — it calls skills/*.py (AI logic) and repository.py (DB
access), and stitches the two together with persistence.
"""
from shared.ai.client import AIClient
from modules.ai_review.repository import AIAnalysisRepository
from modules.ai_review.schemas import (
    DetectVulnerabilityResponse,
    ExplainSqlResponse,
    FixSqlResponse,
    GenerateSqlResponse,
    ReviewSqlResponse,
)
from modules.ai_review.skills.detect_vulnerability import detect_vulnerabilities
from modules.ai_review.skills.explain import explain_sql
from modules.ai_review.skills.fix import fix_sql
from modules.ai_review.skills.generate import generate_sql
from modules.ai_review.skills.review import review_sql


class AIReviewService:
    def __init__(self, ai_client: AIClient, repository: AIAnalysisRepository):
        self._ai_client = ai_client
        self._repository = repository

    async def explain(self, sql: str, deb_id: str | None = None) -> ExplainSqlResponse:
        result = await explain_sql(self._ai_client, sql)
        if deb_id:
            await self._repository.save_result(deb_id=deb_id, skill="explain", result=result.model_dump())
        return result

    async def generate(self, prompt: str, schema_context: str | None = None) -> GenerateSqlResponse:
        return await generate_sql(self._ai_client, prompt, schema_context)

    async def review(self, sql: str, deb_id: str | None = None) -> ReviewSqlResponse:
        result = await review_sql(self._ai_client, sql)
        if deb_id:
            await self._repository.save_result(deb_id=deb_id, skill="review", result=result.model_dump())
        return result

    async def fix(self, sql: str, error_message: str | None = None, deb_id: str | None = None) -> FixSqlResponse:
        result = await fix_sql(self._ai_client, sql, error_message)
        if deb_id:
            await self._repository.save_result(deb_id=deb_id, skill="fix", result=result.model_dump())
        return result

    async def detect_vulnerability(self, sql: str, deb_id: str | None = None) -> DetectVulnerabilityResponse:
        result = await detect_vulnerabilities(self._ai_client, sql)
        if deb_id:
            await self._repository.save_result(deb_id=deb_id, skill="detect_vulnerability", result=result.model_dump())
        return result

    async def get_history(self, deb_id: str, skill: str | None = None):
        return await self._repository.get_history_for_deb(deb_id, skill=skill)

    # TODO (Squad B): add optimize(), suggest_indexes(), and
    # recommend_normalization() here as each skill in skills/ gets implemented
    # — same two-line pattern as explain()/review() above.

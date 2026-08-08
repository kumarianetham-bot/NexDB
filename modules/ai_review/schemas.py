"""Request/response contracts for the ai_review API. Keep these separate from
domain/DB models — API shape changes more often than business rules."""
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


class ExplainSqlRequest(BaseModel):
    sql: str = Field(..., min_length=1)


class ExplainSqlResponse(BaseModel):
    summary: str
    step_by_step: list[str]
    concepts_used: list[str]
    potential_gotchas: list[str]


class GenerateSqlRequest(BaseModel):
    prompt: str = Field(..., min_length=1)
    schema_context: str | None = None


class GenerateSqlResponse(BaseModel):
    sql: str
    explanation: str
    assumptions: list[str]
    dialect: str


class ReviewIssue(BaseModel):
    severity: Literal["low", "medium", "high", "critical"]
    category: Literal["performance", "correctness", "security", "style"]
    message: str
    line_hint: str | None = None


class ReviewSqlRequest(BaseModel):
    sql: str = Field(..., min_length=1)
    deb_id: str | None = None  # optional link back to the Deb this SQL belongs to


class ReviewSqlResponse(BaseModel):
    health_score: int = Field(..., ge=0, le=100)
    issues: list[ReviewIssue]
    strengths: list[str]


class FixSqlRequest(BaseModel):
    sql: str = Field(..., min_length=1)
    error_message: str | None = None


class FixSqlResponse(BaseModel):
    fixed_sql: str
    errors_found: list[str]
    explanation: str


class SuggestedIndex(BaseModel):
    table: str
    columns: list[str]
    reason: str
    estimated_impact: Literal["low", "medium", "high"]


class SuggestIndexRequest(BaseModel):
    sql: str = Field(..., min_length=1)
    schema_context: str | None = None


class SuggestIndexResponse(BaseModel):
    suggested_indexes: list[SuggestedIndex]


class NormalizeViolation(BaseModel):
    table: str
    issue: str
    suggestion: str


class NormalizeRequest(BaseModel):
    schema_context: str = Field(..., min_length=1)


class NormalizeResponse(BaseModel):
    current_normal_form: str
    violations: list[NormalizeViolation]


class ChatMessageIn(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1)
    history: list[ChatMessageIn] = Field(default_factory=list)
    deb_id: str | None = None


class ChatResponse(BaseModel):
    reply: str


class VulnerabilityFinding(BaseModel):
    severity: Literal["low", "medium", "high", "critical"]
    type: str
    description: str
    recommendation: str


class DetectVulnerabilityRequest(BaseModel):
    sql: str = Field(..., min_length=1)


class DetectVulnerabilityResponse(BaseModel):
    vulnerabilities: list[VulnerabilityFinding]


class AnalysisRecord(BaseModel):
    """Persisted record of a past AI analysis, returned by history endpoints."""
    id: str
    deb_id: str
    skill: str
    created_at: datetime
    result: dict

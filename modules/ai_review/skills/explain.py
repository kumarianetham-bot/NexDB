from shared.ai.client import AIClient
from shared.ai.prompts.explain import EXPLAIN_SQL_SYSTEM_PROMPT
from modules.ai_review.schemas import ExplainSqlResponse


async def explain_sql(ai_client: AIClient, sql: str) -> ExplainSqlResponse:
    result = await ai_client.complete_json(
        system_prompt=EXPLAIN_SQL_SYSTEM_PROMPT,
        user_prompt=f"SQL to explain:\n\n{sql}",
    )
    return ExplainSqlResponse(**result)

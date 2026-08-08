"""Fix broken SQL by asking the AI to repair it while preserving intent."""
from shared.ai.client import AIClient
from shared.ai.prompts.fix import FIX_SQL_SYSTEM_PROMPT
from modules.ai_review.schemas import FixSqlResponse


async def fix_sql(ai_client: AIClient, sql: str, error_message: str | None = None) -> FixSqlResponse:
    user_prompt = f"SQL to fix:\n\n{sql}"
    if error_message:
        user_prompt += f"\n\nError message:\n{error_message}"

    result = await ai_client.complete_json(
        system_prompt=FIX_SQL_SYSTEM_PROMPT,
        user_prompt=user_prompt,
    )
    return FixSqlResponse(**result)

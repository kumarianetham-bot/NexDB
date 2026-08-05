from shared.ai.client import AIClient
from shared.ai.prompts.optimize import OPTIMIZE_SQL_SYSTEM_PROMPT


async def optimize_sql(ai_client: AIClient, sql: str) -> dict:
    # TODO (Squad B): swap return type to a proper OptimizeSqlResponse schema
    # once you add it to schemas.py (mirrors ReviewSqlResponse pattern above).
    return await ai_client.complete_json(
        system_prompt=OPTIMIZE_SQL_SYSTEM_PROMPT,
        user_prompt=f"SQL to optimize:\n\n{sql}",
    )

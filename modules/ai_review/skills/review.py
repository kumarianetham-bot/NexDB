from shared.ai.client import AIClient
from shared.ai.prompts.review import REVIEW_SQL_SYSTEM_PROMPT
from modules.ai_review.schemas import ReviewSqlResponse


async def review_sql(ai_client: AIClient, sql: str) -> ReviewSqlResponse:
    # TODO (Squad B): once modules/debs/reader.py exists, fetch schema metadata
    # for the deb_id and append it to user_prompt so index/FK checks are grounded.
    result = await ai_client.complete_json(
        system_prompt=REVIEW_SQL_SYSTEM_PROMPT,
        user_prompt=f"SQL to review:\n\n{sql}",
    )
    return ReviewSqlResponse(**result)

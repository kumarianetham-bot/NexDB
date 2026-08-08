from shared.ai.client import AIClient
from shared.ai.prompts.suggest_index import SUGGEST_INDEX_SYSTEM_PROMPT
from modules.ai_review.schemas import SuggestIndexResponse


async def suggest_indexes(ai_client: AIClient, sql: str, schema_context: str | None = None) -> SuggestIndexResponse:
    user_prompt = f"SQL to analyze for index suggestions:\n\n{sql}"
    if schema_context:
        user_prompt += f"\n\nSchema context:\n{schema_context}"

    result = await ai_client.complete_json(
        system_prompt=SUGGEST_INDEX_SYSTEM_PROMPT,
        user_prompt=user_prompt,
    )
    return SuggestIndexResponse(**result)

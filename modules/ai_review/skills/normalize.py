from shared.ai.client import AIClient
from shared.ai.prompts.normalize import NORMALIZE_SYSTEM_PROMPT
from modules.ai_review.schemas import NormalizeResponse


async def recommend_normalization(ai_client: AIClient, schema_context: str) -> NormalizeResponse:
    result = await ai_client.complete_json(
        system_prompt=NORMALIZE_SYSTEM_PROMPT,
        user_prompt=f"Schema context:\n{schema_context}",
    )
    return NormalizeResponse(**result)

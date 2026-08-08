from shared.ai.client import AIClient
from shared.ai.prompts.generate import GENERATE_SQL_SYSTEM_PROMPT
from modules.ai_review.schemas import GenerateSqlResponse


async def generate_sql(ai_client: AIClient, prompt: str, schema_context: str | None = None) -> GenerateSqlResponse:
    user_prompt = f"Request: {prompt}"
    if schema_context:
        user_prompt += f"\n\nSchema context:\n{schema_context}"

    result = await ai_client.complete_json(
        system_prompt=GENERATE_SQL_SYSTEM_PROMPT,
        user_prompt=user_prompt,
    )
    return GenerateSqlResponse(**result)

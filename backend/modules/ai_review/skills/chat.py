from shared.ai.client import AIClient
from shared.ai.prompts.chat import CHAT_SYSTEM_PROMPT
from modules.ai_review.schemas import ChatResponse


async def chat_with_ai(ai_client: AIClient, request) -> ChatResponse:
    history_parts = [f"{message.role}: {message.content}" for message in request.history]
    history_text = "\n".join(history_parts)
    if history_text:
        history_text = f"Conversation history:\n{history_text}\n\n"

    result = await ai_client.complete(
        system_prompt=CHAT_SYSTEM_PROMPT,
        user_prompt=f"{history_text}User: {request.message}",
    )
    return ChatResponse(reply=result.content)

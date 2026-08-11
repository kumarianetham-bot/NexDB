from shared.ai.client import AIClient
from shared.ai.prompts.chat import CHAT_SYSTEM_PROMPT
from modules.ai_review.schemas import ChatResponse
from shared.rag.retriever import VectorRetriever


async def chat_with_ai(ai_client: AIClient, retriever: VectorRetriever | None, request) -> ChatResponse:
    context_text = ""
    if request.deb_id and retriever is not None:
        references = await retriever.retrieve_for_query(request.message, limit=3)
        if references:
            reference_lines = [
                f"- [{item['category']}] {item['content']}"
                for item in references
            ]
            context_text = "Relevant reference material:\n" + "\n".join(reference_lines) + "\n\n"

    history_parts = [f"{message.role}: {message.content}" for message in request.history]
    history_text = "\n".join(history_parts)
    if history_text:
        history_text = f"Conversation history:\n{history_text}\n\n"

    result = await ai_client.complete(
        system_prompt=CHAT_SYSTEM_PROMPT,
        user_prompt=f"{context_text}{history_text}User: {request.message}",
    )
    return ChatResponse(reply=result.content)

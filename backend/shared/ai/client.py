import logging
from typing import List, Dict, Any, Optional
from openai import AsyncOpenAI
from core.config import settings
from fastapi import HTTPException, status

logger = logging.getLogger("nexdb.shared.ai.client")


class CentralAIClient:
    """
    Centralized thin OpenAI Client wrapper (Squad A/B Shared Infra component).
    Enforces unified client initialization and token threshold guardrails.
    No other file in the application is permitted to import the 'openai' SDK directly.
    """

    def __init__(self) -> None:
        # Lazy token assignment: Initializes the official Async SDK safely using validated parameters
        self._client: Optional[AsyncOpenAI] = None

    @property
    def client(self) -> AsyncOpenAI:
        """Guarantees a single instantiated client instance is shared globally (Singleton pattern)."""
        if self._client is None:
            if not settings.OPENAI_API_KEY:
                logger.critical("Initialization crash: Central OpenAI API credential key is missing.")
                raise HTTPException(
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                    detail="AI subsystem configuration failure: Missing provider authentication token."
                )
            self._client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)
        return self._client

    async def create_embedding(self, text: str, model: str = "text-embedding-3-small") -> List[float]:
        """
        Dispatches isolated string entries forward to extract mathematical feature arrays.
        Utilized directly by the backend/shared/rag/embedder.py driver layer.
        """
        try:
            response = await self.client.embeddings.create(
                input=text,
                model=model
            )
            # Safe parsing mapping compatible with the v1.0.0+ official SDK layer
            return response.data[0].embedding
        except Exception as error:
            logger.error(f"Centralized OpenAI embedding pipeline handshake failed: {str(error)}")
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Downstream vector embedding generator connection error: {str(error)}"
            )

    async def create_embeddings_batch(self, texts: List[str], model: str = "text-embedding-3-small") -> List[List[float]]:
        """
        Bulk processing optimization endpoint used during vector data store seeding hooks.
        """
        try:
            response = await self.client.embeddings.create(
                input=texts,
                model=model
            )
            return [element.embedding for element in response.data]
        except Exception as error:
            logger.error(f"Centralized OpenAI batch embedding transaction crashed: {str(error)}")
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Downstream bulk vector pipeline connection error: {str(error)}"
            )

    async def get_structured_chat_completion(
        self, 
        messages: List[Dict[str, str]], 
        model: str = "gpt-4o-mini", 
        temperature: float = 0.2,
        max_tokens: int = 1500
    ) -> str:
        """
        Universal structural entrypoint for LLM text inference requests.
        Enforces defensive runtime parameters to control costs and minimize response latency variance.
        """
        try:
            response = await self.client.chat.completions.create(
                model=model,
                messages=messages,
                temperature=temperature,
                max_tokens=max_tokens
            )
            
            # Strict collection array parsing protection
            content_output = response.choices[0].message.content
            if not content_output:
                return ""
                
            return content_output.strip()

        except Exception as error:
            logger.error(f"Centralized OpenAI Chat Completion processing routine failed: {str(error)}")
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Downstream artificial intelligence engine connection error: {str(error)}"
            )


# Instantiate the shared global wrapper singleton engine
ai_client = CentralAIClient()

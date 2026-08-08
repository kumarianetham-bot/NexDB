"""
The ONLY place in the codebase that imports the `openai` SDK directly.

Every AI skill (review, optimize, explain, generate, fix, suggest_index,
detect_vulnerability, normalize) calls THIS wrapper instead of hitting OpenAI
directly. Why this matters in practice:

  - Swap models/providers in one place, not 8+ skill files.
  - Retry/timeout/error-handling logic lives once.
  - Easy to mock in unit tests: patch `AIClient.complete`, done.
  - Centralizes cost/latency logging later without touching skill logic.
"""
from __future__ import annotations

import json
import logging
from dataclasses import dataclass

from openai import AsyncOpenAI, APIError, APITimeoutError
from tenacity import retry, stop_after_attempt, wait_exponential, retry_if_exception_type

from core.config import get_settings

logger = logging.getLogger("nexdb.ai_client")


@dataclass
class AICompletionResult:
    content: str
    model: str
    prompt_tokens: int
    completion_tokens: int


class AIClientError(Exception):
    """Raised when the AI provider fails after retries. Callers (skills) should
    catch this and translate it into a domain-appropriate error/response."""


class AIClient:
    """Thin async wrapper around the OpenAI Chat Completions + Embeddings APIs."""

    def __init__(self) -> None:
        settings = get_settings()
        client_kwargs = {
            "api_key": settings.OPENAI_API_KEY,
            "timeout": settings.AI_REQUEST_TIMEOUT_SECONDS,
        }
        if settings.AI_BASE_URL:
            client_kwargs["base_url"] = settings.AI_BASE_URL

        self._client = AsyncOpenAI(**client_kwargs)
        self._model = settings.OPENAI_MODEL
        self._embedding_model = settings.OPENAI_EMBEDDING_MODEL
        self._max_retries = settings.AI_MAX_RETRIES
    @retry(
        stop=stop_after_attempt(3),
        wait=wait_exponential(multiplier=1, min=1, max=8),
        retry=retry_if_exception_type((APITimeoutError, APIError)),
        reraise=True,
    )
    async def complete(
        self,
        system_prompt: str,
        user_prompt: str,
        *,
        temperature: float = 0.2,
        response_format_json: bool = False,
    ) -> AICompletionResult:
        """
        Single entrypoint every AI skill uses. Keep `system_prompt` in
        shared/ai/prompts/*.py so prompt text lives in one browsable place.
        """
        try:
            kwargs = {}
            if response_format_json:
                kwargs["response_format"] = {"type": "json_object"}

            response = await self._client.chat.completions.create(
                model=self._model,
                temperature=temperature,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
                **kwargs,
            )
        except (APITimeoutError, APIError) as exc:
            logger.warning("OpenAI call failed, will retry if attempts remain: %s", exc)
            raise
        except Exception as exc:  # pragma: no cover - unexpected SDK failure
            logger.error("Unexpected AI client failure: %s", exc)
            raise AIClientError(str(exc)) from exc

        choice = response.choices[0]
        return AICompletionResult(
            content=choice.message.content or "",
            model=response.model,
            prompt_tokens=response.usage.prompt_tokens if response.usage else 0,
            completion_tokens=response.usage.completion_tokens if response.usage else 0,
        )

    async def complete_json(self, system_prompt: str, user_prompt: str, *, temperature: float = 0.2) -> dict:
        """Convenience wrapper for skills that need structured output (most of them do)."""
        result = await self.complete(
            system_prompt, user_prompt, temperature=temperature, response_format_json=True
        )
        try:
            return json.loads(result.content)
        except json.JSONDecodeError as exc:
            logger.error("AI returned invalid JSON: %s", result.content[:500])
            raise AIClientError("AI response was not valid JSON") from exc

    async def embed(self, text: str) -> list[float]:
        """Used by shared/rag/embedder.py (Squad A/foundation-owned) and any
        skill that needs ad-hoc embedding (e.g. semantic duplicate-index detection)."""
        response = await self._client.embeddings.create(
            model=self._embedding_model,
            input=text,
        )
        return response.data[0].embedding


_client_instance: AIClient | None = None


def get_ai_client() -> AIClient:
    """FastAPI dependency-injectable singleton accessor."""
    global _client_instance
    if _client_instance is None:
        _client_instance = AIClient()
    return _client_instance

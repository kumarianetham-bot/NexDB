import os
from typing import List

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """
    Centralized Platform Configuration Environment Registry.
    Loads, strongly types, and validates environment variables at container startup.
    """

    # --- System & Deployment Environment ---
    ENV: str = Field(default="development")
    PROJECT_NAME: str = Field(default="NexDB API Engine")

    # --- Database (PostgreSQL + pgvector) ---
    DATABASE_URL: str = Field(...)

    # --- Redis ---
    REDIS_HOST: str = Field(default="localhost")
    REDIS_PORT: int = Field(default=6379)
    REDIS_PASSWORD: str = Field(default="")

    # --- AI (OpenAI SDK) — used by shared/ai/client.py ---
    OPENAI_API_KEY: str = Field(...)
    OPENAI_MODEL: str = Field(default="gpt-4o")
    OPENAI_EMBEDDING_MODEL: str = Field(default="text-embedding-3-small")
    AI_BASE_URL: str = Field(default="")
    AI_REQUEST_TIMEOUT_SECONDS: int = Field(default=30)
    AI_MAX_RETRIES: int = Field(default=3)

    # --- Auth / JWT ---
    ACCESS_TOKEN_EXPIRE_MINUTES: int = Field(default=60)
    JWT_SECRET_KEY: str = Field(...)
    JWT_ALGORITHM: str = Field(default="HS256")

    # --- Google OAuth ---
    GOOGLE_CLIENT_ID: str = Field(default="")
    GOOGLE_CLIENT_SECRET: str = Field(default="")

    # --- Cloudinary ---
    CLOUDINARY_URL: str = Field(default="")

    # --- Frontend (used for CORS allowed origins) ---
    FRONTEND_URL: str = Field(default="")

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    @field_validator("DATABASE_URL", mode="before")
    @classmethod
    def force_async_postgresql_driver(cls, value: str) -> str:
        if not value or not isinstance(value, str):
            return value
        if value.startswith("postgresql://"):
            return value.replace("postgresql://", "postgresql+asyncpg://", 1)
        if value.startswith("postgres://"):
            return value.replace("postgres://", "postgresql+asyncpg://", 1)
        return value

    @property
    def REDIS_URL(self) -> str:
        """Composed Redis DSN — used by workers/worker.py (arq) which needs a single URL."""
        auth = f":{self.REDIS_PASSWORD}@" if self.REDIS_PASSWORD else ""
        return f"redis://{auth}{self.REDIS_HOST}:{self.REDIS_PORT}/0"


# Global singleton instance — Squad A's modules import this directly
settings = Settings()


def get_settings() -> Settings:
    """Function-style accessor — Squad B's modules (shared/ai/client.py) import this."""
    return settings
"""
Centralized settings, loaded once from environment variables / .env file.

NOTE for Squad A: this file is shared infra. If you need to add auth-specific
settings (JWT_SECRET_KEY, JWT_ALGORITHM, etc.) add the fields here rather than
creating a second Settings class elsewhere — one source of truth.
"""
from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # --- Database / Redis (Squad A owns wiring in core/database.py, core/redis.py) ---
    database_url: str = "postgresql+asyncpg://nexdb:nexdb@localhost:5432/nexdb"
    redis_url: str = "redis://localhost:6379/0"

    # --- Auth (Squad A) ---
    jwt_secret_key: str = "change-me"
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 60

    # --- AI (Squad B) ---
    openai_api_key: str = ""
    openai_model: str = "gpt-4o"
    openai_embedding_model: str = "text-embedding-3-small"
    ai_request_timeout_seconds: int = 30
    ai_max_retries: int = 3

    # --- Cloudinary (Squad A) ---
    cloudinary_cloud_name: str = ""
    cloudinary_api_key: str = ""
    cloudinary_api_secret: str = ""


@lru_cache
def get_settings() -> Settings:
    """Cached singleton — import this everywhere instead of instantiating Settings()."""
    return Settings()

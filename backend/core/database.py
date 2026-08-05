"""
PLACEHOLDER — owned by Squad A.

Squad A: replace this with the real async engine/session setup (async engine,
sessionmaker, shared declarative Base). Squad B's modules only depend on
`get_session` as a FastAPI dependency, so as long as that signature stays the
same, nothing downstream breaks when you swap in the real implementation.
"""
from collections.abc import AsyncGenerator

from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker

from core.config import get_settings

_engine = create_async_engine(get_settings().database_url, echo=False)
_session_factory = async_sessionmaker(_engine, expire_on_commit=False)


async def get_session() -> AsyncGenerator[AsyncSession, None]:
    async with _session_factory() as session:
        yield session

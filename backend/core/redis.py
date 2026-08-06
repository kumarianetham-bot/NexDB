import logging
from typing import Optional
import redis.asyncio as aioredis
from core.config import settings

logger = logging.getLogger("nexdb.core.redis")


class RedisConnectionManager:
    """
    Centralized Redis Infrastructure Manager (Squad A Infrastructure component).
    Orchestrates high-throughput connection pools and handles lifecycle setups
    for caching, rate limiting, and background workers execution flows.
    """

    def __init__(self) -> None:
        self._pool: Optional[aioredis.ConnectionPool] = None
        self._client: Optional[aioredis.Redis] = None

    def initialize_pool(self) -> None:
        """
        Initializes the global connection pool using validated environment strings.
        Configures strict performance thresholds to maximize connection reuse and speed.
        """
        if self._pool is not None:
            return

      # Secure connection configuration with integrated safety parameters
        auth_segment = f":{settings.REDIS_PASSWORD}@" if settings.REDIS_PASSWORD else ""
        redis_url = f"redis://{auth_segment}{settings.REDIS_HOST}:{settings.REDIS_PORT}/0"
        
        try:
            self._pool = aioredis.ConnectionPool.from_url(
                url=redis_url,
                max_connections=50,       # Strict upper boundary matching Docker memory constraints
                socket_timeout=5.0,        # Drops hanging read/write operations to prevent event loop bottlenecks
                socket_connect_timeout=5.0,# Prevents startup starvation if the container boots out of sync
                retry_on_timeout=True,     # High-availability flag: seamlessly retries transient drops
                decode_responses=True      # Optimization: forces automatic parsing into plain text strings
            )
            logger.info("Centralized Redis Connection Pool instantiated successfully.")
        except Exception as error:
            logger.critical(f"Critical operational error during Redis pool initialization: {str(error)}")
            raise

    @property
    def client(self) -> aioredis.Redis:
        """
        Provides the central Redis execution instance (Singleton implementation).
        Ensures initialization has occurred before distributing transaction pipelines.
        """
        if self._pool is None:
            self.initialize_pool()
            
        if self._client is None and self._pool is not None:
            self._client = aioredis.Redis(connection_pool=self._pool)
            
        return self._client

    async def close_pool(self) -> None:
        """
        Gracefully terminates all active streams inside the shared connection pipeline.
        Invoked directly inside the FastAPI lifecycle shutdown hook to prevent memory leakage.
        """
        if self._client is not None:
            await self._client.aclose()
            
        if self._pool is not None:
            await self._pool.disconnect()
            
        self._client = None
        self._pool = None
        logger.info("Centralized Redis connection channels released and disconnected safely.")


# Instantiate the shared global connection manager singleton
redis_manager = RedisConnectionManager()


# Generic shortcut dependency helper providing immediate direct access to the operational pipeline
def get_redis_client() -> aioredis.Redis:
    """
    Returns the active operational core Redis instance.
    Utilized directly across controllers, sockets, or background scheduler targets.
    """
    return redis_manager.client

"""
Background worker entrypoint (arq). Run with:
    arq workers.worker.WorkerSettings

Any AI call expected to take >~500ms should be queued here instead of running
inline in a FastAPI request handler — this is what makes Redis's "AI Queue"
role real. The review/optimize/generate skills can all be queued this way;
start with review since it's the most latency-sensitive to get out of the
request path.
"""
from arq.connections import RedisSettings

from core.config import get_settings
from workers.jobs.ai_analysis_job import run_ai_analysis_job


async def startup(ctx):
    ctx["settings"] = get_settings()


async def shutdown(ctx):
    pass


class WorkerSettings:
    functions = [run_ai_analysis_job]
    on_startup = startup
    on_shutdown = shutdown

    @staticmethod
    def redis_settings() -> RedisSettings:
        return RedisSettings.from_dsn(get_settings().REDIS_URL)

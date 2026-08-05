"""
TODO (Squad B): implement the queued version of ai_review skills.

Flow: router.py enqueues this job instead of calling AIReviewService inline ->
job runs the skill -> saves result via AIAnalysisRepository -> publishes a
Redis Pub/Sub event (e.g. "analysis.completed") that the WebSocket layer
(modules/collaboration) picks up to notify the connected client in real time.
"""
from shared.ai.client import get_ai_client
from modules.ai_review.skills.detect_vulnerability import detect_vulnerabilities
from modules.ai_review.skills.fix import fix_sql
from modules.ai_review.skills.review import review_sql


async def run_ai_analysis_job(ctx, *, deb_id: str, sql: str, skill: str = "review") -> dict:
    ai_client = get_ai_client()

    if skill == "review":
        result = await review_sql(ai_client, sql)
    elif skill == "fix":
        result = await fix_sql(ai_client, sql)
    elif skill == "detect_vulnerability":
        result = await detect_vulnerabilities(ai_client, sql)
    else:
        raise NotImplementedError(f"Queued job for skill '{skill}' not yet implemented")

    # TODO: persist via AIAnalysisRepository (needs its own session here, since
    # this runs outside the FastAPI request/dependency-injection lifecycle) and
    # publish a Redis Pub/Sub "analysis.completed" event for the deb_id.

    return result.model_dump()

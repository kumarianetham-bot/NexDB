"""
TODO (Squad B): implement following the pattern in explain.py / generate.py:
  1. Add SUGGEST_INDEX_SYSTEM_PROMPT to shared/ai/prompts/suggest_index.py
  2. Add SuggestIndexResponse to schemas.py
  3. Implement suggest_indexes() below
  4. Wire a route in router.py

DEPENDS ON: modules/debs/reader.py (Squad A) for current schema + existing
indexes — without that context this skill can only guess from the query text,
which is a much weaker version of this feature. Sequence this after Squad A's
parser lands (see phase plan).

Suggested response shape:
{ "suggested_indexes": [{"table": str, "columns": [str], "reason": str, "estimated_impact": str}] }
"""
from shared.ai.client import AIClient


async def suggest_indexes(ai_client: AIClient, sql: str, schema_context: str | None = None) -> dict:
    raise NotImplementedError("suggest_indexes skill not yet implemented — see TODO above")

"""
TODO (Squad B): implement following the pattern in explain.py / generate.py:
  1. Add NORMALIZE_SYSTEM_PROMPT to shared/ai/prompts/normalize.py
     (check for 1NF/2NF/3NF violations, repeating groups, transitive dependencies)
  2. Add NormalizeResponse to schemas.py
  3. Implement recommend_normalization() below
  4. Wire a route in router.py

DEPENDS ON: modules/debs/reader.py (Squad A) — normalization analysis needs
the full table/column/FK shape, not just one SQL statement. Sequence this
after RAG (shared/rag/) is ready too, since grounding recommendations against
known normalization rules (via retrieval) will beat pure model guessing.

Suggested response shape:
{ "current_normal_form": str, "violations": [{"table": str, "issue": str, "suggestion": str}] }
"""
from shared.ai.client import AIClient


async def recommend_normalization(ai_client: AIClient, schema_context: str) -> dict:
    raise NotImplementedError("recommend_normalization skill not yet implemented — see TODO above")

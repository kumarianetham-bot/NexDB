# NexDB AI — Backend Scaffold (Squad B)

This is the Squad B slice of the backend: AI + Collaboration. Squad A's slice
(`auth`, `debs`, `core/database.py`, `core/redis.py`, etc.) is not included
here — merge it in alongside this when both squads are ready.

## What's working right now

- `shared/ai/client.py` — full OpenAI wrapper (retries, JSON mode, embeddings). Done.
- `modules/ai_review/skills/explain.py` — done, working end to end.
- `modules/ai_review/skills/generate.py` — done, working end to end.
- `modules/ai_review/skills/review.py` — done, working end to end (schema-grounding TODO noted inline).
- `modules/ai_review/skills/optimize.py` — done, returns raw dict (schema TODO noted inline).
- Full `router.py` / `services.py` / `repository.py` / `models.py` chain for `ai_review`.

## What's stubbed (`NotImplementedError`) — build these next, one at a time

- `modules/ai_review/skills/fix.py`
- `modules/ai_review/skills/detect_vulnerability.py`
- `modules/ai_review/skills/suggest_index.py`
- `modules/ai_review/skills/normalize.py`
- `modules/collaboration/*` (models, repository, services, router — messages + comments + WebSocket)
- `workers/jobs/ai_analysis_job.py` (queued job, only handles "review" skill so far)

Each stub file has a docstring explaining exactly what to build and which
existing file to copy the pattern from. Recommended build order matches the
phase plan we discussed:

1. `fix.py` (self-contained, no dependencies)
2. `detect_vulnerability.py` (self-contained)
3. `collaboration` module (messages first, then WebSocket)
4. `suggest_index.py` (needs Squad A's schema reader — coordinate before starting)
5. `normalize.py` (needs schema reader + ideally RAG)

## Running it locally

```bash
cp backend/.env.example backend/.env   # fill in OPENAI_API_KEY at minimum
docker compose up --build
```

- API: http://localhost:8000/docs (Swagger UI — try `/ai/explain` and `/ai/generate` immediately, no schema needed)
- Health check: http://localhost:8000/health

## Rules to keep the architecture intact as you build

- **Never import `openai` outside `shared/ai/client.py`.** Skills call `AIClient`, not the SDK.
- **Never touch the DB session outside `repository.py` files.** `services.py` calls repositories, not `session.execute()` directly.
- **Never import `modules.debs.models` directly** once Squad A's `debs` module exists — use `modules.debs.reader` (their public read interface) instead. Same rule applies to any module reaching into another's internals.
- One skill = one file in `skills/`. Don't grow `services.py` into a god-file again.

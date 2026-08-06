**A few rules worth keeping in mind when touching this code:**
- Routers and services never write raw SQL or hit the DB session directly — that only happens inside each module's `repository.py`.
- Nothing outside `debs/` imports `debs.models` directly — go through `debs/reader.py` instead.
- `openai` is only ever imported in `shared/ai/client.py`. Everything else calls `AIClient`.
- Each AI skill follows the same shape: prompt in `shared/ai/prompts/`, schema in `schemas.py`, logic in `skills/`, orchestration in `services.py`, route in `router.py`.

**Run it locally:**

Docker:
```bash
cp backend/.env.example backend/.env   # fill in your values
docker compose up --build
```

Or natively (no Docker):
```bash
cd backend
python -m venv venv
venv\Scripts\activate        # source venv/bin/activate on Mac/Linux
pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

API docs at `http://localhost:8000/docs`, health check at `/health`.

---

## Notes for whoever's picking this up next

- pgvector isn't set up on every local machine yet — if `shared/rag/models.py` fails to create its table on startup, that's why. Fine to ignore until you're actually working on embeddings/RAG.
- Alembic isn't wired in yet — tables get created via `create_all` on startup for now, which is fine for dev but won't handle schema changes to existing tables. Worth setting up properly before this goes anywhere near production.
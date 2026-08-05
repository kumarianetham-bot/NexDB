# NexDB AI — Backend

An AI-powered collaborative database development platform. Backend follows
Clean Architecture / DDD-lite / Modular Monolith principles, split across two
squads.

---

## 🎯 Squad Ownership

```text
backend/
├── core/                          # Squad A — db, redis, security, websockets, config, exceptions
├── shared/
│   ├── rag/                       # Squad A — retriever, embedder, models (infra only)
│   └── ai/                        # Squad B — OpenAI client wrapper, prompt templates
└── modules/
    ├── auth/                      # Squad A — router, services, repository, models, schemas
    ├── debs/                      # Squad A — the aggregate root (router, parser, reader, etc.)
    ├── ai_review/                 # Squad B — AI skills (explain, generate, review, fix, etc.)
    └── collaboration/             # Squad B — messages, comments, WebSocket
```

---

## 🏛️ Architectural Guardrails (both squads)

### 1. Repository Pattern — strict isolation
Routers and services never write raw SQLAlchemy queries or touch the DB
session directly. All SQL/ORM access lives inside each module's
`repository.py`.

### 2. Cross-module communication via `debs/reader.py`
`ai_review` and `collaboration` are forbidden from importing `debs.models` or
calling `debs.repository` directly. `debs/reader.py` is the stable, public,
read-only interface other modules consume.

### 3. RAG infra vs. AI logic
Squad A owns `shared/rag/` (embedder, retriever — the vector storage
highway). Squad B owns `shared/ai/` (the OpenAI client + prompts — the
business logic that calls it). `ai_review` skills import Squad A's retriever;
they never touch vector storage directly.

### 4. The OpenAI SDK
`openai` is imported **only** in `shared/ai/client.py`. Every AI skill calls
`AIClient`, never the SDK directly.

---

## 📁 Component Breakdown

### Core Infrastructure (`/core`)
- `config.py` — Pydantic Settings, loads all environment variables
- `database.py` — async SQLAlchemy engine + `get_db` session dependency
  (aliased as `get_session` for Squad B's modules)
- `redis.py` — connection pool for caching and job routing
- `security.py` — password hashing, JWT generation/validation
- `websockets.py` — central connection manager for live client streams
- `exceptions.py` — global error handling middleware

### Auth (`/modules/auth`)
CRUD-shaped module handling user onboarding, Google OAuth, and token cycles.

### Debs — the aggregate root (`/modules/debs`)
- `parser.py` — SQL DDL ↔ JSON schema conversion
- `reader.py` — safe read-only gateway (e.g. `get_deb_context_for_ai(deb_id)`)
  preventing cross-squad cyclic dependencies

### AI Review (`/modules/ai_review`)
One file per AI capability under `skills/` (explain, generate, review,
optimize, fix, detect_vulnerability, suggest_index, normalize). Each skill:
prompt in `shared/ai/prompts/<skill>.py` → schema in `schemas.py` →
implementation in `skills/<skill>.py` → orchestration in `services.py` →
endpoint in `router.py`.

### Collaboration (`/modules/collaboration`)
Chat messages, comments, and WebSocket real-time updates for a given `deb_id`.

---

## 🛠️ Local Setup

**Via Docker (recommended once `.env` has all required vars):**
```bash
cp backend/.env.example backend/.env   # fill in required values
docker compose up --build
```

**Native (Windows-friendly, no Docker required):**
```bash
cd backend
python -m venv venv
venv\Scripts\activate        # or `source venv/bin/activate` on Mac/Linux
pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

- API docs: http://localhost:8000/docs
- Health check: http://localhost:8000/health

---

## 🤝 Hand-off Points

- **Squad B needs Deb data** → use `backend.modules.debs.reader`. Never import
  `debs.models` directly.
- **Squad B needs retrieval/RAG** → use `shared/rag/retriever.py`. Squad B
  does not touch vector storage internals.
- **Squad A needs an AI capability** → call it through `modules.ai_review`'s
  router/service layer, not the OpenAI SDK directly.
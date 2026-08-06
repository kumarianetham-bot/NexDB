# NexDB

An AI-assisted database design workspace. Write SQL, get live AI review (optimization, vulnerability, and redundancy flags), see your schema drawn out on a canvas, collaborate with your team, and browse public "Debs" (shared schema repositories).

## Project layout

This repo has two halves:

nexdb-app/        → frontend (React + Vite)
backend/           → backend (FastAPI)

They're developed on separate branches and merged into main once tested together.

---

## Frontend

React + Vite, Tailwind for styling.

**Screens:**
- Login / Sign up (email+password, Google button)
- Dashboard — your Debs, AI insight summary, team activity, system health
- Workspace — Monaco SQL editor, drag-able ER canvas, AI review panel, AI chat, import/export schema.sql
- Optimization Suggestion — detail view of a single AI suggestion, before/after diff
- Team Space — active projects, teammates, chat
- Explore — browse and fork public Debs
- Settings — profile, language (EN/FR), appearance, AI behavior, notifications, security

**Design:** palette is signal (electric blue), structure (teal), alloy (silver) — these feed the gradient used across the logo, buttons, active nav, and canvas connectors. Type is Space Grotesk for display, Inter for UI text, JetBrains Mono for code.

**Run it:**

cd nexdb-app
npm install
npm run dev

Build for production with npm run build (outputs to dist/). Switch language with the globe toggle in the top bar.

---

## Backend

FastAPI, Postgres (+ pgvector for embeddings), Redis. Split into modules, each owning its own router/service/repository/models — no module reaches into another's internals directly.

backend/
├── core/                # db, redis, security, websockets, config, exceptions
├── shared/
│   ├── rag/              # embedder, retriever — vector storage infra
│   └── ai/                # OpenAI client wrapper + prompt templates
└── modules/
    ├── auth/              # user onboarding, Google OAuth, tokens
    ├── debs/               # the core aggregate — schemas, projects
    ├── ai_review/          # AI skills: explain, generate, review, fix, etc.
    └── collaboration/      # messages, comments, WebSocket

**A few rules worth keeping in mind when touching this code:**
- Routers and services never write raw SQL or hit the DB session directly — that only happens inside each module's repository.py.
- Nothing outside debs/ imports debs.models directly — go through debs/reader.py instead.
- openai is only ever imported in shared/ai/client.py. Everything else calls AIClient.
- Each AI skill follows the same shape: prompt in shared/ai/prompts/, schema in schemas.py, logic in skills/, orchestration in services.py, route in router.py.

**Run it locally:**

Docker:

cp backend/.env.example backend/.env   # fill in your values
docker compose up --build

Or natively (no Docker):

cd backend
python -m venv venv
venv\Scripts\activate        # source venv/bin/activate on Mac/Linux
pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000

API docs at http://localhost:8000/docs, health check at /health.

---

## Notes for whoever's picking this up next

- pgvector isn't set up on every local machine yet — if shared/rag/models.py fails to create its table on startup, that's why. Fine to ignore until you're actually working on embeddings/RAG.
- Alembic isn't wired in yet — tables get created via create_all on startup for now, which is fine for dev but won't handle schema changes to existing tables. Worth setting up properly before this goes anywhere near production.
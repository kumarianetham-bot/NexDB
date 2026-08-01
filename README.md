# NexDB System Architecture

## 🚀 Squad A — Core Infra, Auth & Debs Domain

Welcome to the **Squad A** development guide. Our squad is responsible for the foundational layers of the NexDB system, user management, and the core domain aggregate (**Debs**). 

---

## 🎯 Squad Scope & Responsibilities

Squad A owns all files related to core infrastructure, user authentication, and the core database modeling module, including the underlying RAG infrastructure:

```text
backend/
├── core/                          # 100% Owned (db, redis, security, websockets, config, exceptions)
├── shared/
│   └── rag/                       # 100% Owned (retriever, embedder, models) — Infra only
└── modules/
    ├── auth/                      # 100% Owned (router, services, repository, models, schemas)
    └── debs/                      # 100% Owned (router, services, repository, parser, reader, models, schemas)
```

---

## 🏛️ Architectural Guardrails & Rules

To prevent merge conflicts with Squad B and avoid tight coupling, Squad A must enforce the following structural patterns:

### 1. The Repository Pattern (Strict Isolation)
* **Rule**: Routers and Services must **never** write raw SQLAlchemy queries or trigger direct DB mutations inline.
* **Implementation**: All SQL interactions, ORM lookups, and transaction boundaries must live inside `repository.py` within each module. 

### 2. Cross-Module Communication via `debs/reader.py`
* **Rule**: Other modules (like Squad B's `ai_review` or `collaboration`) are **strictly forbidden** from importing `debs/models.py` or calling `debs/repository.py` directly.
* **Our Duty**: Squad A must maintain `debs/reader.py` as a stable, public, **read-only interface**. It provides clean data transfer objects (DTOs) or dicts to external modules safely without exposing raw database states.

### 3. RAG Infrastructure vs. AI Logic
* **Rule**: Squad A builds and maintains the **vector highway** (`shared/rag/`), not the business prompts.
* **Boundary**: We write the `embedder.py` (generating vectors) and `retriever.py` (executing pgvector similarity searches). Squad B imports our retriever to feed their skills, but they do not touch the vector storage infrastructure.

---

## 📁 Detailed Component Breakdown

### 🔧 1. Core Infrastructure (`/core`)
* **`config.py`**: Pydantic Settings management (loads environment variables safely).
* **`database.py`**: Initializes SQLAlchemy's `create_async_engine` and provides the asynchronous session dependency (`get_db`).
* **`redis.py`**: Manages the connection pool for caching and backend job routing.
* **`security.py`**: Core encryption scripts (bcrypt password hashing, JWT generation, and token expiration logic).
* **`websockets.py`**: Central system connection manager tracking active client streams.
* **`exceptions.py`**: Global error handling framework mapped to FastAPI middleware.

### 🔐 2. Authentication Module (`/modules/auth`)
* A standard, highly optimized CRUD-shaped module handling user onboarding and token cycles.
* Uses `auth/repository.py` to isolate database reads and writes for `User` records.

### 📊 3. Debs Domain Module (`/modules/debs`) — *The Aggregate Root*
* **`parser.py`**: Code converter responsible for transforming raw SQL DDL code strings to structured JSON schemas and vice versa.
* **`reader.py`**: The secure gateway exposing safe methods like `get_deb_context_for_ai(deb_id)` to prevent cross-squad cyclic dependencies.

---

## 🛠️ Local Setup & Quick Start

1. Ensure the shared `.env` file contains your PostgreSQL, Redis, and PgVector credentials.
2. Spin up the localized databases using docker:
   ```bash
   docker-compose up -d postgres redis
   ```
3. Initialize your python environment and dependencies:
   ```bash
   cd backend
   pip install -r requirements.txt
   ```
4. Run the application entry point to verify routers register successfully:
   ```bash
   fastapi dev main.py
   ```

---

## 🤝 Collaboration Hand-off Points

* **When Squad B needs Deb data**: Direct them to `backend.modules.debs.reader`. Do not let them import `debs.models`.
* **When Squad B runs background evaluations**: Provide them with the `shared/rag/retriever.py` utility methods so they can pull raw chunk similarities into their AI prompts seamlessly.

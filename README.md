# DIN Backend — FastAPI Auth Starter

Secure user registration & login scaffold: bcrypt password hashing, JWT
access + refresh tokens, PostgreSQL via SQLAlchemy 2.0.

## Structure

```
app/
  core/
    config.py      # Settings (env vars)
    database.py    # SQLAlchemy engine/session
    security.py    # Password hashing + JWT
    deps.py         # get_current_user dependency
  models/
    user.py        # User table
  schemas/
    user.py        # Pydantic request/response models
  routers/
    auth.py        # /auth/register, /auth/login, /auth/refresh
    users.py        # /users/me (protected example)
  main.py           # App entrypoint
requirements.txt
.env.example
```

## Setup

1. Create a virtualenv and install deps:
   ```bash
   python3 -m venv venv
   source venv/bin/activate       # Windows: venv\Scripts\activate
   pip install -r requirements.txt
   ```

2. Copy `.env.example` to `.env` and fill in real values — **especially**
   `SECRET_KEY`. Generate one with:
   ```bash
   python -c "import secrets; print(secrets.token_urlsafe(64))"
   ```

3. Make sure PostgreSQL is running and the database in `DATABASE_URL`
   exists. Tables are auto-created on startup via `Base.metadata.create_all`
   (fine for dev — swap in Alembic migrations before production).

4. Run the server:
   ```bash
   uvicorn app.main:app --reload --port 4000
   ```

5. Interactive docs: http://localhost:4000/docs

## Endpoints

| Method | Path             | Auth | Description                          |
|--------|------------------|------|---------------------------------------|
| POST   | /auth/register   | —    | Create account (hashed password)      |
| POST   | /auth/login      | —    | Get access + refresh token            |
| POST   | /auth/refresh    | —    | Exchange refresh token for new pair   |
| GET    | /users/me        | ✅   | Return the logged-in user's profile   |
| GET    | /health          | —    | Health check                          |

## Security notes

- Passwords are hashed with **bcrypt** (via passlib) — plaintext is never
  stored, and hashing is deliberately slow to resist brute force.
- Login returns a generic "Incorrect email or password" error for both a
  nonexistent user and a wrong password, so attackers can't enumerate
  registered emails.
- Access tokens are short-lived (30 min default); refresh tokens are
  longer-lived (7 days) and used only to mint new access tokens.
- Registration enforces a minimum password strength (8+ chars, upper,
  lower, digit) via a Pydantic validator — tune this to your needs.
- Swap `SECRET_KEY` for a long random value before deploying, and never
  commit `.env` to git.

## Quick test with curl

```bash
curl -X POST http://localhost:4000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"full_name":"Kuma T","email":"kuma@example.com","password":"Passw0rd123"}'

curl -X POST http://localhost:4000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"kuma@example.com","password":"Passw0rd123"}'

curl http://localhost:4000/users/me \
  -H "Authorization: Bearer <access_token_from_login>"
```

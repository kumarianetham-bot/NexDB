# Secure FastAPI Auth Backend

A minimal, secure user registration + login backend using FastAPI, SQLAlchemy, bcrypt password hashing, and JWT tokens.

## Setup

Open a terminal (Terminal on Mac, PowerShell/Git Bash on Windows), navigate to this folder, then:

```bash
python -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

## Run

```bash
uvicorn app.main:app --reload
```

Open http://127.0.0.1:8000/docs for interactive Swagger UI.

## Endpoints

- `POST /register` — body: `{"email": "...", "password": "..."}` → creates a user, returns id/email (never the password)
- `POST /login` — form fields `username` (use the email) + `password` → returns a JWT `access_token`
- `GET /me` — send header `Authorization: Bearer <token>` → returns the logged-in user's info

## Security notes

- Passwords are hashed with bcrypt (salted, slow-by-design) before storage — plaintext is never saved.
- `/login` returns a generic error on failure so attackers can't tell whether the email or password was wrong.
- `SECRET_KEY` should be set as an environment variable in production, not hardcoded.
- `users.db` (SQLite) is fine for development; swap the URL in `app/database.py` for Postgres/MySQL in production.
- Always run behind HTTPS in production so tokens aren't exposed in transit.

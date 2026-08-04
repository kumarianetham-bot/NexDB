# Backend Dockerfile

FROM python:3.10-slim-bullseye AS builder

# Prevent Python from writing .pyc files and force unbuffered logging
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

WORKDIR /build

# Install minimal OS build dependencies needed to compile C-extensions (like pgvector/psycopg2)
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

# Upgrade pip and copy the application dependencies
RUN pip install --no-cache-dir --upgrade pip
COPY requirements.txt .

# Install dependencies globally to /usr/local/lib/python3.10/site-packages
RUN pip install --no-cache-dir -r requirements.txt


# ==============================================================================
# STAGE 2: Secure Runtime Environment
# ==============================================================================
FROM python:3.10-slim-bullseye AS runner

# Keep environment variables clean
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

WORKDIR /app

# Security: Create a dedicated, low-privilege system group and user without login shells
RUN groupadd -g 10001 appgroup && \
    useradd -u 10001 -g appgroup -m -s /sbin/nologin appuser

# Install only the necessary runtime shared libraries for PostgreSQL (no compilers left behind)
RUN apt-get update && apt-get install -y --no-install-recommends \
    libpq5 \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Copy pre-compiled dependencies from the builder stage
COPY --from=builder /usr/local/lib/python3.10/site-packages /usr/local/lib/python3.10/site-packages
COPY --from=builder /usr/local/bin /usr/local/bin

# Copy the rest of the application codebase and enforce user ownership
COPY --chown=appuser:appgroup . .

# Security: Restrict directory permissions and set up ephemeral tmpfs
RUN chmod -R 755 /app && \
    mkdir -p /tmp && \
    chown appuser:appgroup /tmp

# Drop root privileges and switch to the unprivileged system user
USER appuser

# Document that the API container listens on port 8000
EXPOSE 8000

# Default command to run the API (overridden for the background worker in docker-compose)
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]

# Original By Kalina · handy commands
# The production targets read backend/.env.production (never commit it).

ENV_FILE ?= .env.production

.PHONY: demo dev build test migrate-prod seed-credentials backend-prod

# Browser-only demo: both frontends built and served together. No backend.
demo:
	npm run demo

# Development API on SQLite.
dev:
	cd backend && uv run uvicorn app.main:app --reload --port 8000

build:
	npm run build

test:
	cd backend && uv run pytest

# Neon: create or update the tables through the direct connection.
migrate-prod:
	cd backend && uv run --env-file $(ENV_FILE) alembic upgrade head

# Neon: create the single owner login. No demo data.
seed-credentials:
	cd backend && uv run --env-file $(ENV_FILE) python -m app.seed_credentials

# Neon: run the API against the production database.
backend-prod:
	cd backend && uv run --env-file $(ENV_FILE) uvicorn app.main:app --host 0.0.0.0 --port 8000

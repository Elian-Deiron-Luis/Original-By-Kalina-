import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent

# "production" switches the app to Neon Postgres. Anything else is local development.
ENVIRONMENT = os.getenv("ENVIRONMENT", "development").strip().lower()
IS_PRODUCTION = ENVIRONMENT == "production"


def _as_sqlalchemy_url(url: str) -> str:
    if url.startswith("postgres://"):
        return "postgresql+psycopg://" + url[len("postgres://") :]
    if url.startswith("postgresql://"):
        return "postgresql+psycopg://" + url[len("postgresql://") :]
    return url


def _database_url() -> str:
    url = os.getenv("DATABASE_URL", "").strip()
    if not url:
        if IS_PRODUCTION:
            raise RuntimeError("DATABASE_URL must be set when ENVIRONMENT=production.")
        # Local development uses SQLite inside backend/.
        return f"sqlite:///{(BASE_DIR / 'original_kalina.db').as_posix()}"
    return _as_sqlalchemy_url(url)


def _migration_url() -> str:
    # Neon migrations use the direct (unpooled) connection; the app uses the pooled one.
    if IS_PRODUCTION:
        direct = os.getenv("DATABASE_URL_UNPOOLED", "").strip()
        if direct:
            return _as_sqlalchemy_url(direct)
    return DATABASE_URL


# The app (runtime) connection. On Neon this is the pooled URL.
DATABASE_URL = _database_url()

# The migration connection. On Neon this is DATABASE_URL_UNPOOLED.
MIGRATION_DATABASE_URL = _migration_url()

# Dev/demo passcode. Set OWNER_PASSWORD in production (never commit it).
OWNER_PASSWORD = os.getenv("OWNER_PASSWORD", "kalina-demo")

# Extra allowed frontend origins for CORS, separated by commas.
EXTRA_ORIGINS = [o.strip() for o in os.getenv("FRONTEND_ORIGINS", "").split(",") if o.strip()]

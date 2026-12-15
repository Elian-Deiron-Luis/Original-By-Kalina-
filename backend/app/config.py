import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent


def _database_url() -> str:
    url = os.getenv("DATABASE_URL", "").strip()
    if not url:
        # Local development uses SQLite inside backend/.
        return f"sqlite:///{(BASE_DIR / 'original_kalina.db').as_posix()}"
    if url.startswith("postgres://"):
        url = "postgresql+psycopg://" + url[len("postgres://") :]
    elif url.startswith("postgresql://"):
        url = "postgresql+psycopg://" + url[len("postgresql://") :]
    return url


DATABASE_URL = _database_url()

# Dev/demo passcode. Set OWNER_PASSWORD in production (never commit it).
OWNER_PASSWORD = os.getenv("OWNER_PASSWORD", "kalina-demo")

# Extra allowed frontend origins for CORS, separated by commas.
EXTRA_ORIGINS = [o.strip() for o in os.getenv("FRONTEND_ORIGINS", "").split(",") if o.strip()]

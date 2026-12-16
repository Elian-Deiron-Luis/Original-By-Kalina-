"""Prepare a production database: tables and the single owner login, no demo data.

Run with: make seed-credentials
Needs backend/.env.production with ENVIRONMENT=production, DATABASE_URL,
DATABASE_URL_UNPOOLED and OWNER_PASSWORD.
"""

import os

from .config import IS_PRODUCTION, OWNER_PASSWORD
from .database import Base, SessionLocal, engine
from .models import StoreSettings, now_iso


def main() -> None:
    if not IS_PRODUCTION:
        raise SystemExit("ENVIRONMENT=production is required. Use: make seed-credentials")

    if not os.getenv("OWNER_PASSWORD", "").strip():
        raise SystemExit("Set OWNER_PASSWORD in backend/.env.production first.")
    if OWNER_PASSWORD == "kalina-demo":
        raise SystemExit("OWNER_PASSWORD is still the demo passcode. Choose a private one.")

    Base.metadata.create_all(bind=engine)

    with SessionLocal() as db:
        if db.get(StoreSettings, 1) is None:
            db.add(StoreSettings(id=1, updated_at=now_iso()))
            db.commit()

    print("Production tables ready.")
    print("Owner login ready: one owner account (passcode from OWNER_PASSWORD, not shown).")
    print("No demo products or orders were added.")


if __name__ == "__main__":
    main()

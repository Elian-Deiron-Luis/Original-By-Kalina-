import os
import tempfile
from pathlib import Path

_TMP = Path(tempfile.mkdtemp(prefix="obk-test-"))
os.environ["DATABASE_URL"] = f"sqlite:///{(_TMP / 'test.db').as_posix()}"
os.environ["OWNER_PASSWORD"] = "test-owner-pass"
os.environ["FRONTEND_ORIGINS"] = ""

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.database import Base, SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.seed import seed_if_empty  # noqa: E402

OWNER_KEY = "test-owner-pass"


def owner_headers(key: str = OWNER_KEY) -> dict[str, str]:
    return {"X-Owner-Key": key}


@pytest.fixture()
def client() -> TestClient:
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        seed_if_empty(db)
    with TestClient(app) as test_client:
        yield test_client

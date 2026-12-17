import os
import tempfile
from pathlib import Path
from types import SimpleNamespace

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


@pytest.fixture()
def customer_inbox(client: TestClient, monkeypatch: pytest.MonkeyPatch) -> SimpleNamespace:
    """Capture the emailed codes and sign customers in during a test."""
    from app import customer_auth

    sent: list[dict[str, str]] = []
    monkeypatch.setattr(
        customer_auth,
        "send_verification_email",
        lambda to_email, code: sent.append({"to": to_email, "code": code}),
    )

    def register(email: str):
        return client.post("/api/customer/register", json={"email": email})

    def verify(email: str, code: str | None = None):
        return client.post(
            "/api/customer/verify",
            json={"email": email, "code": code if code is not None else sent[-1]["code"]},
        )

    def sign_in(email: str = "maria@example.com") -> dict[str, object]:
        assert register(email).status_code == 202
        body = verify(email).json()
        return {
            "token": body["token"],
            "headers": {"Authorization": f"Bearer {body['token']}"},
        }

    return SimpleNamespace(sent=sent, register=register, verify=verify, sign_in=sign_in)

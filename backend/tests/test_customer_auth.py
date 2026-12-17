from datetime import datetime, timedelta, timezone
from types import SimpleNamespace

from fastapi.testclient import TestClient
from sqlalchemy import select

from app.database import SessionLocal
from app.models import EmailCode


def shift_last_code(seconds_ago: int, **values: str) -> None:
    """Move the newest code back in time or change its fields."""
    with SessionLocal() as db:
        row = db.scalars(select(EmailCode).order_by(EmailCode.id.desc())).first()
        assert row is not None
        row.created_at = (
            datetime.now(timezone.utc) - timedelta(seconds=seconds_ago)
        ).isoformat()
        for key, value in values.items():
            setattr(row, key, value)
        db.commit()


def test_register_verify_and_single_use(
    client: TestClient, customer_inbox: SimpleNamespace
) -> None:
    res = customer_inbox.register("Ana@Example.com")
    assert res.status_code == 202
    body = res.json()
    assert body == {"ok": True, "cooldown_seconds": 60, "expires_in_seconds": 300}
    assert len(customer_inbox.sent) == 1
    code = customer_inbox.sent[0]["code"]
    assert len(code) == 6 and code.isdigit()

    wrong_code = "000000" if code != "000000" else "111111"
    wrong = customer_inbox.verify("ana@example.com", wrong_code)
    assert wrong.status_code == 400
    assert "not right" in wrong.json()["detail"]

    ok = customer_inbox.verify("ana@example.com", code)
    assert ok.status_code == 200
    data = ok.json()
    assert data["email"] == "ana@example.com"
    assert data["token"]
    assert data["expires_at"]

    # The same code cannot be used twice.
    again = customer_inbox.verify("ana@example.com", code)
    assert again.status_code == 400

    # A verified customer can use the session on protected routes.
    headers = {"Authorization": f"Bearer {data['token']}"}
    orders = client.get("/api/orders", params={"email": "ana@example.com"}, headers=headers)
    assert orders.status_code == 200


def test_resend_cooldown_and_new_code_replaces_old(
    client: TestClient, customer_inbox: SimpleNamespace
) -> None:
    assert customer_inbox.register("b@example.com").status_code == 202
    first_code = customer_inbox.sent[-1]["code"]

    blocked = customer_inbox.register("b@example.com")
    assert blocked.status_code == 429
    assert blocked.headers.get("retry-after")

    shift_last_code(61)
    assert customer_inbox.register("b@example.com").status_code == 202
    second_code = customer_inbox.sent[-1]["code"]

    # Only the newest code works.
    assert customer_inbox.verify("b@example.com", first_code).status_code == 400
    assert customer_inbox.verify("b@example.com", second_code).status_code == 200


def test_expired_code_is_rejected(
    client: TestClient, customer_inbox: SimpleNamespace
) -> None:
    customer_inbox.register("c@example.com")
    code = customer_inbox.sent[-1]["code"]
    shift_last_code(
        0, expires_at=(datetime.now(timezone.utc) - timedelta(minutes=1)).isoformat()
    )
    res = customer_inbox.verify("c@example.com", code)
    assert res.status_code == 400
    assert "expired" in res.json()["detail"].lower()


def test_attempt_limit(client: TestClient, customer_inbox: SimpleNamespace) -> None:
    customer_inbox.register("d@example.com")
    code = customer_inbox.sent[-1]["code"]
    wrong_code = "000000" if code != "000000" else "111111"

    for _ in range(5):
        assert customer_inbox.verify("d@example.com", wrong_code).status_code == 400

    blocked = customer_inbox.verify("d@example.com", code)
    assert blocked.status_code == 429


def test_unverified_cannot_order_or_read_orders(client: TestClient) -> None:
    order = {
        "customer_name": "Ana",
        "customer_email": "ana@example.com",
        "items": [{"product_id": 1, "size": "", "quantity": 1}],
    }
    assert client.post("/api/orders", json=order).status_code == 401
    assert client.get("/api/orders", params={"email": "ana@example.com"}).status_code == 401
    assert (
        client.patch(
            "/api/orders/1",
            json={"email": "ana@example.com", "items": [{"product_id": 1, "quantity": 1}]},
        ).status_code
        == 401
    )


def test_invalid_email_is_rejected(
    client: TestClient, customer_inbox: SimpleNamespace
) -> None:
    assert customer_inbox.register("not-an-email").status_code == 400


def test_email_enumeration_gets_the_same_answer(
    client: TestClient, customer_inbox: SimpleNamespace
) -> None:
    first = customer_inbox.register("known@example.com")
    assert first.status_code == 202
    assert customer_inbox.verify("known@example.com").status_code == 200

    shift_last_code(61)
    again = customer_inbox.register("known@example.com")
    assert again.status_code == 202
    assert set(again.json()) == set(first.json())

    fresh = customer_inbox.register("brand-new@example.com")
    assert fresh.status_code == 202
    assert set(fresh.json()) == set(first.json())


def test_send_failure_does_not_block_a_retry(
    client: TestClient, customer_inbox: SimpleNamespace, monkeypatch
) -> None:
    from app import customer_auth

    working = customer_auth.send_verification_email

    def broken(*_args: object) -> None:
        raise RuntimeError("Resend is down")

    monkeypatch.setattr(customer_auth, "send_verification_email", broken)
    assert customer_inbox.register("e@example.com").status_code == 502

    monkeypatch.setattr(customer_auth, "send_verification_email", working)
    assert customer_inbox.register("e@example.com").status_code == 202

from types import SimpleNamespace

from fastapi.testclient import TestClient

from conftest import owner_headers


def public_stock(client: TestClient) -> dict[int, int]:
    return {p["id"]: p["stock"] for p in client.get("/api/products").json()}


def test_customer_orders_can_merge_lookup_and_edit(
    client: TestClient, customer_inbox: SimpleNamespace
) -> None:
    session = customer_inbox.sign_in("Maria@Example.com")
    headers = session["headers"]

    payload = {
        "customer_name": "Maria",
        "customer_phone": "",
        "customer_email": "Maria@Example.com",
        "note": "Cash on 2026-12-20 at The studio",
        "payment": "cash",
        "meet_at": "2026-12-20",
        "meet_place": "The studio",
        "deliver_at": "2026-12-20",
        "merge_open": True,
        "items": [{"product_id": 1, "size": "", "quantity": 1}],
    }
    created = client.post("/api/orders", json=payload, headers=headers)
    assert created.status_code == 201
    order = created.json()
    assert order["customer_email"] == "maria@example.com"
    assert order["payment"] == "cash"
    assert order["meet_at"] == "2026-12-20"
    assert order["meet_place"] == "The studio"
    assert order["deliver_at"] == "2026-12-20"
    assert order["subtotal_cents"] == 2800
    assert order["shipping_cents"] == 700
    assert order["total_cents"] == 3500
    assert order["items"][0]["size"] == ""
    assert public_stock(client)[1] == 23

    # A second piece with the same email is added to the open order.
    merged = client.post(
        "/api/orders",
        json={
            **payload,
            "payment": "card",
            "items": [{"product_id": 2, "size": "", "quantity": 1}],
        },
        headers=headers,
    )
    assert merged.status_code == 201
    merged_order = merged.json()
    assert merged_order["id"] == order["id"]
    assert merged_order["code"] == order["code"]
    assert len(merged_order["items"]) == 2
    assert public_stock(client)[1] == 23
    assert public_stock(client)[2] == 2

    # Customers can find their orders by email, any letter case.
    found = client.get(
        "/api/orders", params={"email": "MARIA@example.com"}, headers=headers
    )
    assert found.status_code == 200
    assert [o["code"] for o in found.json()] == [order["code"]]
    assert (
        client.get(
            "/api/orders", params={"email": "other@example.com"}, headers=headers
        ).status_code
        == 403
    )

    # Owner sees payment and delivery details too.
    owner_orders = client.get("/api/owner/orders", headers={"X-Owner-Key": "test-owner-pass"}).json()
    assert owner_orders[0]["payment"] == "cash"
    assert owner_orders[0]["meet_place"] == "The studio"

    # The customer can edit quantities and the meeting day while the order is new.
    edited = client.patch(
        f"/api/orders/{order['id']}",
        json={
            "email": "maria@example.com",
            "items": [{"product_id": 1, "quantity": 2}],
            "meet_at": "2026-12-22",
            "meet_place": "Santo Domingo",
        },
        headers=headers,
    )
    assert edited.status_code == 200
    edited_order = edited.json()
    assert [(i["product_id"], i["quantity"]) for i in edited_order["items"]] == [(1, 2)]
    assert edited_order["subtotal_cents"] == 5600
    assert edited_order["total_cents"] == 6300
    assert edited_order["meet_at"] == "2026-12-22"
    assert edited_order["meet_place"] == "Santo Domingo"
    assert edited_order["deliver_at"] == "2026-12-22"
    assert public_stock(client)[1] == 22
    assert public_stock(client)[2] == 3

    # Another signed-in email cannot edit this order.
    intruder = customer_inbox.sign_in("intruder@example.com")
    wrong = client.patch(
        f"/api/orders/{order['id']}",
        json={"email": "intruder@example.com", "items": [{"product_id": 1, "quantity": 1}]},
        headers=intruder["headers"],
    )
    assert wrong.status_code == 403

    # Once the owner starts preparing it, the customer can no longer change it.
    client.patch(
        f"/api/owner/orders/{order['id']}/status",
        json={"status": "preparing"},
        headers={"X-Owner-Key": "test-owner-pass"},
    )
    locked = client.patch(
        f"/api/orders/{order['id']}",
        json={"email": "maria@example.com", "items": [{"product_id": 1, "quantity": 1}]},
        headers=headers,
    )
    assert locked.status_code == 400


def test_customer_can_swap_a_piece_and_delete_a_new_order(
    client: TestClient, customer_inbox: SimpleNamespace
) -> None:
    headers = customer_inbox.sign_in("swap@example.com")["headers"]
    created = client.post(
        "/api/orders",
        json={
            "customer_name": "Swap",
            "customer_email": "swap@example.com",
            "items": [{"product_id": 1, "size": "", "quantity": 2}],
        },
        headers=headers,
    )
    order = created.json()
    assert public_stock(client)[1] == 22

    # Change the piece: 2 shirts become 1 pair of shoes.
    swapped = client.patch(
        f"/api/orders/{order['id']}",
        json={"email": "swap@example.com", "items": [{"product_id": 2, "quantity": 1}]},
        headers=headers,
    )
    assert swapped.status_code == 200
    assert [(i["product_id"], i["quantity"]) for i in swapped.json()["items"]] == [(2, 1)]
    assert public_stock(client)[1] == 24
    assert public_stock(client)[2] == 2

    # Deleting gives the stock back and removes the order.
    assert client.delete(f"/api/orders/{order['id']}", headers=headers).status_code == 204
    assert public_stock(client)[2] == 3
    assert (
        client.get(
            "/api/orders", params={"email": "swap@example.com"}, headers=headers
        ).json()
        == []
    )
    assert client.delete(f"/api/orders/{order['id']}", headers=headers).status_code == 404


def test_customer_cannot_delete_a_locked_or_foreign_order(
    client: TestClient, customer_inbox: SimpleNamespace
) -> None:
    headers = customer_inbox.sign_in("locked@example.com")["headers"]
    order = client.post(
        "/api/orders",
        json={
            "customer_name": "Locked",
            "customer_email": "locked@example.com",
            "items": [{"product_id": 1, "size": "", "quantity": 1}],
        },
        headers=headers,
    ).json()

    other = customer_inbox.sign_in("other@example.com")["headers"]
    assert client.delete(f"/api/orders/{order['id']}", headers=other).status_code == 403

    client.patch(
        f"/api/owner/orders/{order['id']}/status",
        json={"status": "preparing"},
        headers=owner_headers(),
    )
    assert client.delete(f"/api/orders/{order['id']}", headers=headers).status_code == 400


from fastapi.testclient import TestClient

from conftest import owner_headers


def public_stock(client: TestClient) -> dict[int, int]:
    return {p["id"]: p["stock"] for p in client.get("/api/products").json()}


def test_customer_orders_can_merge_lookup_and_edit(client: TestClient) -> None:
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
        "items": [{"product_id": 1, "size": "M", "color": "Cream", "quantity": 1}],
    }
    created = client.post("/api/orders", json=payload)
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
    assert (order["items"][0]["size"], order["items"][0]["color"]) == ("M", "Cream")
    assert public_stock(client)[1] == 23

    # A second piece with the same email is added to the open order.
    merged = client.post(
        "/api/orders",
        json={
            **payload,
            "payment": "card",
            "items": [{"product_id": 2, "size": "S", "color": "Sage", "quantity": 1}],
        },
    )
    assert merged.status_code == 201
    merged_order = merged.json()
    assert merged_order["id"] == order["id"]
    assert merged_order["code"] == order["code"]
    assert len(merged_order["items"]) == 2
    assert public_stock(client)[1] == 23
    assert public_stock(client)[2] == 2

    # Customers can find their orders by email, any letter case.
    found = client.get("/api/orders", params={"email": "MARIA@example.com"})
    assert found.status_code == 200
    assert [o["code"] for o in found.json()] == [order["code"]]
    assert client.get("/api/orders", params={"email": "other@example.com"}).json() == []

    # Owner sees payment and delivery details too.
    owner_orders = client.get("/api/owner/orders", headers=owner_headers()).json()
    assert owner_orders[0]["payment"] == "cash"
    assert owner_orders[0]["meet_place"] == "The studio"

    # The customer can edit quantities and the meeting day while the order is new.
    edited = client.patch(
        f"/api/orders/{order['id']}",
        json={
            "email": "maria@example.com",
            "items": [{"product_id": 1, "quantity": 2, "size": "M", "color": "Cream"}],
            "meet_at": "2026-12-22",
            "meet_place": "Santo Domingo",
        },
    )
    assert edited.status_code == 200
    edited_order = edited.json()
    assert [
        (i["product_id"], i["quantity"], i["size"], i["color"])
        for i in edited_order["items"]
    ] == [(1, 2, "M", "Cream")]
    assert edited_order["subtotal_cents"] == 5600
    assert edited_order["total_cents"] == 6300
    assert edited_order["meet_at"] == "2026-12-22"
    assert edited_order["meet_place"] == "Santo Domingo"
    assert edited_order["deliver_at"] == "2026-12-22"
    assert public_stock(client)[1] == 22
    assert public_stock(client)[2] == 3

    # Another email cannot edit this order.
    wrong = client.patch(
        f"/api/orders/{order['id']}",
        json={"email": "intruder@example.com", "items": [{"product_id": 1, "quantity": 1, "size": "M", "color": "Cream"}]},
    )
    assert wrong.status_code == 403

    # Once the owner starts preparing it, the customer can no longer change it.
    client.patch(
        f"/api/owner/orders/{order['id']}/status",
        json={"status": "preparing"},
        headers=owner_headers(),
    )
    locked = client.patch(
        f"/api/orders/{order['id']}",
        json={"email": "maria@example.com", "items": [{"product_id": 1, "quantity": 1, "size": "M", "color": "Cream"}]},
    )
    assert locked.status_code == 400


def test_customer_can_delete_own_new_order_only(client: TestClient) -> None:
    base = {
        "customer_name": "Maria",
        "customer_phone": "",
        "customer_email": "maria@example.com",
        "items": [{"product_id": 1, "size": "M", "color": "Cream", "quantity": 2}],
    }
    order = client.post("/api/orders", json=base).json()
    assert public_stock(client)[1] == 22

    # Another email cannot delete it.
    assert (
        client.delete(
            f"/api/orders/{order['id']}", params={"email": "other@example.com"}
        ).status_code
        == 403
    )
    assert len(client.get("/api/owner/orders", headers=owner_headers()).json()) == 1

    # The customer's own email (any letter case) can delete it, and stock comes back.
    deleted = client.delete(
        f"/api/orders/{order['id']}", params={"email": "MARIA@example.com"}
    )
    assert deleted.status_code == 204
    assert public_stock(client)[1] == 24
    assert client.get("/api/orders", params={"email": "maria@example.com"}).json() == []
    assert client.get("/api/owner/orders", headers=owner_headers()).json() == []
    assert (
        client.delete(f"/api/orders/{order['id']}", params={"email": "maria@example.com"}).status_code
        == 404
    )

    # Once the owner starts preparing it, the customer can no longer delete it.
    preparing = client.post("/api/orders", json=base).json()
    client.patch(
        f"/api/owner/orders/{preparing['id']}/status",
        json={"status": "preparing"},
        headers=owner_headers(),
    )
    refused = client.delete(
        f"/api/orders/{preparing['id']}", params={"email": "maria@example.com"}
    )
    assert refused.status_code == 400
    assert len(client.get("/api/owner/orders", headers=owner_headers()).json()) == 1
    assert public_stock(client)[1] == 22


def test_owner_can_delete_orders_with_stock_rules(client: TestClient) -> None:
    base = {
        "customer_name": "Ana",
        "customer_phone": "123",
        "customer_email": "ana@example.com",
        "items": [{"product_id": 1, "size": "M", "color": "Cream", "quantity": 2}],
    }

    # Preparing: pieces never left the shop, so stock comes back.
    preparing = client.post("/api/orders", json=base).json()
    assert public_stock(client)[1] == 22
    client.patch(
        f"/api/owner/orders/{preparing['id']}/status",
        json={"status": "preparing"},
        headers=owner_headers(),
    )
    assert client.delete(f"/api/owner/orders/{preparing['id']}").status_code == 401
    deleted = client.delete(
        f"/api/owner/orders/{preparing['id']}", headers=owner_headers()
    )
    assert deleted.status_code == 204
    assert public_stock(client)[1] == 24
    again = client.delete(f"/api/owner/orders/{preparing['id']}", headers=owner_headers())
    assert again.status_code == 404

    # Shipped: pieces left the shop, so stock is not returned.
    shipped = client.post("/api/orders", json=base).json()
    client.patch(
        f"/api/owner/orders/{shipped['id']}/status",
        json={"status": "shipped"},
        headers=owner_headers(),
    )
    assert (
        client.delete(f"/api/owner/orders/{shipped['id']}", headers=owner_headers()).status_code
        == 204
    )
    assert public_stock(client)[1] == 22

    # Cancelled: stock was already returned when cancelled, so deleting must not add it again.
    cancelled = client.post("/api/orders", json=base).json()
    client.patch(
        f"/api/owner/orders/{cancelled['id']}/status",
        json={"status": "cancelled"},
        headers=owner_headers(),
    )
    assert public_stock(client)[1] == 22
    assert (
        client.delete(f"/api/owner/orders/{cancelled['id']}", headers=owner_headers()).status_code
        == 204
    )
    assert public_stock(client)[1] == 22

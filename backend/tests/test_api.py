from fastapi.testclient import TestClient

from conftest import OWNER_KEY, owner_headers


def new_product(**overrides: object) -> dict:
    payload = {
        "name": "Test Hoodie",
        "category": "tshirt",
        "description": "A cozy hoodie for testing.",
        "price_cents": 4500,
        "stock": 5,
        "sizes": ["S", "M", "L"],
        "colors": ["Grey"],
        "image_url": "/products/tshirt-1.svg",
        "featured": False,
        "active": True,
    }
    payload.update(overrides)
    return payload


def test_health_and_public_catalog(client: TestClient) -> None:
    assert client.get("/api/health").json() == {"status": "ok"}

    settings = client.get("/api/settings").json()
    assert settings["store_name"] == "Original By Kalina"
    assert settings["currency_symbol"] == "$"

    products = client.get("/api/products").json()
    assert len(products) == 6
    assert all(set(p) >= {"id", "name", "category", "sizes", "colors", "stock"} for p in products)
    # featured products come first
    assert products[0]["featured"] is True

    shoes = client.get("/api/products", params={"category": "shoes"}).json()
    assert len(shoes) == 2
    assert {p["category"] for p in shoes} == {"shoes"}

    linen = client.get("/api/products", params={"q": "linen"}).json()
    assert len(linen) == 1
    assert linen[0]["name"] == "Linen Day Shirt"


def test_owner_login_and_protection(client: TestClient) -> None:
    assert client.get("/api/owner/products").status_code == 401
    assert client.get("/api/owner/products", headers=owner_headers("wrong")).status_code == 401
    assert client.get("/api/owner/orders").status_code == 401
    assert client.put("/api/owner/settings", json={}).status_code == 401

    bad = client.post("/api/owner/login", json={"password": "nope"})
    assert bad.status_code == 401
    good = client.post("/api/owner/login", json={"password": OWNER_KEY})
    assert good.status_code == 200
    assert good.json() == {"ok": True}

    products = client.get("/api/owner/products", headers=owner_headers())
    assert products.status_code == 200
    assert len(products.json()) == 6


def test_owner_edits_products_and_customers_see_it(client: TestClient) -> None:
    created = client.post("/api/owner/products", json=new_product(), headers=owner_headers())
    assert created.status_code == 201
    product = created.json()
    product_id = product["id"]
    assert product["sizes"] == ["S", "M", "L"]

    public = client.get("/api/products").json()
    assert any(p["id"] == product_id and p["name"] == "Test Hoodie" for p in public)

    updated = client.put(
        f"/api/owner/products/{product_id}",
        json=new_product(name="Test Hoodie v2", price_cents=5200, stock=1, active=False),
        headers=owner_headers(),
    )
    assert updated.status_code == 200
    assert updated.json()["name"] == "Test Hoodie v2"
    assert updated.json()["price_cents"] == 5200

    public_after = client.get("/api/products").json()
    assert all(p["id"] != product_id for p in public_after)

    owner_list = client.get("/api/owner/products", headers=owner_headers()).json()
    assert any(p["id"] == product_id and p["active"] is False for p in owner_list)

    deleted = client.delete(f"/api/owner/products/{product_id}", headers=owner_headers())
    assert deleted.status_code == 204
    again = client.delete(f"/api/owner/products/{product_id}", headers=owner_headers())
    assert again.status_code == 404


def test_owner_edits_storefront_settings(client: TestClient) -> None:
    payload = {
        "store_name": "Kalina Studio",
        "tagline": "New tagline for customers",
        "announcement": "Sale this weekend",
        "currency_symbol": "€",
        "shipping_cents": 500,
        "free_shipping_from_cents": 5000,
        "show_out_of_stock": False,
        "contact_phone": "+34 600 000 000",
        "instagram": "@kalina.studio",
    }
    saved = client.put("/api/owner/settings", json=payload, headers=owner_headers())
    assert saved.status_code == 200
    assert saved.json()["store_name"] == "Kalina Studio"

    public = client.get("/api/settings").json()
    for key, value in payload.items():
        assert public[key] == value

    invalid = client.put(
        "/api/owner/settings", json={**payload, "store_name": ""}, headers=owner_headers()
    )
    assert invalid.status_code == 422


def test_customer_order_appears_for_owner_and_changes_stock(
    client: TestClient, customer_inbox
) -> None:
    headers = customer_inbox.sign_in("ana@example.com")["headers"]
    before = {p["id"]: p for p in client.get("/api/products").json()}
    tee = before[1]  # Kalina Signature Tee, $28.00, stock 24
    assert tee["stock"] == 24

    order_payload = {
        "customer_name": "Ana Lopez",
        "customer_phone": "+34 600 111 222",
        "customer_email": "ana@example.com",
        "note": "Gift wrap please",
        "items": [{"product_id": 1, "size": "M", "quantity": 2}],
    }
    created = client.post("/api/orders", json=order_payload, headers=headers)
    assert created.status_code == 201
    order = created.json()
    assert order["code"].startswith("OBK-")
    assert order["status"] == "new"
    assert order["subtotal_cents"] == 5600
    assert order["shipping_cents"] == 700
    assert order["total_cents"] == 6300
    assert order["items"][0]["name"] == "Kalina Signature Tee"
    assert order["items"][0]["quantity"] == 2

    # stock went down for customers
    after = {p["id"]: p for p in client.get("/api/products").json()}
    assert after[1]["stock"] == 22

    # owner sees the order
    owner_orders = client.get("/api/owner/orders", headers=owner_headers()).json()
    assert len(owner_orders) == 1
    assert owner_orders[0]["code"] == order["code"]
    assert owner_orders[0]["customer_name"] == "Ana Lopez"

    # owner changes status
    preparing = client.patch(
        f"/api/owner/orders/{order['id']}/status",
        json={"status": "preparing"},
        headers=owner_headers(),
    )
    assert preparing.status_code == 200
    assert preparing.json()["status"] == "preparing"

    # cancelling gives stock back
    cancelled = client.patch(
        f"/api/owner/orders/{order['id']}/status",
        json={"status": "cancelled"},
        headers=owner_headers(),
    )
    assert cancelled.status_code == 200
    assert {p["id"]: p for p in client.get("/api/products").json()}[1]["stock"] == 24

    # reopening takes it again
    reopened = client.patch(
        f"/api/owner/orders/{order['id']}/status",
        json={"status": "new"},
        headers=owner_headers(),
    )
    assert reopened.status_code == 200
    assert {p["id"]: p for p in client.get("/api/products").json()}[1]["stock"] == 22

    stats = client.get("/api/owner/stats", headers=owner_headers()).json()
    assert stats["total_orders"] == 1
    assert stats["new_orders"] == 1
    assert stats["revenue_cents"] == 6300


def test_free_shipping_threshold(client: TestClient, customer_inbox) -> None:
    headers = customer_inbox.sign_in("sam@example.com")["headers"]
    payload = {
        "customer_name": "Sam",
        "customer_phone": "123",
        "customer_email": "sam@example.com",
        "items": [{"product_id": 5, "size": "38", "quantity": 1}],
    }
    order = client.post("/api/orders", json=payload, headers=headers).json()
    assert order["subtotal_cents"] == 9500
    assert order["shipping_cents"] == 0
    assert order["total_cents"] == 9500


def test_order_validation_does_not_touch_stock(client: TestClient, customer_inbox) -> None:
    headers = customer_inbox.sign_in("validator@example.com")["headers"]
    base = {"customer_name": "Ana", "customer_phone": "123", "customer_email": "validator@example.com"}

    assert client.post("/api/orders", json={**base, "items": []}, headers=headers).status_code == 422
    assert (
        client.post(
            "/api/orders",
            json={"customer_phone": "123", "items": [{"product_id": 1, "size": "M", "quantity": 1}]},
            headers=headers,
        ).status_code
        == 422
    )
    unknown = client.post(
        "/api/orders",
        json={**base, "items": [{"product_id": 999, "size": "M", "quantity": 1}]},
        headers=headers,
    )
    assert unknown.status_code == 400

    wrong_size = client.post(
        "/api/orders",
        json={**base, "items": [{"product_id": 1, "size": "XXL", "quantity": 1}]},
        headers=headers,
    )
    assert wrong_size.status_code == 400

    # City Leather Loafers has stock 2; asking for 3 must fail without changing stock
    too_many = client.post(
        "/api/orders",
        json={**base, "items": [{"product_id": 6, "size": "37", "quantity": 3}]},
        headers=headers,
    )
    assert too_many.status_code == 400
    assert {p["id"]: p for p in client.get("/api/products").json()}[6]["stock"] == 2

    # one valid and one invalid line must not take stock from the valid one
    mixed = client.post(
        "/api/orders",
        json={
            **base,
            "items": [
                {"product_id": 1, "size": "M", "quantity": 1},
                {"product_id": 6, "size": "37", "quantity": 2},
            ],
        },
        headers=headers,
    )
    assert mixed.status_code == 201
    stock = {p["id"]: p["stock"] for p in client.get("/api/products").json()}
    assert stock[1] == 23
    assert stock[6] == 0


def test_product_not_found_and_validation(client: TestClient) -> None:
    assert (
        client.put("/api/owner/products/999", json=new_product(), headers=owner_headers()).status_code
        == 404
    )
    bad = client.post(
        "/api/owner/products",
        json=new_product(name="", price_cents=-5),
        headers=owner_headers(),
    )
    assert bad.status_code == 422


def test_owner_delete_order_returns_stock_only_when_still_in_shop(
    client: TestClient, customer_inbox
) -> None:
    headers = customer_inbox.sign_in("delete-me@example.com")["headers"]

    def stock() -> int:
        return {p["id"]: p["stock"] for p in client.get("/api/products").json()}[1]

    def make_order() -> dict:
        return client.post(
            "/api/orders",
            json={
                "customer_name": "Delete me",
                "customer_email": "delete-me@example.com",
                "items": [{"product_id": 1, "size": "", "quantity": 2}],
            },
            headers=headers,
        ).json()

    # A new order gives the stock back when deleted.
    first = make_order()
    assert stock() == 22
    assert (
        client.delete(f"/api/owner/orders/{first['id']}", headers=owner_headers()).status_code
        == 204
    )
    assert stock() == 24

    # A delivered order keeps its stock out of the catalog.
    second = make_order()
    client.patch(
        f"/api/owner/orders/{second['id']}/status",
        json={"status": "delivered"},
        headers=owner_headers(),
    )
    client.delete(f"/api/owner/orders/{second['id']}", headers=owner_headers())
    assert stock() == 22

    # A cancelled order already got its stock back, so deleting changes nothing.
    third = make_order()
    client.patch(
        f"/api/owner/orders/{third['id']}/status",
        json={"status": "cancelled"},
        headers=owner_headers(),
    )
    assert stock() == 22
    client.delete(f"/api/owner/orders/{third['id']}", headers=owner_headers())
    assert stock() == 22

    assert client.get("/api/owner/orders", headers=owner_headers()).json() == []

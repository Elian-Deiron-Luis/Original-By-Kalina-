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
    assert len(products) == 12
    assert all(set(p) >= {"id", "name", "category", "sizes", "colors", "stock"} for p in products)
    # featured products come first
    assert products[0]["featured"] is True

    sneakers = client.get("/api/products", params={"category": "sneakers"}).json()
    assert len(sneakers) == 1
    assert sneakers[0]["category"] == "sneakers"

    shoes = client.get("/api/products", params={"category": "shoes"}).json()
    assert len(shoes) == 1
    assert shoes[0]["category"] == "shoes"

    for category in ("caps", "shorts", "flipflops", "handbags"):
        found = client.get("/api/products", params={"category": category}).json()
        assert len(found) == 1
        assert found[0]["category"] == category
    pants = client.get("/api/products", params={"category": "pants"}).json()
    assert len(pants) == 2
    assert {p["category"] for p in pants} == {"pants"}
    assert client.get("/api/products", params={"category": "hats"}).status_code == 400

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
    assert len(products.json()) == 12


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


def test_owner_can_add_products_in_new_categories(client: TestClient) -> None:
    for category in ("caps", "shorts", "flipflops", "handbags", "pants", "sneakers"):
        created = client.post(
            "/api/owner/products",
            json=new_product(name=f"Test {category}", category=category),
            headers=owner_headers(),
        )
        assert created.status_code == 201
        assert created.json()["category"] == category
        found = client.get("/api/products", params={"category": category}).json()
        assert any(p["name"] == f"Test {category}" for p in found)

    bad = client.post(
        "/api/owner/products",
        json=new_product(category="hats"),
        headers=owner_headers(),
    )
    assert bad.status_code == 422

    # A product photo chosen from the owner's computer is sent as a data URL.
    photo = "data:image/png;base64,iVBORw0KGgo="
    created = client.post(
        "/api/owner/products",
        json=new_product(name="Photo Tee", image_url=photo),
        headers=owner_headers(),
    )
    assert created.status_code == 201
    assert created.json()["image_url"] == photo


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


def test_customer_order_appears_for_owner_and_changes_stock(client: TestClient) -> None:
    before = {p["id"]: p for p in client.get("/api/products").json()}
    tee = before[1]  # Kalina Signature Tee, $28.00, stock 24
    assert tee["stock"] == 24

    order_payload = {
        "customer_name": "Ana Lopez",
        "customer_phone": "+34 600 111 222",
        "customer_email": "ana@example.com",
        "note": "Gift wrap please",
        "items": [{"product_id": 1, "size": "M", "color": "Cream", "quantity": 2}],
    }
    created = client.post("/api/orders", json=order_payload)
    assert created.status_code == 201
    order = created.json()
    assert order["code"].startswith("OBK-")
    assert order["status"] == "new"
    assert order["subtotal_cents"] == 5600
    assert order["shipping_cents"] == 700
    assert order["total_cents"] == 6300
    assert order["items"][0]["name"] == "Kalina Signature Tee"
    assert order["items"][0]["size"] == "M"
    assert order["items"][0]["color"] == "Cream"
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


def test_free_shipping_threshold(client: TestClient) -> None:
    payload = {
        "customer_name": "Sam",
        "customer_phone": "123",
        "items": [{"product_id": 5, "size": "38", "quantity": 1}],
    }
    order = client.post("/api/orders", json=payload).json()
    assert order["subtotal_cents"] == 9500
    assert order["shipping_cents"] == 0
    assert order["total_cents"] == 9500


def test_order_validation_does_not_touch_stock(client: TestClient) -> None:
    base = {"customer_name": "Ana", "customer_phone": "123"}

    assert client.post("/api/orders", json={**base, "items": []}).status_code == 422
    assert (
        client.post(
            "/api/orders",
            json={"customer_phone": "123", "items": [{"product_id": 1, "size": "M", "quantity": 1}]},
        ).status_code
        == 422
    )
    unknown = client.post(
        "/api/orders", json={**base, "items": [{"product_id": 999, "size": "M", "quantity": 1}]}
    )
    assert unknown.status_code == 400

    wrong_size = client.post(
        "/api/orders",
        json={
            **base,
            "items": [{"product_id": 1, "size": "XXL", "color": "Cream", "quantity": 1}],
        },
    )
    assert wrong_size.status_code == 400

    missing_color = client.post(
        "/api/orders", json={**base, "items": [{"product_id": 1, "size": "M", "quantity": 1}]}
    )
    assert missing_color.status_code == 400

    wrong_color = client.post(
        "/api/orders",
        json={
            **base,
            "items": [{"product_id": 1, "size": "M", "color": "Neon", "quantity": 1}],
        },
    )
    assert wrong_color.status_code == 400
    assert {p["id"]: p for p in client.get("/api/products").json()}[1]["stock"] == 24

    # City Leather Loafers has stock 2; asking for 3 must fail without changing stock
    too_many = client.post(
        "/api/orders", json={**base, "items": [{"product_id": 6, "size": "37", "quantity": 3}]}
    )
    assert too_many.status_code == 400
    assert {p["id"]: p for p in client.get("/api/products").json()}[6]["stock"] == 2

    # one valid and one invalid line must not take stock from the valid one
    mixed = client.post(
        "/api/orders",
        json={
            **base,
            "items": [
                {"product_id": 1, "size": "M", "color": "Cream", "quantity": 1},
                {"product_id": 6, "size": "37", "quantity": 2},
            ],
        },
    )
    assert mixed.status_code == 201
    stock = {p["id"]: p["stock"] for p in client.get("/api/products").json()}
    assert stock[1] == 23
    assert stock[6] == 0


def test_shirt_orders_require_owner_sizes_and_colors(client: TestClient) -> None:
    base = {"customer_name": "Ana", "customer_phone": "123"}

    # Owner must configure at least one size and one color for Shirts/T-Shirts.
    assert (
        client.post(
            "/api/owner/products",
            json=new_product(colors=[]),
            headers=owner_headers(),
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/api/owner/products",
            json=new_product(sizes=[]),
            headers=owner_headers(),
        ).status_code
        == 422
    )

    # Other categories do not need sizes or colors.
    cap = client.post(
        "/api/owner/products",
        json=new_product(name="Plain Cap", category="caps", sizes=[], colors=[]),
        headers=owner_headers(),
    )
    assert cap.status_code == 201

    # Owner sets the colors for a Shirt; customers only see and order those.
    shirt = client.post(
        "/api/owner/products",
        json=new_product(name="Studio Shirt", category="shirt", sizes=["S", "M"], colors=["Cream", "Black"]),
        headers=owner_headers(),
    )
    assert shirt.status_code == 201
    shirt_id = shirt.json()["id"]
    assert shirt.json()["colors"] == ["Cream", "Black"]

    updated = client.put(
        f"/api/owner/products/{shirt_id}",
        json=new_product(name="Studio Shirt", category="shirt", sizes=["S", "M"], colors=["Cream", "Sage"]),
        headers=owner_headers(),
    )
    assert updated.status_code == 200
    assert updated.json()["colors"] == ["Cream", "Sage"]
    public_shirt = next(
        p for p in client.get("/api/products").json() if p["id"] == shirt_id
    )
    assert public_shirt["colors"] == ["Cream", "Sage"]

    missing_size = client.post(
        "/api/orders",
        json={
            **base,
            "items": [{"product_id": shirt_id, "size": "", "color": "Sage", "quantity": 1}],
        },
    )
    assert missing_size.status_code == 400

    missing_color = client.post(
        "/api/orders",
        json={
            **base,
            "items": [{"product_id": shirt_id, "size": "M", "color": "", "quantity": 1}],
        },
    )
    assert missing_color.status_code == 400

    old_color = client.post(
        "/api/orders",
        json={
            **base,
            "items": [{"product_id": shirt_id, "size": "M", "color": "Black", "quantity": 1}],
        },
    )
    assert old_color.status_code == 400

    ordered = client.post(
        "/api/orders",
        json={
            **base,
            "items": [{"product_id": shirt_id, "size": "M", "color": "Sage", "quantity": 1}],
        },
    )
    assert ordered.status_code == 201
    item = ordered.json()["items"][0]
    assert (item["size"], item["color"]) == ("M", "Sage")
    stock = {p["id"]: p["stock"] for p in client.get("/api/products").json()}
    assert stock[shirt_id] == 4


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

def test_orders_keep_size_and_color_lines_apart(client: TestClient) -> None:
    created = client.post(
        "/api/orders",
        json={
            "customer_name": "Ana",
            "customer_phone": "123",
            "customer_email": "ana@example.com",
            "items": [
                {"product_id": 1, "size": "M", "color": "Cream", "quantity": 1},
                {"product_id": 1, "size": "M", "color": "Cream", "quantity": 2},
                {"product_id": 1, "size": "L", "color": "Black", "quantity": 1},
            ],
        },
    )
    assert created.status_code == 201
    order = created.json()
    lines = sorted(
        (i["size"], i["color"], i["quantity"]) for i in order["items"]
    )
    assert lines == [("L", "Black", 1), ("M", "Cream", 3)]
    assert {p["id"]: p["stock"] for p in client.get("/api/products").json()}[1] == 20

    # Editing keeps size and color, and can change them.
    edited = client.patch(
        f"/api/orders/{order['id']}",
        json={
            "email": "ana@example.com",
            "items": [
                {"product_id": 1, "size": "M", "color": "Cream", "quantity": 1},
                {"product_id": 1, "size": "XL", "color": "Terracotta", "quantity": 2},
            ],
        },
    )
    assert edited.status_code == 200
    edited_lines = sorted(
        (i["size"], i["color"], i["quantity"]) for i in edited.json()["items"]
    )
    assert edited_lines == [("M", "Cream", 1), ("XL", "Terracotta", 2)]
    assert {p["id"]: p["stock"] for p in client.get("/api/products").json()}[1] == 21

    # An unavailable color on edit fails and leaves stock alone.
    bad = client.patch(
        f"/api/orders/{order['id']}",
        json={
            "email": "ana@example.com",
            "items": [{"product_id": 1, "size": "M", "color": "Purple", "quantity": 1}],
        },
    )
    assert bad.status_code == 400
    assert {p["id"]: p["stock"] for p in client.get("/api/products").json()}[1] == 21

    # Missing size on edit also fails for a T-Shirt.
    bad_size = client.patch(
        f"/api/orders/{order['id']}",
        json={
            "email": "ana@example.com",
            "items": [{"product_id": 1, "size": "", "color": "Cream", "quantity": 1}],
        },
    )
    assert bad_size.status_code == 400
    assert {p["id"]: p["stock"] for p in client.get("/api/products").json()}[1] == 21

import base64
import binascii
import secrets
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from .database import get_db
from .models import Order, OrderItem, Product, StoreSettings, now_iso
from .schemas import (
    SHIRT_CATEGORIES,
    CustomerOrderUpdate,
    OrderCreateIn,
    OrderOut,
    ProductOut,
    SettingsOut,
)
from .serializers import order_out, product_out, settings_out, split_csv
from .seed import default_settings

router = APIRouter()

VALID_CATEGORIES = {
    "tshirt",
    "shirt",
    "shorts",
    "pants",
    "sneakers",
    "shoes",
    "flipflops",
    "handbags",
    "caps",
}
CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"


def get_settings_or_create(db: Session) -> StoreSettings:
    settings = db.get(StoreSettings, 1)
    if settings is None:
        settings = default_settings()
        db.add(settings)
        db.commit()
        db.refresh(settings)
    return settings


@router.get("/settings", response_model=SettingsOut)
def public_settings(db: Session = Depends(get_db)) -> SettingsOut:
    return settings_out(get_settings_or_create(db))


def media_response(data: str, missing: str) -> Response:
    if not data:
        raise HTTPException(status_code=404, detail=missing)

    header, _, payload = data.partition(",")
    media_type = "application/octet-stream"
    if header.startswith("data:") and ";" in header:
        media_type = header[5:].split(";")[0] or media_type

    try:
        content = base64.b64decode(payload)
    except (binascii.Error, ValueError) as exc:
        raise HTTPException(status_code=500, detail="The saved file is broken.") from exc

    return Response(
        content=content,
        media_type=media_type,
        headers={"Cache-Control": "public, max-age=31536000, immutable"},
    )


@router.get("/wallpaper")
def public_wallpaper(db: Session = Depends(get_db)) -> Response:
    settings = get_settings_or_create(db)
    return media_response(settings.wallpaper_data, "No wallpaper.")


@router.get("/logo")
def public_logo(db: Session = Depends(get_db)) -> Response:
    settings = get_settings_or_create(db)
    return media_response(settings.logo_data, "No logo.")


@router.get("/hero-image")
def public_hero_image(db: Session = Depends(get_db)) -> Response:
    settings = get_settings_or_create(db)
    return media_response(settings.hero_image, "No hero image.")


@router.get("/products", response_model=list[ProductOut])
def public_products(
    category: str | None = Query(default=None),
    q: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> list[ProductOut]:
    stmt = select(Product).where(Product.active.is_(True))
    if category:
        if category not in VALID_CATEGORIES:
            raise HTTPException(status_code=400, detail="Unknown category.")
        stmt = stmt.where(Product.category == category)
    if q and q.strip():
        pattern = f"%{q.strip()}%"
        stmt = stmt.where(or_(Product.name.ilike(pattern), Product.description.ilike(pattern)))
    stmt = stmt.order_by(Product.featured.desc(), Product.id.desc())
    return [product_out(p) for p in db.scalars(stmt).all()]


def calculate_shipping(subtotal: int, settings: StoreSettings) -> int:
    if subtotal <= 0:
        return 0
    threshold = settings.free_shipping_from_cents
    if threshold > 0 and subtotal >= threshold:
        return 0
    return settings.shipping_cents


def default_deliver_at(payment: str, meet_at: str, stamp: str) -> str:
    if payment == "cash" and meet_at:
        return meet_at
    try:
        base = datetime.fromisoformat(stamp)
    except ValueError:
        base = datetime.now(timezone.utc)
    return (base + timedelta(days=3)).date().isoformat()


def later_day(first: str, second: str) -> str:
    if not first:
        return second
    if not second:
        return first
    return first if first[:10] >= second[:10] else second


def normalize_email(value: str) -> str:
    return value.strip().lower()


def validate_order_variant(product: Product, size: str, color: str) -> None:
    sizes = split_csv(product.sizes)
    colors = split_csv(product.colors)
    if product.category in SHIRT_CATEGORIES:
        if not size:
            raise HTTPException(
                status_code=400, detail=f"Please choose a size for {product.name}."
            )
        if size not in sizes:
            raise HTTPException(
                status_code=400, detail=f"Size {size} is not available for {product.name}."
            )
        if not color:
            raise HTTPException(
                status_code=400, detail=f"Please choose a color for {product.name}."
            )
        if color not in colors:
            raise HTTPException(
                status_code=400, detail=f"Color {color} is not available for {product.name}."
            )
        return
    if size and sizes and size not in sizes:
        raise HTTPException(
            status_code=400, detail=f"Size {size} is not available for {product.name}."
        )
    if color and colors and color not in colors:
        raise HTTPException(
            status_code=400, detail=f"Color {color} is not available for {product.name}."
        )


@router.get("/orders", response_model=list[OrderOut])
def customer_orders(
    email: str = Query(min_length=3, max_length=160),
    db: Session = Depends(get_db),
) -> list[OrderOut]:
    clean = normalize_email(email)
    stmt = (
        select(Order)
        .where(func.lower(Order.customer_email) == clean)
        .order_by(Order.created_at.desc(), Order.id.desc())
    )
    return [order_out(order) for order in db.scalars(stmt).unique().all()]


@router.post("/orders", response_model=OrderOut, status_code=status.HTTP_201_CREATED)
def create_order(payload: OrderCreateIn, db: Session = Depends(get_db)) -> OrderOut:
    # Group repeated product + size + color lines together.
    grouped: dict[tuple[int, str, str], int] = {}
    for line in payload.items:
        key = (line.product_id, line.size.strip(), line.color.strip())
        grouped[key] = grouped.get(key, 0) + line.quantity

    settings = get_settings_or_create(db)
    stamp = now_iso()
    email = normalize_email(payload.customer_email)

    open_order: Order | None = None
    if payload.merge_open and email:
        open_order = db.scalars(
            select(Order)
            .where(func.lower(Order.customer_email) == email, Order.status == "new")
            .order_by(Order.id.desc())
        ).unique().first()

    if open_order is None:
        order = Order(
            code="",
            customer_name=payload.customer_name,
            customer_phone=payload.customer_phone,
            customer_email=email,
            note=payload.note,
            status="new",
            created_at=stamp,
            updated_at=stamp,
        )
    else:
        order = open_order

    products_by_id: dict[int, Product] = {}
    requested_by_product: dict[int, int] = {}
    for (product_id, size, color), quantity in grouped.items():
        product = products_by_id.get(product_id)
        if product is None:
            product = db.get(Product, product_id)
            if product is None or not product.active:
                raise HTTPException(status_code=400, detail="One of the products is no longer available.")
            products_by_id[product_id] = product
        validate_order_variant(product, size, color)
        requested_by_product[product_id] = requested_by_product.get(product_id, 0) + quantity

    for product_id, quantity in requested_by_product.items():
        product = products_by_id[product_id]
        if product.stock < quantity:
            raise HTTPException(
                status_code=400, detail=f"Only {product.stock} left of {product.name}."
            )

    if open_order is None:
        for (product_id, size, color), quantity in grouped.items():
            product = products_by_id[product_id]
            order.items.append(
                OrderItem(
                    product_id=product.id,
                    name=product.name,
                    category=product.category,
                    size=size,
                    color=color,
                    unit_price_cents=product.price_cents,
                    quantity=quantity,
                )
            )
    else:
        for (product_id, size, color), quantity in grouped.items():
            existing = next(
                (
                    item
                    for item in order.items
                    if item.product_id == product_id
                    and item.size == size
                    and item.color == color
                ),
                None,
            )
            if existing is not None:
                existing.quantity += quantity
            else:
                product = products_by_id[product_id]
                order.items.append(
                    OrderItem(
                        product_id=product.id,
                        name=product.name,
                        category=product.category,
                        size=size,
                        color=color,
                        unit_price_cents=product.price_cents,
                        quantity=quantity,
                    )
                )

    # All lines are valid: take the stock.
    for product_id, quantity in requested_by_product.items():
        product = products_by_id[product_id]
        product.stock -= quantity
        product.updated_at = stamp

    if open_order is None:
        order.customer_name = payload.customer_name
        order.payment = payload.payment
        order.meet_at = payload.meet_at if payload.payment == "cash" else ""
        order.meet_place = payload.meet_place if payload.payment == "cash" else ""
        order.deliver_at = payload.deliver_at or default_deliver_at(
            order.payment, order.meet_at, stamp
        )
    else:
        if payload.customer_name:
            order.customer_name = payload.customer_name
        if not order.payment and payload.payment:
            order.payment = payload.payment
        order.meet_at = order.meet_at or payload.meet_at
        order.meet_place = order.meet_place or payload.meet_place
        next_deliver = payload.deliver_at or default_deliver_at(
            order.payment, order.meet_at, stamp
        )
        order.deliver_at = later_day(order.deliver_at, next_deliver)
        order.updated_at = stamp

    subtotal = sum(item.unit_price_cents * item.quantity for item in order.items)
    shipping = calculate_shipping(subtotal, settings)
    order.subtotal_cents = subtotal
    order.shipping_cents = shipping
    order.total_cents = subtotal + shipping

    if open_order is None:
        for _ in range(20):
            candidate = "OBK-" + "".join(secrets.choice(CODE_CHARS) for _ in range(6))
            exists = db.scalar(select(Order.id).where(Order.code == candidate))
            if exists is None:
                order.code = candidate
                break
        else:  # pragma: no cover - extremely unlikely
            raise HTTPException(status_code=500, detail="Could not create an order code.")
        db.add(order)

    db.commit()
    db.refresh(order)
    return order_out(order)


@router.patch("/orders/{order_id}", response_model=OrderOut)
def update_customer_order(
    order_id: int, payload: CustomerOrderUpdate, db: Session = Depends(get_db)
) -> OrderOut:
    order = db.get(Order, order_id)
    if order is None:
        raise HTTPException(status_code=404, detail="Order not found.")
    if order.status != "new":
        raise HTTPException(status_code=400, detail="This order can no longer be changed.")
    if normalize_email(order.customer_email) != normalize_email(payload.email):
        raise HTTPException(status_code=403, detail="This order belongs to another email.")

    before: dict[int, int] = {}
    for item in order.items:
        if item.product_id is not None:
            before[item.product_id] = before.get(item.product_id, 0) + item.quantity

    after_lines: dict[tuple[int, str, str], int] = {}
    for line in payload.items:
        key = (line.product_id, line.size.strip(), line.color.strip())
        after_lines[key] = after_lines.get(key, 0) + line.quantity
    after: dict[int, int] = {}
    for (product_id, _size, _color), quantity in after_lines.items():
        after[product_id] = after.get(product_id, 0) + quantity

    products: dict[int, Product] = {}
    for product_id, quantity in after.items():
        product = db.get(Product, product_id)
        if product is None:
            raise HTTPException(status_code=400, detail="One of the products is no longer available.")
        available = product.stock + before.get(product_id, 0)
        if quantity > available:
            raise HTTPException(
                status_code=400, detail=f"Only {available} left of {product.name}."
            )
        products[product_id] = product

    for product_id, size, color in after_lines:
        validate_order_variant(products[product_id], size, color)

    # Update the stock for every product whose quantity changed.
    for product_id in set(before) | set(after):
        delta = before.get(product_id, 0) - after.get(product_id, 0)
        if delta:
            product = products.get(product_id) or db.get(Product, product_id)
            if product is not None:
                product.stock += delta
                product.updated_at = now_iso()

    existing_by_key: dict[tuple[int, str, str], OrderItem] = {}
    for item in list(order.items):
        if item.product_id is not None:
            key = (item.product_id, item.size, item.color)
            if key in after_lines and key not in existing_by_key:
                existing_by_key[key] = item
                continue
        order.items.remove(item)

    for (product_id, size, color), quantity in after_lines.items():
        product = products[product_id]
        existing = existing_by_key.get((product_id, size, color))
        if existing is not None:
            existing.name = product.name
            existing.category = product.category
            existing.size = size
            existing.color = color
            existing.unit_price_cents = product.price_cents
            existing.quantity = quantity
        else:
            order.items.append(
                OrderItem(
                    product_id=product.id,
                    name=product.name,
                    category=product.category,
                    size=size,
                    color=color,
                    unit_price_cents=product.price_cents,
                    quantity=quantity,
                )
            )

    settings = get_settings_or_create(db)
    subtotal = sum(item.unit_price_cents * item.quantity for item in order.items)
    shipping = calculate_shipping(subtotal, settings)
    order.subtotal_cents = subtotal
    order.shipping_cents = shipping
    order.total_cents = subtotal + shipping
    if payload.meet_at is not None:
        order.meet_at = payload.meet_at
    if payload.meet_place is not None:
        order.meet_place = payload.meet_place
    if order.payment == "cash" and order.meet_at:
        order.deliver_at = order.meet_at
    order.updated_at = now_iso()
    db.commit()
    db.refresh(order)
    return order_out(order)


@router.delete("/orders/{order_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_customer_order(
    order_id: int,
    email: str = Query(min_length=3, max_length=160),
    db: Session = Depends(get_db),
) -> Response:
    order = db.get(Order, order_id)
    if order is None:
        raise HTTPException(status_code=404, detail="Order not found.")
    if normalize_email(order.customer_email) != normalize_email(email):
        raise HTTPException(status_code=403, detail="This order belongs to another email.")
    if order.status != "new":
        raise HTTPException(status_code=400, detail="This order can no longer be changed.")

    # The pieces go back to the catalog.
    for item in order.items:
        if item.product_id is not None:
            product = db.get(Product, item.product_id)
            if product is not None:
                product.stock += item.quantity
                product.updated_at = now_iso()

    db.delete(order)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)

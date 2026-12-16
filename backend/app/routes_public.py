import base64
import binascii
import secrets

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from .database import get_db
from .models import Order, OrderItem, Product, StoreSettings, now_iso
from .schemas import OrderCreateIn, OrderOut, ProductOut, SettingsOut
from .serializers import order_out, product_out, settings_out
from .seed import default_settings

router = APIRouter()

VALID_CATEGORIES = {"tshirt", "shirt", "shoes"}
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


@router.post("/orders", response_model=OrderOut, status_code=status.HTTP_201_CREATED)
def create_order(payload: OrderCreateIn, db: Session = Depends(get_db)) -> OrderOut:
    # Group repeated product + size lines together.
    grouped: dict[tuple[int, str], int] = {}
    for line in payload.items:
        key = (line.product_id, line.size.strip())
        grouped[key] = grouped.get(key, 0) + line.quantity

    settings = get_settings_or_create(db)
    stamp = now_iso()
    order = Order(
        code="",
        customer_name=payload.customer_name,
        customer_phone=payload.customer_phone,
        customer_email=payload.customer_email,
        note=payload.note,
        status="new",
        created_at=stamp,
        updated_at=stamp,
    )

    subtotal = 0
    products_by_id: dict[int, Product] = {}
    for (product_id, size), quantity in grouped.items():
        product = db.get(Product, product_id)
        if product is None or not product.active:
            raise HTTPException(status_code=400, detail="One of the products is no longer available.")
        sizes = [s.strip() for s in product.sizes.split(",") if s.strip()]
        if sizes and size not in sizes:
            raise HTTPException(
                status_code=400, detail=f"Size {size} is not available for {product.name}."
            )
        if product.stock < quantity:
            raise HTTPException(
                status_code=400, detail=f"Only {product.stock} left of {product.name}."
            )
        products_by_id[product_id] = product
        subtotal += product.price_cents * quantity
        order.items.append(
            OrderItem(
                product_id=product.id,
                name=product.name,
                category=product.category,
                size=size,
                unit_price_cents=product.price_cents,
                quantity=quantity,
            )
        )

    shipping = 0
    if subtotal > 0:
        threshold = settings.free_shipping_from_cents
        if not (threshold > 0 and subtotal >= threshold):
            shipping = settings.shipping_cents

    # All lines are valid: take the stock.
    for (product_id, _size), quantity in grouped.items():
        products_by_id[product_id].stock -= quantity
        products_by_id[product_id].updated_at = stamp

    order.subtotal_cents = subtotal
    order.shipping_cents = shipping
    order.total_cents = subtotal + shipping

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

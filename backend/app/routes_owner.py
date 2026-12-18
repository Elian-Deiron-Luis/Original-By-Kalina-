import secrets

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .auth import require_owner
from .config import OWNER_PASSWORD
from .database import get_db
from .models import Order, OrderItem, Product, StoreSettings, now_iso
from .routes_public import get_settings_or_create
from .schemas import (
    LoginIn,
    LoginOut,
    OrderOut,
    OrderStatusIn,
    ProductIn,
    ProductOut,
    SettingsIn,
    SettingsOut,
    StatsOut,
)
from .serializers import join_csv, order_out, product_out, settings_out

router = APIRouter()

protected = APIRouter(dependencies=[Depends(require_owner)])


@router.post("/login", response_model=LoginOut)
def owner_login(payload: LoginIn) -> LoginOut:
    if not secrets.compare_digest(payload.password, OWNER_PASSWORD):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Wrong passcode.")
    return LoginOut(ok=True)


def _apply_product(product: Product, payload: ProductIn) -> None:
    product.name = payload.name
    product.category = payload.category
    product.description = payload.description
    product.price_cents = payload.price_cents
    product.stock = payload.stock
    product.sizes = join_csv(payload.sizes)
    product.colors = join_csv(payload.colors)
    product.image_url = payload.image_url
    product.featured = payload.featured
    product.active = payload.active


@protected.get("/products", response_model=list[ProductOut])
def owner_products(db: Session = Depends(get_db)) -> list[ProductOut]:
    stmt = select(Product).order_by(Product.featured.desc(), Product.id.desc())
    return [product_out(p) for p in db.scalars(stmt).all()]


@protected.post("/products", response_model=ProductOut, status_code=status.HTTP_201_CREATED)
def owner_create_product(payload: ProductIn, db: Session = Depends(get_db)) -> ProductOut:
    stamp = now_iso()
    product = Product(created_at=stamp, updated_at=stamp)
    _apply_product(product, payload)
    db.add(product)
    db.commit()
    db.refresh(product)
    return product_out(product)


@protected.put("/products/{product_id}", response_model=ProductOut)
def owner_update_product(
    product_id: int, payload: ProductIn, db: Session = Depends(get_db)
) -> ProductOut:
    product = db.get(Product, product_id)
    if product is None:
        raise HTTPException(status_code=404, detail="Product not found.")
    _apply_product(product, payload)
    product.updated_at = now_iso()
    db.commit()
    db.refresh(product)
    return product_out(product)


@protected.delete("/products/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def owner_delete_product(product_id: int, db: Session = Depends(get_db)) -> Response:
    product = db.get(Product, product_id)
    if product is None:
        raise HTTPException(status_code=404, detail="Product not found.")
    # Keep old orders readable after a product is removed.
    for item in db.scalars(select(OrderItem).where(OrderItem.product_id == product_id)).all():
        item.product_id = None
    db.delete(product)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@protected.get("/settings", response_model=SettingsOut)
def owner_settings(db: Session = Depends(get_db)) -> SettingsOut:
    return settings_out(get_settings_or_create(db))


@protected.put("/settings", response_model=SettingsOut)
def owner_update_settings(payload: SettingsIn, db: Session = Depends(get_db)) -> SettingsOut:
    settings = get_settings_or_create(db)
    settings.store_name = payload.store_name
    settings.tagline = payload.tagline
    settings.announcement = payload.announcement
    settings.currency_symbol = payload.currency_symbol
    settings.shipping_cents = payload.shipping_cents
    settings.free_shipping_from_cents = payload.free_shipping_from_cents
    settings.show_out_of_stock = payload.show_out_of_stock
    settings.contact_phone = payload.contact_phone
    settings.instagram = payload.instagram

    if payload.wallpaper_type is not None:
        settings.wallpaper_type = payload.wallpaper_type
    if payload.wallpaper_data is not None:
        settings.wallpaper_data = payload.wallpaper_data
    if payload.wallpaper_type == "":
        settings.wallpaper_data = ""
        settings.wallpaper_version = ""
    elif payload.wallpaper_data is not None:
        settings.wallpaper_version = now_iso()
    if settings.wallpaper_type and not settings.wallpaper_data:
        raise HTTPException(status_code=400, detail="Upload a wallpaper file first.")

    if payload.logo_data is not None:
        settings.logo_data = payload.logo_data
        settings.logo_version = now_iso() if payload.logo_data else ""

    if payload.content_json is not None:
        settings.content_json = payload.content_json

    if payload.hero_image is not None:
        settings.hero_image = payload.hero_image
        settings.hero_image_version = now_iso() if payload.hero_image else ""

    settings.updated_at = now_iso()
    db.commit()
    db.refresh(settings)
    return settings_out(settings)


@protected.get("/orders", response_model=list[OrderOut])
def owner_orders(
    order_status: str | None = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
) -> list[OrderOut]:
    stmt = select(Order).order_by(Order.created_at.desc(), Order.id.desc())
    if order_status:
        stmt = stmt.where(Order.status == order_status)
    return [order_out(o) for o in db.scalars(stmt).unique().all()]


@protected.patch("/orders/{order_id}/status", response_model=OrderOut)
def owner_update_order_status(
    order_id: int, payload: OrderStatusIn, db: Session = Depends(get_db)
) -> OrderOut:
    order = db.get(Order, order_id)
    if order is None:
        raise HTTPException(status_code=404, detail="Order not found.")
    new_status = payload.status
    if order.status == new_status:
        return order_out(order)

    if new_status == "cancelled" and order.status != "cancelled":
        # Give the stock back.
        for item in order.items:
            if item.product_id is not None:
                product = db.get(Product, item.product_id)
                if product is not None:
                    product.stock += item.quantity
                    product.updated_at = now_iso()
    elif order.status == "cancelled" and new_status != "cancelled":
        # Re-opening a cancelled order needs stock again.
        for item in order.items:
            if item.product_id is not None:
                product = db.get(Product, item.product_id)
                if product is None or product.stock < item.quantity:
                    raise HTTPException(
                        status_code=400,
                        detail=f"Not enough stock to reopen this order ({item.name}).",
                    )
        for item in order.items:
            if item.product_id is not None:
                product = db.get(Product, item.product_id)
                if product is not None:
                    product.stock -= item.quantity
                    product.updated_at = now_iso()

    order.status = new_status
    order.updated_at = now_iso()
    db.commit()
    db.refresh(order)
    return order_out(order)


@protected.delete("/orders/{order_id}", status_code=status.HTTP_204_NO_CONTENT)
def owner_delete_order(order_id: int, db: Session = Depends(get_db)) -> Response:
    order = db.get(Order, order_id)
    if order is None:
        raise HTTPException(status_code=404, detail="Order not found.")
    # Give the stock back only when the pieces never left the shop.
    if order.status in {"new", "preparing"}:
        for item in order.items:
            if item.product_id is not None:
                product = db.get(Product, item.product_id)
                if product is not None:
                    product.stock += item.quantity
                    product.updated_at = now_iso()
    db.delete(order)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@protected.get("/stats", response_model=StatsOut)
def owner_stats(db: Session = Depends(get_db)) -> StatsOut:
    products = db.scalars(select(Product)).all()
    orders = db.scalars(select(Order)).all()
    revenue = sum(o.total_cents for o in orders if o.status != "cancelled")
    return StatsOut(
        total_products=len(products),
        active_products=sum(1 for p in products if p.active),
        low_stock=sum(1 for p in products if p.active and p.stock <= 3),
        total_orders=len(orders),
        new_orders=sum(1 for o in orders if o.status == "new"),
        revenue_cents=revenue,
    )


router.include_router(protected)

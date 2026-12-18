from .models import Order, OrderItem, Product, StoreSettings
from .schemas import OrderItemOut, OrderOut, ProductOut, SettingsOut


def split_csv(value: str) -> list[str]:
    return [part.strip() for part in (value or "").split(",") if part.strip()]


def join_csv(values: list[str]) -> str:
    cleaned: list[str] = []
    for value in values:
        item = value.strip()
        if item:
            cleaned.append(item)
    return ",".join(cleaned)


def product_out(product: Product) -> ProductOut:
    return ProductOut(
        id=product.id,
        name=product.name,
        category=product.category,  # type: ignore[arg-type]
        description=product.description,
        price_cents=product.price_cents,
        stock=product.stock,
        sizes=split_csv(product.sizes),
        colors=split_csv(product.colors),
        image_url=product.image_url,
        featured=product.featured,
        active=product.active,
        created_at=product.created_at,
        updated_at=product.updated_at,
    )


def settings_out(settings: StoreSettings) -> SettingsOut:
    wallpaper_url = ""
    if settings.wallpaper_type and settings.wallpaper_data:
        wallpaper_url = f"/api/wallpaper?v={settings.wallpaper_version}"
    logo_url = f"/api/logo?v={settings.logo_version}" if settings.logo_data else ""
    hero_image_url = (
        f"/api/hero-image?v={settings.hero_image_version}" if settings.hero_image else ""
    )
    return SettingsOut(
        store_name=settings.store_name,
        tagline=settings.tagline,
        announcement=settings.announcement,
        currency_symbol=settings.currency_symbol,
        shipping_cents=settings.shipping_cents,
        free_shipping_from_cents=settings.free_shipping_from_cents,
        show_out_of_stock=settings.show_out_of_stock,
        contact_phone=settings.contact_phone,
        instagram=settings.instagram,
        wallpaper_type=settings.wallpaper_type,
        wallpaper_version=settings.wallpaper_version,
        wallpaper_url=wallpaper_url,
        logo_url=logo_url,
        content_json=settings.content_json,
        hero_image_url=hero_image_url,
        updated_at=settings.updated_at,
    )


def order_item_out(item: OrderItem) -> OrderItemOut:
    return OrderItemOut(
        id=item.id,
        product_id=item.product_id,
        name=item.name,
        category=item.category,
        size=item.size,
        color=item.color,
        unit_price_cents=item.unit_price_cents,
        quantity=item.quantity,
    )


def order_out(order: Order) -> OrderOut:
    return OrderOut(
        id=order.id,
        code=order.code,
        customer_name=order.customer_name,
        customer_phone=order.customer_phone,
        customer_email=order.customer_email,
        note=order.note,
        payment=order.payment,
        meet_at=order.meet_at,
        meet_place=order.meet_place,
        deliver_at=order.deliver_at,
        status=order.status,  # type: ignore[arg-type]
        subtotal_cents=order.subtotal_cents,
        shipping_cents=order.shipping_cents,
        total_cents=order.total_cents,
        created_at=order.created_at,
        updated_at=order.updated_at,
        items=[order_item_out(item) for item in order.items],
    )

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .models import Product, StoreSettings, now_iso

SEED_PRODUCTS = [
    {
        "name": "Kalina Signature Tee",
        "category": "tshirt",
        "description": "Soft cotton tee with a relaxed fit and our small embroidered logo on the chest.",
        "price_cents": 2800,
        "stock": 24,
        "sizes": "S,M,L,XL",
        "colors": "Cream,Black,Terracotta",
        "image_url": "/products/tshirt-1.svg",
        "featured": True,
        "active": True,
    },
    {
        "name": "Weekend Crop Tee",
        "category": "tshirt",
        "description": "Short boxy tee in heavyweight jersey. Easy to pair with high-waist pants or jeans.",
        "price_cents": 3200,
        "stock": 3,
        "sizes": "XS,S,M,L",
        "colors": "White,Sage",
        "image_url": "/products/tshirt-2.svg",
        "featured": False,
        "active": True,
    },
    {
        "name": "Linen Day Shirt",
        "category": "shirt",
        "description": "Breathable linen blend shirt with natural shell buttons and a relaxed collar.",
        "price_cents": 6400,
        "stock": 12,
        "sizes": "S,M,L",
        "colors": "Sand,Sky",
        "image_url": "/products/shirt-1.svg",
        "featured": True,
        "active": True,
    },
    {
        "name": "Oversized Poplin Shirt",
        "category": "shirt",
        "description": "Crisp poplin shirt cut oversized for an effortless layered look.",
        "price_cents": 5800,
        "stock": 0,
        "sizes": "M,L,XL",
        "colors": "White,Stripe",
        "image_url": "/products/shirt-2.svg",
        "featured": False,
        "active": True,
    },
    {
        "name": "Cloud Runner Sneakers",
        "category": "sneakers",
        "description": "Lightweight everyday sneakers with a cushioned sole and breathable mesh.",
        "price_cents": 9500,
        "stock": 7,
        "sizes": "36,37,38,39,40",
        "colors": "White,Beige",
        "image_url": "/products/sneakers-1.svg",
        "featured": True,
        "active": True,
    },
    {
        "name": "City Leather Loafers",
        "category": "shoes",
        "description": "Classic loafers in soft vegan leather. Comfy enough for all-day wear.",
        "price_cents": 10800,
        "stock": 2,
        "sizes": "36,37,38,39",
        "colors": "Black,Brown",
        "image_url": "/products/shoes-2.svg",
        "featured": False,
        "active": True,
    },
    {
        "name": "Everyday Cotton Cap",
        "category": "caps",
        "description": "Structured cotton cap with an adjustable strap and a small embroidered logo.",
        "price_cents": 1400,
        "stock": 18,
        "sizes": "",
        "colors": "Cream,Black,Terracotta",
        "image_url": "/products/caps-1.svg",
        "featured": False,
        "active": True,
    },
    {
        "name": "Weekend Denim Shorts",
        "category": "shorts",
        "description": "High-waist denim shorts with a relaxed fit and a rolled hem.",
        "price_cents": 3600,
        "stock": 14,
        "sizes": "S,M,L,XL",
        "colors": "Mid Blue,Light Blue",
        "image_url": "/products/shorts-1.svg",
        "featured": False,
        "active": True,
    },
    {
        "name": "Beach Flip-Flops",
        "category": "flipflops",
        "description": "Lightweight rubber flip-flops with a soft footbed for everyday wear.",
        "price_cents": 1600,
        "stock": 20,
        "sizes": "36,37,38,39,40",
        "colors": "Sand,Black",
        "image_url": "/products/flipflops-1.svg",
        "featured": False,
        "active": True,
    },
    {
        "name": "Everyday Shoulder Handbag",
        "category": "handbags",
        "description": "Soft structured handbag with a top handle, shoulder strap and inner pocket.",
        "price_cents": 6900,
        "stock": 8,
        "sizes": "",
        "colors": "Cream,Black,Terracotta",
        "image_url": "/products/handbags-1.svg",
        "featured": False,
        "active": True,
    },
    {
        "name": "High-Waist Wide Pants",
        "category": "pants",
        "description": "Flowy wide-leg pants with a hidden side zip and deep pockets.",
        "price_cents": 7200,
        "stock": 9,
        "sizes": "S,M,L,XL",
        "colors": "Chocolate,Black",
        "image_url": "/products/pants-1.svg",
        "featured": False,
        "active": True,
    },
    {
        "name": "Everyday Straight Jeans",
        "category": "pants",
        "description": "Mid-rise straight jeans in comfortable stretch denim that keeps its shape.",
        "price_cents": 6800,
        "stock": 15,
        "sizes": "28,30,32,34",
        "colors": "Mid Blue,Dark Blue",
        "image_url": "/products/pants-2.svg",
        "featured": False,
        "active": True,
    },
]


def default_settings() -> StoreSettings:
    return StoreSettings(
        id=1,
        store_name="Original By Kalina",
        tagline="Clothes with personality, made to be worn every day.",
        announcement="Free shipping on orders over $80 · New collection is live",
        currency_symbol="$",
        shipping_cents=700,
        free_shipping_from_cents=8000,
        show_out_of_stock=True,
        contact_phone="+1 555 0100",
        instagram="@originalbykalina",
        updated_at=now_iso(),
    )


def seed_if_empty(db: Session) -> None:
    if db.get(StoreSettings, 1) is None:
        db.add(default_settings())
    count = db.scalar(select(func.count()).select_from(Product)) or 0
    if count == 0:
        stamp = now_iso()
        for row in SEED_PRODUCTS:
            db.add(Product(**row, created_at=stamp, updated_at=stamp))
    db.commit()

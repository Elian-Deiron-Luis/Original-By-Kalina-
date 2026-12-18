from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

Category = Literal[
    "tshirt", "shirt", "shorts", "pants", "sneakers", "shoes", "flipflops", "handbags", "caps"
]
OrderStatus = Literal["new", "preparing", "shipped", "delivered", "cancelled"]
SHIRT_CATEGORIES = {"tshirt", "shirt"}


class ProductIn(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    name: str = Field(min_length=1, max_length=160)
    category: Category
    description: str = Field(default="", max_length=4000)
    price_cents: int = Field(ge=0, le=100_000_000)
    stock: int = Field(ge=0, le=1_000_000)
    sizes: list[str] = Field(default_factory=list)
    colors: list[str] = Field(default_factory=list)
    image_url: str = Field(default="", max_length=4_000_000)
    featured: bool = False
    active: bool = True

    @field_validator("sizes", "colors")
    @classmethod
    def clean_options(cls, values: list[str]) -> list[str]:
        cleaned: list[str] = []
        for value in values:
            item = value.strip()
            if item and item not in cleaned:
                cleaned.append(item)
        return cleaned

    @model_validator(mode="after")
    def require_shirt_options(self) -> "ProductIn":
        if self.category in SHIRT_CATEGORIES:
            if not self.sizes:
                raise ValueError("Add at least one size for T-Shirts and Shirts.")
            if not self.colors:
                raise ValueError("Add at least one available color for T-Shirts and Shirts.")
        return self


class ProductOut(BaseModel):
    id: int
    name: str
    category: Category
    description: str
    price_cents: int
    stock: int
    sizes: list[str]
    colors: list[str]
    image_url: str
    featured: bool
    active: bool
    created_at: str
    updated_at: str


class SettingsBase(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    store_name: str = Field(min_length=1, max_length=120)
    tagline: str = Field(default="", max_length=240)
    announcement: str = Field(default="", max_length=240)
    currency_symbol: str = Field(min_length=1, max_length=3)
    shipping_cents: int = Field(ge=0, le=10_000_000)
    free_shipping_from_cents: int = Field(ge=0, le=100_000_000)
    show_out_of_stock: bool = True
    contact_phone: str = Field(default="", max_length=60)
    instagram: str = Field(default="", max_length=120)


class SettingsIn(SettingsBase):
    # None keeps the current wallpaper or logo. "" removes it.
    wallpaper_type: Literal["", "image", "video"] | None = None
    wallpaper_data: str | None = Field(default=None, max_length=12_000_000)
    logo_data: str | None = Field(default=None, max_length=4_000_000)
    content_json: str | None = Field(default=None, max_length=20_000)
    hero_image: str | None = Field(default=None, max_length=4_000_000)


class SettingsOut(SettingsBase):
    wallpaper_type: str = ""
    wallpaper_version: str = ""
    wallpaper_url: str = ""
    logo_url: str = ""
    content_json: str = ""
    hero_image_url: str = ""
    updated_at: str


class OrderItemIn(BaseModel):
    product_id: int
    size: str = Field(default="", max_length=20)
    color: str = Field(default="", max_length=60)
    quantity: int = Field(ge=1, le=100)


class OrderCreateIn(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    customer_name: str = Field(min_length=1, max_length=120)
    customer_phone: str = Field(default="", max_length=40)
    customer_email: str = Field(default="", max_length=160)
    note: str = Field(default="", max_length=1000)
    payment: Literal["", "card", "cash"] = ""
    meet_at: str = Field(default="", max_length=20)
    meet_place: str = Field(default="", max_length=120)
    deliver_at: str = Field(default="", max_length=20)
    merge_open: bool = False
    items: list[OrderItemIn] = Field(min_length=1)


class CustomerOrderItemIn(BaseModel):
    product_id: int
    quantity: int = Field(ge=1, le=100)
    size: str = Field(default="", max_length=20)
    color: str = Field(default="", max_length=60)


class CustomerOrderUpdate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    email: str = Field(min_length=3, max_length=160)
    items: list[CustomerOrderItemIn] = Field(min_length=1)
    meet_at: str | None = Field(default=None, max_length=20)
    meet_place: str | None = Field(default=None, max_length=120)


class OrderItemOut(BaseModel):
    id: int
    product_id: int | None
    name: str
    category: str
    size: str
    color: str
    unit_price_cents: int
    quantity: int


class OrderOut(BaseModel):
    id: int
    code: str
    customer_name: str
    customer_phone: str
    customer_email: str
    note: str
    payment: str = ""
    meet_at: str = ""
    meet_place: str = ""
    deliver_at: str = ""
    status: OrderStatus
    subtotal_cents: int
    shipping_cents: int
    total_cents: int
    created_at: str
    updated_at: str
    items: list[OrderItemOut]


class OrderStatusIn(BaseModel):
    status: OrderStatus


class LoginIn(BaseModel):
    password: str


class LoginOut(BaseModel):
    ok: bool


class StatsOut(BaseModel):
    total_products: int
    active_products: int
    low_stock: int
    total_orders: int
    new_orders: int
    revenue_cents: int

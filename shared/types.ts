export type Category =
  | "tshirt"
  | "shirt"
  | "shorts"
  | "pants"
  | "sneakers"
  | "shoes"
  | "flipflops"
  | "handbags"
  | "caps";

export const CATEGORIES: { id: Category; label: string }[] = [
  { id: "shirt", label: "Shirts" },
  { id: "tshirt", label: "T-Shirts" },
  { id: "shorts", label: "Shorts" },
  { id: "pants", label: "Pants" },
  { id: "sneakers", label: "Sneakers" },
  { id: "shoes", label: "Shoes" },
  { id: "flipflops", label: "Flip-Flops" },
  { id: "handbags", label: "Handbags" },
  { id: "caps", label: "Men's Caps" },
];

export function categoryLabel(category: string): string {
  return CATEGORIES.find((c) => c.id === category)?.label ?? category;
}

export interface Product {
  id: number;
  name: string;
  category: Category;
  description: string;
  price_cents: number;
  stock: number;
  sizes: string[];
  colors: string[];
  image_url: string;
  featured: boolean;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProductInput {
  name: string;
  category: Category;
  description: string;
  price_cents: number;
  stock: number;
  sizes: string[];
  colors: string[];
  image_url: string;
  featured: boolean;
  active: boolean;
}

export interface StoreSettings {
  store_name: string;
  tagline: string;
  announcement: string;
  currency_symbol: string;
  shipping_cents: number;
  free_shipping_from_cents: number;
  show_out_of_stock: boolean;
  contact_phone: string;
  instagram: string;
  /** Wallpaper shown behind the customer app: "" | "image" | "video". */
  wallpaper_type?: "" | "image" | "video";
  wallpaper_version?: string;
  /** Ready-to-use URL (API path, data URL in demo mode, or full URL). */
  wallpaper_url?: string;
  /** Only used when the owner saves a new wallpaper. */
  wallpaper_data?: string;
  /** Shop logo shown in the customer header. */
  logo_url?: string;
  /** Only used when the owner saves a new logo. */
  logo_data?: string;
  /** JSON with every editable customer word (see shared/content.ts). */
  content_json?: string;
  /** Big photo on the customer hero, instead of the first product photo. */
  hero_image_url?: string;
  hero_image?: string;
  updated_at: string;
}

export type SettingsInput = Omit<StoreSettings, "updated_at">;

export type OrderStatus = "new" | "preparing" | "shipped" | "delivered" | "cancelled";

export const ORDER_STATUSES: { id: OrderStatus; label: string }[] = [
  { id: "new", label: "New" },
  { id: "preparing", label: "Preparing" },
  { id: "shipped", label: "Shipped" },
  { id: "delivered", label: "Delivered" },
  { id: "cancelled", label: "Cancelled" },
];

export function statusLabel(status: string): string {
  return ORDER_STATUSES.find((s) => s.id === status)?.label ?? status;
}

export interface OrderItem {
  id: number;
  product_id: number | null;
  name: string;
  category: string;
  size: string;
  color: string;
  unit_price_cents: number;
  quantity: number;
}

export interface Order {
  id: number;
  code: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  note: string;
  payment?: "" | "card" | "cash";
  meet_at?: string;
  meet_place?: string;
  deliver_at?: string;
  status: OrderStatus;
  subtotal_cents: number;
  shipping_cents: number;
  total_cents: number;
  created_at: string;
  updated_at: string;
  items: OrderItem[];
}

export interface OrderCreateItem {
  product_id: number;
  size: string;
  color?: string;
  quantity: number;
}

export interface OrderCreateInput {
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  note: string;
  payment?: "" | "card" | "cash";
  meet_at?: string;
  meet_place?: string;
  deliver_at?: string;
  merge_open?: boolean;
  items: OrderCreateItem[];
}

export interface CustomerOrderUpdateItemInput {
  product_id: number;
  quantity: number;
  size?: string;
  color?: string;
}

export interface CustomerOrderUpdateInput {
  email: string;
  items: CustomerOrderUpdateItemInput[];
  meet_at?: string;
  meet_place?: string;
}

export interface CartLine {
  productId: number;
  name: string;
  size: string;
  color?: string;
  priceCents: number;
  imageUrl: string;
  quantity: number;
}

export interface OwnerStats {
  total_products: number;
  active_products: number;
  low_stock: number;
  total_orders: number;
  new_orders: number;
  revenue_cents: number;
}

/** Dev/demo passcode. Set a real OWNER_PASSWORD env var in production. */
export const DEMO_OWNER_PASSWORD = "kalina-demo";

export function formatMoney(cents: number, symbol: string): string {
  const safe = Number.isFinite(cents) ? Math.round(cents) : 0;
  const sign = safe < 0 ? "-" : "";
  const abs = Math.abs(safe);
  const whole = Math.floor(abs / 100).toLocaleString("en-US");
  const frac = String(abs % 100).padStart(2, "0");
  return `${sign}${symbol}${whole}.${frac}`;
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function computeShipping(subtotalCents: number, settings: StoreSettings): number {
  if (subtotalCents <= 0) return 0;
  if (settings.free_shipping_from_cents > 0 && subtotalCents >= settings.free_shipping_from_cents) {
    return 0;
  }
  return settings.shipping_cents;
}

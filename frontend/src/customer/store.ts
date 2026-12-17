import { fillContent, parseContent } from "../../../shared/content";
import type {
  Order as ApiOrder,
  Product as ApiProduct,
  StoreSettings,
} from "../../../shared/types";
import {
  assetUrl,
  deleteCustomerOrderApi,
  fetchCustomerOrders,
  fetchProducts,
  fetchSettings,
  IS_DEMO,
  placeOrder,
  updateCustomerOrderApi,
} from "../api";
import {
  DEFAULT_COPY,
  DEFAULT_STOREFRONT,
  type Category,
  type Order,
  type OrderStatus,
  type Product,
  type Storefront,
} from "../shared/demo-data";

export const CUSTOMER_ACCOUNT_KEY = "original-by-kalina:customer-account";
export const CUSTOMER_SESSION_KEY = "original-by-kalina:customer-session";

export type CustomerSession = { token: string; email: string; expires_at: string };

/** The saved login, only when it has not expired yet. */
export function loadCustomerSession(): CustomerSession | null {
  try {
    const raw = localStorage.getItem(CUSTOMER_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CustomerSession>;
    if (
      typeof parsed.token !== "string" ||
      typeof parsed.email !== "string" ||
      typeof parsed.expires_at !== "string"
    ) {
      return null;
    }
    if (Date.parse(parsed.expires_at) <= Date.now()) return null;
    return { token: parsed.token, email: parsed.email, expires_at: parsed.expires_at };
  } catch {
    return null;
  }
}

export function saveCustomerSession(session: CustomerSession): void {
  try {
    localStorage.setItem(CUSTOMER_SESSION_KEY, JSON.stringify(session));
  } catch {
    // The app still works for this visit.
  }
}

export function clearCustomerSession(): void {
  try {
    localStorage.removeItem(CUSTOMER_SESSION_KEY);
  } catch {
    // Nothing to clear.
  }
}

function sessionToken(): string {
  return loadCustomerSession()?.token ?? "";
}

export function loadCustomerAccount(): string {
  const session = loadCustomerSession();
  if (session) return session.email;
  if (!IS_DEMO) return "";
  try {
    const raw = localStorage.getItem(CUSTOMER_ACCOUNT_KEY);
    if (!raw) return "";
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      typeof (parsed as { email?: unknown }).email === "string"
    ) {
      return (parsed as { email: string }).email;
    }
  } catch {
    // No saved account.
  }
  return "";
}

export function saveCustomerAccount(email: string): void {
  try {
    localStorage.setItem(
      CUSTOMER_ACCOUNT_KEY,
      JSON.stringify({ email, signedInAt: new Date().toISOString() }),
    );
  } catch {
    // The app still works for this visit.
  }
}

export function clearCustomerAccount(): void {
  try {
    localStorage.removeItem(CUSTOMER_ACCOUNT_KEY);
  } catch {
    // Nothing to clear when storage is unavailable.
  }
}

function categoryLabel(category: string): Category {
  if (category === "shirt") return "Shirts";
  if (category === "shoes") return "Shoes";
  return "T-shirts";
}

function mapProduct(product: ApiProduct, settings: StoreSettings): Product {
  const details = product.description.trim() || product.colors.join(" · ");
  return {
    id: String(product.id),
    name: product.name,
    category: categoryLabel(product.category),
    price: product.price_cents / 100,
    stock: product.stock,
    lowStockAt: 3,
    image: assetUrl(product.image_url),
    details,
    published:
      product.active && (settings.show_out_of_stock || product.stock > 0),
  };
}

function mapSettings(settings: StoreSettings): Storefront {
  const content = parseContent(settings.content_json);
  const values = {
    store: settings.store_name || "Original By Kalina",
    year: String(new Date().getFullYear()),
  };

  const wallpaperSource =
    settings.wallpaper_url ||
    (settings.wallpaper_type ? settings.wallpaper_data ?? "" : "");
  const wallpaper = wallpaperSource ? assetUrl(wallpaperSource) : "";
  const wallpaperType: "image" | "video" =
    settings.wallpaper_type === "video" ? "video" : "image";

  return {
    logo: settings.logo_url ? assetUrl(settings.logo_url) : "",
    wallpaper,
    wallpaperType,
    wallpaperVersion:
      settings.wallpaper_version || settings.updated_at || "",
    heroImages: settings.hero_image_url
      ? [assetUrl(settings.hero_image_url)]
      : [],
    copy: {
      ...DEFAULT_COPY,
      announcement: settings.announcement || "",
      heroEyebrow: fillContent(content.hero_eyebrow, values),
      heroTitle: settings.tagline || DEFAULT_COPY.heroTitle,
      heroLead: content.hero_text || DEFAULT_COPY.heroLead,
      heroCta: content.hero_cta_primary || DEFAULT_COPY.heroCta,
      heroTagTitle: content.hero_sticker || DEFAULT_COPY.heroTagTitle,
      collectionEyebrow: content.collection_eyebrow || DEFAULT_COPY.collectionEyebrow,
      collectionTitle: content.collection_title || DEFAULT_COPY.collectionTitle,
      footerLine: settings.tagline || DEFAULT_COPY.footerLine,
      phone: settings.contact_phone || DEFAULT_COPY.phone,
      instagram: settings.instagram || DEFAULT_COPY.instagram,
    },
  };
}

export async function loadShop(): Promise<{
  products: Product[];
  storefront: Storefront;
  settings: StoreSettings;
}> {
  const [settings, apiProducts] = await Promise.all([
    fetchSettings(),
    fetchProducts(),
  ]);
  const products = apiProducts
    .filter((product) => product.active)
    .map((product) => mapProduct(product, settings));
  return { products, storefront: mapSettings(settings), settings };
}

function mapOrder(order: ApiOrder): Order {
  const status: OrderStatus = order.status;
  const payment =
    order.payment === "card" || order.payment === "cash"
      ? order.payment
      : undefined;
  return {
    id: order.code,
    backendId: order.id,
    customerName: order.customer_name,
    placedAt: order.created_at,
    status,
    items: order.items.map((item) => ({
      productId: item.product_id !== null ? String(item.product_id) : "",
      name: item.name,
      quantity: item.quantity,
      unitPrice: item.unit_price_cents / 100,
    })),
    total: order.total_cents / 100,
    customerEmail: order.customer_email,
    payment,
    meetAt: order.meet_at || undefined,
    meetPlace: order.meet_place || undefined,
    deliverAt: order.deliver_at || undefined,
  };
}

export async function loadCustomerOrders(email: string): Promise<Order[]> {
  if (!email) return [];
  const orders = await fetchCustomerOrders(email, sessionToken());
  return orders.map(mapOrder);
}

export type CustomerOrderInput = {
  productId: string;
  quantity: number;
  payment: "card" | "cash";
  email: string;
  customerName: string;
  meetDate?: string;
  meetPlace?: string;
};

function deliveryDateFor(payment: "card" | "cash", meetDate?: string): string {
  if (payment === "cash" && meetDate) return meetDate;
  return new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function paymentNote(payment: "card" | "cash", meetDate?: string, meetPlace?: string): string {
  if (payment === "cash") {
    const when = meetDate ? ` on ${meetDate}` : "";
    const where = meetPlace ? ` at ${meetPlace}` : "";
    return `Cash${when}${where}`;
  }
  return "Card · BHD bank transfer";
}

export async function placeCustomerOrder(input: CustomerOrderInput): Promise<Order | null> {
  if (!Number.isInteger(input.quantity) || input.quantity < 1) return null;
  const productId = Number(input.productId);
  if (!Number.isFinite(productId)) return null;

  const meetDate = input.payment === "cash" ? input.meetDate ?? "" : "";
  const meetPlace = input.payment === "cash" ? input.meetPlace ?? "" : "";
  const order = await placeOrder({
    customer_name: input.customerName.trim() || input.email.split("@")[0] || "Online customer",
    customer_phone: "",
    customer_email: input.email,
    note: paymentNote(input.payment, meetDate || undefined, meetPlace || undefined),
    payment: input.payment,
    meet_at: meetDate,
    meet_place: meetPlace,
    deliver_at: deliveryDateFor(input.payment, meetDate),
    merge_open: true,
    items: [{ product_id: productId, size: "", quantity: input.quantity }],
  }, sessionToken());
  return mapOrder(order);
}

export type CustomerOrderEdit = {
  items: { productId: string; quantity: number }[];
  meetDate?: string;
  meetPlace?: string;
};

export async function updateCustomerOrder(
  order: Order,
  email: string,
  edit: CustomerOrderEdit,
): Promise<Order | null> {
  if (!order.backendId) return null;
  const items = edit.items
    .map((item) => ({ product_id: Number(item.productId), quantity: item.quantity }))
    .filter((item) => Number.isFinite(item.product_id) && item.product_id > 0);
  if (items.length === 0) return null;

  const updated = await updateCustomerOrderApi(order.backendId, {
    email,
    items,
    meet_at: order.payment === "cash" ? edit.meetDate : undefined,
    meet_place: order.payment === "cash" ? edit.meetPlace : undefined,
  }, sessionToken());
  return mapOrder(updated);
}

export async function deleteCustomerOrder(order: Order, email: string): Promise<void> {
  if (!order.backendId) return;
  await deleteCustomerOrderApi(order.backendId, email, sessionToken());
}

export { DEFAULT_STOREFRONT };

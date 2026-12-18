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
  placeOrder,
  updateCustomerOrderApi,
} from "../api";
import {
  DEFAULT_COPY,
  DEFAULT_COPY_ES,
  DEFAULT_STOREFRONT,
  type Category,
  type Order,
  type OrderStatus,
  type Product,
  type Storefront,
} from "../shared/demo-data";
import type { Lang } from "./i18n";

export const CUSTOMER_ACCOUNT_KEY = "original-by-kalina:customer-account";

export function loadCustomerAccount(): string {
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
  if (category === "shorts") return "Shorts";
  if (category === "pants") return "Pants";
  if (category === "sneakers") return "Sneakers";
  if (category === "shoes") return "Shoes";
  if (category === "flipflops") return "Flip-flops";
  if (category === "handbags") return "Handbags";
  if (category === "caps") return "Caps";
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
    sizes: product.sizes,
    colors: product.colors,
  };
}

function mapSettings(settings: StoreSettings, lang: Lang): Storefront {
  const content = parseContent(settings.content_json);
  const values = {
    store: settings.store_name || "Original By Kalina",
    year: String(new Date().getFullYear()),
  };
  const isEs = lang === "es";
  const base = isEs ? DEFAULT_COPY_ES : DEFAULT_COPY;

  const wallpaperSource =
    settings.wallpaper_url ||
    (settings.wallpaper_type ? settings.wallpaper_data ?? "" : "");
  const wallpaper = wallpaperSource ? assetUrl(wallpaperSource) : "";
  const wallpaperType: "image" | "video" =
    settings.wallpaper_type === "video" ? "video" : "image";

  const taglineEs = content.tagline_es || settings.tagline || base.heroTitle;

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
      ...base,
      announcement: settings.announcement
        ? isEs
          ? content.announcement_es || settings.announcement
          : settings.announcement
        : "",
      heroEyebrow: fillContent(
        isEs
          ? content.hero_eyebrow_es || content.hero_eyebrow
          : content.hero_eyebrow,
        values,
      ),
      heroTitle: isEs
        ? taglineEs
        : settings.tagline || DEFAULT_COPY.heroTitle,
      heroLead: isEs
        ? content.hero_text_es || content.hero_text || base.heroLead
        : content.hero_text || DEFAULT_COPY.heroLead,
      heroCta: isEs
        ? content.hero_cta_primary_es || content.hero_cta_primary || base.heroCta
        : content.hero_cta_primary || DEFAULT_COPY.heroCta,
      heroTagTitle: isEs
        ? content.hero_sticker_es || content.hero_sticker || base.heroTagTitle
        : content.hero_sticker || DEFAULT_COPY.heroTagTitle,
      collectionEyebrow: isEs
        ? content.collection_eyebrow_es ||
          content.collection_eyebrow ||
          base.collectionEyebrow
        : content.collection_eyebrow || DEFAULT_COPY.collectionEyebrow,
      collectionTitle: isEs
        ? content.collection_title_es ||
          content.collection_title ||
          base.collectionTitle
        : content.collection_title || DEFAULT_COPY.collectionTitle,
      footerLine: isEs
        ? taglineEs
        : settings.tagline || DEFAULT_COPY.footerLine,
      phone: settings.contact_phone || base.phone,
      instagram: settings.instagram || base.instagram,
    },
  };
}

export async function loadShop(lang: Lang = "en"): Promise<{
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
  return { products, storefront: mapSettings(settings, lang), settings };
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
      size: item.size || undefined,
      color: item.color || undefined,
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
  const orders = await fetchCustomerOrders(email);
  return orders.map(mapOrder);
}

export type CustomerOrderInput = {
  productId: string;
  quantity: number;
  size?: string;
  color?: string;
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
    items: [
      {
        product_id: productId,
        size: input.size ?? "",
        color: input.color ?? "",
        quantity: input.quantity,
      },
    ],
  });
  return mapOrder(order);
}

export type CustomerOrderEdit = {
  items: { productId: string; quantity: number; size?: string; color?: string }[];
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
    .map((item) => ({
      product_id: Number(item.productId),
      quantity: item.quantity,
      size: item.size ?? "",
      color: item.color ?? "",
    }))
    .filter((item) => Number.isFinite(item.product_id) && item.product_id > 0);
  if (items.length === 0) return null;

  const updated = await updateCustomerOrderApi(order.backendId, {
    email,
    items,
    meet_at: order.payment === "cash" ? edit.meetDate : undefined,
    meet_place: order.payment === "cash" ? edit.meetPlace : undefined,
  });
  return mapOrder(updated);
}

export async function deleteCustomerOrder(order: Order, email: string): Promise<void> {
  if (!order.backendId) throw new Error("This order cannot be deleted.");
  await deleteCustomerOrderApi(order.backendId, email);
}

export { DEFAULT_STOREFRONT };

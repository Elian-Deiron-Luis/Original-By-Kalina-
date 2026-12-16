import {
  DEFAULT_COPY,
  DEFAULT_STOREFRONT,
  DEMO_ACCOUNT,
  DEMO_PRODUCTS,
  nextOrderId,
  type Category,
  type CustomerCopy,
  type Order,
  type OrderStatus,
  type Product,
  type Storefront,
} from './demo-data';

export const SESSION_STORAGE_KEY = 'original-by-kalina:session';
export const OWNER_CATALOG_KEY = 'original-by-kalina:owner-catalog';
export const PUBLIC_CATALOG_KEY = 'original-by-kalina:public-catalog';
export const OWNER_STOREFRONT_KEY = 'original-by-kalina:owner-storefront';
export const PUBLIC_STOREFRONT_KEY = 'original-by-kalina:public-storefront';
export const ORDERS_STORAGE_KEY = 'original-by-kalina:orders';
export const ORDERS_VERSION_KEY = 'original-by-kalina:orders-version';
export const CUSTOMER_ACCOUNT_KEY = 'original-by-kalina:customer-account';
export const STORE_UPDATED_EVENT = 'original-by-kalina:store-updated';

export type Session = {
  user: {
    name: string;
    email: string;
    role: string;
  };
  signedInAt: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isCategory(value: unknown): value is Category {
  return value === 'Shirts' || value === 'T-shirts' || value === 'Shoes';
}

function isSession(value: unknown): value is Session {
  if (!isRecord(value) || !isRecord(value.user)) return false;
  return (
    typeof value.signedInAt === 'string' &&
    typeof value.user.name === 'string' &&
    typeof value.user.email === 'string' &&
    typeof value.user.role === 'string'
  );
}

function isProduct(value: unknown): value is Product {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    isCategory(value.category) &&
    typeof value.price === 'number' &&
    typeof value.stock === 'number' &&
    typeof value.lowStockAt === 'number' &&
    typeof value.image === 'string' &&
    typeof value.details === 'string' &&
    typeof value.published === 'boolean'
  );
}

function isOrderStatus(value: unknown): value is OrderStatus {
  return value === 'new' || value === 'packing' || value === 'shipped' || value === 'delivered';
}

function isOrder(value: unknown): value is Order {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.customerName === 'string' &&
    typeof value.placedAt === 'string' &&
    isOrderStatus(value.status) &&
    typeof value.total === 'number' &&
    Array.isArray(value.items) &&
    value.items.every(
      (item) =>
        isRecord(item) &&
        typeof item.productId === 'string' &&
        typeof item.name === 'string' &&
        typeof item.quantity === 'number' &&
        typeof item.unitPrice === 'number',
    )
  );
}

function cloneProducts(products: Product[]): Product[] {
  return products.map((product) => ({ ...product }));
}

export function buildDemoSession(): Session {
  return {
    user: {
      name: DEMO_ACCOUNT.name,
      email: DEMO_ACCOUNT.email,
      role: DEMO_ACCOUNT.role,
    },
    signedInAt: new Date().toISOString(),
  };
}

export function loadSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isSession(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveSession(session: Session): void {
  try {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // The app still works for this visit when storage is unavailable.
  }
}

export function clearSession(): void {
  try {
    localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Nothing to clear when storage is unavailable.
  }
}

function readProducts(key: string): Product[] | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.every(isProduct)) return parsed;
  } catch {
    // A broken value is replaced with the demo catalog below.
  }
  return null;
}

function writeProducts(key: string, products: Product[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(products));
  } catch {
    // The in-memory catalog is enough for this visit.
  }
}

function parseCopy(value: unknown): CustomerCopy {
  const copy: CustomerCopy = { ...DEFAULT_COPY };
  if (!isRecord(value)) return copy;

  (Object.keys(DEFAULT_COPY) as (keyof CustomerCopy)[]).forEach((key) => {
    const entry = value[key];
    if (typeof entry === 'string') copy[key] = entry;
  });
  return copy;
}

function parseHeroImages(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === 'string' && item.length > 0)
    .slice(0, 8);
}

function parseStorefront(value: unknown): Storefront | null {
  if (!isRecord(value) || typeof value.logo !== 'string' || typeof value.wallpaper !== 'string') {
    return null;
  }

  const wallpaperType = value.wallpaperType === 'video' ? 'video' : 'image';
  return {
    logo: value.logo,
    wallpaper: wallpaperType === 'video' ? '' : value.wallpaper,
    wallpaperType,
    wallpaperVersion: typeof value.wallpaperVersion === 'string' ? value.wallpaperVersion : '',
    heroImages: parseHeroImages(value.heroImages),
    copy: parseCopy(value.copy),
  };
}

function notifyStoreUpdated(): void {
  try {
    window.dispatchEvent(new CustomEvent(STORE_UPDATED_EVENT));
  } catch {
    // Custom events are not available in every test environment.
  }
}

/**
 * Owner catalog: every piece, including drafts hidden from customers.
 * Opened and saved only by the owner app.
 */
export function loadOwnerCatalog(): Product[] {
  const stored = readProducts(OWNER_CATALOG_KEY);
  if (stored) return stored;

  const seed = cloneProducts(DEMO_PRODUCTS);
  saveOwnerCatalog(seed);
  return seed;
}

/**
 * Saves the owner catalog, then refreshes the public catalog
 * that the customer app is allowed to read.
 */
export function saveOwnerCatalog(products: Product[]): void {
  writeProducts(OWNER_CATALOG_KEY, products);
  writeProducts(
    PUBLIC_CATALOG_KEY,
    products.filter((product) => product.published),
  );
  notifyStoreUpdated();
}

/**
 * Public catalog: only pieces the owner has published.
 * This is the only catalog data the customer app loads.
 */
export function loadPublicCatalog(): Product[] {
  const stored = readProducts(PUBLIC_CATALOG_KEY);
  if (stored) return stored.filter((product) => product.published);

  const ownerCatalog = readProducts(OWNER_CATALOG_KEY);
  const fallback = cloneProducts(DEMO_PRODUCTS);
  const published = (ownerCatalog ?? fallback).filter((product) => product.published);

  writeProducts(PUBLIC_CATALOG_KEY, published);
  return published;
}

function readStorefront(key: string): Storefront | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return parseStorefront(parsed);
  } catch {
    // A broken value is replaced with the default storefront below.
  }
  return null;
}

function writeStorefront(key: string, storefront: Storefront): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(storefront));
    return true;
  } catch {
    // Usually means the browser storage is full.
    return false;
  }
}

/**
 * Owner storefront: logo and wallpaper chosen by the owner.
 * Opened and saved only by the owner app.
 */
export function loadOwnerStorefront(): Storefront {
  const stored = readStorefront(OWNER_STOREFRONT_KEY);
  if (stored) return stored;

  const seed: Storefront = {
    ...DEFAULT_STOREFRONT,
    heroImages: [],
    copy: { ...DEFAULT_COPY },
  };
  writeStorefront(OWNER_STOREFRONT_KEY, seed);
  return seed;
}

/**
 * Saves the owner storefront, then refreshes the public storefront
 * that the customer app is allowed to read.
 */
export function saveOwnerStorefront(storefront: Storefront): boolean {
  const wallpaperType = storefront.wallpaperType === 'video' ? 'video' : 'image';
  const clean: Storefront = {
    logo: storefront.logo ?? '',
    wallpaper: wallpaperType === 'video' ? '' : (storefront.wallpaper ?? ''),
    wallpaperType,
    wallpaperVersion: wallpaperType === 'video' ? (storefront.wallpaperVersion ?? '') : '',
    heroImages: parseHeroImages(storefront.heroImages),
    copy: parseCopy(storefront.copy),
  };
  if (!writeStorefront(OWNER_STOREFRONT_KEY, clean)) return false;
  if (!writeStorefront(PUBLIC_STOREFRONT_KEY, clean)) return false;
  notifyStoreUpdated();
  return true;
}

/**
 * Public storefront: only the logo and wallpaper.
 * This is the only storefront data the customer app loads.
 */
export function loadPublicStorefront(): Storefront {
  const stored = readStorefront(PUBLIC_STOREFRONT_KEY);
  if (stored) return stored;

  const ownerStorefront = readStorefront(OWNER_STOREFRONT_KEY);
  const value: Storefront = ownerStorefront
    ? {
        logo: ownerStorefront.logo,
        wallpaper: ownerStorefront.wallpaper,
        wallpaperType: ownerStorefront.wallpaperType,
        wallpaperVersion: ownerStorefront.wallpaperVersion,
        heroImages: ownerStorefront.heroImages,
        copy: ownerStorefront.copy,
      }
    : { ...DEFAULT_STOREFRONT, heroImages: [], copy: { ...DEFAULT_COPY } };

  writeStorefront(PUBLIC_STOREFRONT_KEY, value);
  return value;
}

export function loadOrders(): Order[] {
  try {
    if (localStorage.getItem(ORDERS_VERSION_KEY) !== '2') {
      // Version 1 shipped with five sample orders. Version 2 starts empty.
      localStorage.removeItem(ORDERS_STORAGE_KEY);
      localStorage.setItem(ORDERS_VERSION_KEY, '2');
    }

    const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.every(isOrder)) return parsed;
    }
  } catch {
    // An empty order list is used when the saved value is broken.
  }

  return [];
}

export function saveOrders(orders: Order[]): void {
  try {
    localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
    notifyStoreUpdated();
  } catch {
    // The in-memory orders are enough for this visit.
  }
}

export function loadCustomerAccount(): string {
  try {
    const raw = localStorage.getItem(CUSTOMER_ACCOUNT_KEY);
    if (!raw) return '';
    const parsed: unknown = JSON.parse(raw);
    if (isRecord(parsed) && typeof parsed.email === 'string') return parsed.email;
  } catch {
    // No saved account.
  }
  return '';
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

export type CustomerOrderInput = {
  productId: string;
  quantity: number;
  payment: 'card' | 'cash';
  email: string;
  customerName: string;
  meetDate?: string;
  meetPlace?: string;
};

function laterDay(a?: string, b?: string): string | undefined {
  if (!a) return b;
  if (!b) return a;
  return a.slice(0, 10) >= b.slice(0, 10) ? a : b;
}

function orderTotal(items: Order['items']): number {
  return items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
}

/**
 * Places an order from the customer app: lowers the owner stock and saves it.
 * If the customer already has an open order, the piece is added to it.
 * Returns null when there is not enough stock.
 */
export function placeCustomerOrder(input: CustomerOrderInput): Order | null {
  if (!Number.isInteger(input.quantity) || input.quantity < 1) return null;

  const catalog = loadOwnerCatalog();
  const product = catalog.find((item) => item.id === input.productId);
  if (!product || product.stock < input.quantity) return null;

  const placedAt = new Date();
  const orders = loadOrders();
  const deliverAt =
    input.payment === 'cash' && input.meetDate
      ? input.meetDate
      : new Date(placedAt.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const meetAt = input.payment === 'cash' ? input.meetDate : undefined;
  const meetPlace = input.payment === 'cash' ? input.meetPlace : undefined;
  const customerName =
    input.customerName.trim() || input.email.split('@')[0] || 'Online customer';

  const current = orders.find(
    (order) => order.customerEmail === input.email && order.status === 'new',
  );

  let saved: Order;
  let nextOrders: Order[];

  if (current) {
    const items = [...current.items];
    const existing = items.findIndex((item) => item.productId === product.id);
    if (existing >= 0) {
      items[existing] = {
        ...items[existing],
        name: product.name,
        unitPrice: product.price,
        quantity: items[existing].quantity + input.quantity,
      };
    } else {
      items.push({
        productId: product.id,
        name: product.name,
        quantity: input.quantity,
        unitPrice: product.price,
      });
    }

    saved = {
      ...current,
      customerName,
      items,
      total: orderTotal(items),
      deliverAt: laterDay(current.deliverAt, deliverAt),
      meetAt: current.meetAt ?? meetAt,
      meetPlace: current.meetPlace ?? meetPlace,
    };
    nextOrders = orders.map((order) => (order.id === saved.id ? saved : order));
  } else {
    saved = {
      id: nextOrderId(orders),
      customerName,
      customerEmail: input.email,
      placedAt: placedAt.toISOString(),
      status: 'new',
      payment: input.payment,
      meetAt,
      meetPlace,
      deliverAt,
      items: [
        {
          productId: product.id,
          name: product.name,
          quantity: input.quantity,
          unitPrice: product.price,
        },
      ],
      total: product.price * input.quantity,
    };
    nextOrders = [saved, ...orders];
  }

  saveOwnerCatalog(
    catalog.map((item) =>
      item.id === product.id ? { ...item, stock: item.stock - input.quantity } : item,
    ),
  );
  saveOrders(nextOrders);
  return saved;
}

export type CustomerOrderEdit = {
  items: { productId: string; quantity: number }[];
  meetDate?: string;
  meetPlace?: string;
};

/**
 * Edits an open customer order. Quantities are checked against stock.
 * Returns null when the order cannot be changed.
 */
export function updateCustomerOrder(orderId: string, edit: CustomerOrderEdit): Order | null {
  const orders = loadOrders();
  const order = orders.find((item) => item.id === orderId);
  if (!order || order.status !== 'new') return null;
  if (edit.items.length === 0) return null;

  const catalog = loadOwnerCatalog();
  const before = new Map<string, number>();
  order.items.forEach((item) => {
    before.set(item.productId, (before.get(item.productId) ?? 0) + item.quantity);
  });

  const after = new Map<string, number>();
  for (const item of edit.items) {
    if (!Number.isInteger(item.quantity) || item.quantity < 1) return null;
    after.set(item.productId, (after.get(item.productId) ?? 0) + item.quantity);
  }

  for (const [productId, quantity] of after) {
    const product = catalog.find((item) => item.id === productId);
    if (!product) return null;
    if (product.stock + (before.get(productId) ?? 0) < quantity) return null;
  }

  const items: Order['items'] = edit.items.map((item) => {
    const product = catalog.find((entry) => entry.id === item.productId);
    const oldLine = order.items.find((line) => line.productId === item.productId);
    return {
      productId: item.productId,
      name: product?.name ?? oldLine?.name ?? 'Removed piece',
      quantity: item.quantity,
      unitPrice: product?.price ?? oldLine?.unitPrice ?? 0,
    };
  });

  const nextOrder: Order = {
    ...order,
    items,
    total: orderTotal(items),
    meetAt: edit.meetDate !== undefined ? edit.meetDate : order.meetAt,
    meetPlace: edit.meetPlace !== undefined ? edit.meetPlace : order.meetPlace,
    deliverAt: edit.meetDate ? edit.meetDate : order.deliverAt,
  };

  saveOwnerCatalog(
    catalog.map((product) => {
      const oldQuantity = before.get(product.id) ?? 0;
      const newQuantity = after.get(product.id) ?? 0;
      if (oldQuantity === 0 && newQuantity === 0) return product;
      return { ...product, stock: product.stock + oldQuantity - newQuantity };
    }),
  );
  saveOrders(orders.map((item) => (item.id === orderId ? nextOrder : item)));
  return nextOrder;
}

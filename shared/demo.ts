import {
  computeShipping,
  type Order,
  type OrderCreateInput,
  type OrderItem,
  type OrderStatus,
  type Product,
  type ProductInput,
  type SettingsInput,
  type StoreSettings,
} from "./types";

/**
 * Demo mode store. Everything lives in localStorage so the two apps work
 * without a backend. Served from the same origin (npm run demo) the owner app
 * and the customer app share the same data.
 */

const STORAGE_KEY = "obk_demo_v1";
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

interface DemoData {
  products: Product[];
  settings: StoreSettings;
  orders: Order[];
  nextProductId: number;
  nextOrderId: number;
  nextItemId: number;
}

function nowIso(): string {
  return new Date().toISOString();
}

function defaultSettings(): StoreSettings {
  return {
    store_name: "Original By Kalina",
    tagline: "Clothes with personality, made to be worn every day.",
    announcement: "Free shipping on orders over $80 · New collection is live",
    currency_symbol: "$",
    shipping_cents: 700,
    free_shipping_from_cents: 8000,
    show_out_of_stock: true,
    contact_phone: "+1 555 0100",
    instagram: "@originalbykalina",
    updated_at: nowIso(),
  };
}

function seedProducts(): Product[] {
  const t = nowIso();
  const rows: Omit<Product, "id" | "created_at" | "updated_at">[] = [
    {
      name: "Kalina Signature Tee",
      category: "tshirt",
      description: "Soft cotton tee with a relaxed fit and our small embroidered logo on the chest.",
      price_cents: 2800,
      stock: 24,
      sizes: ["S", "M", "L", "XL"],
      colors: ["Cream", "Black", "Terracotta"],
      image_url: "/products/tshirt-1.svg",
      featured: true,
      active: true,
    },
    {
      name: "Weekend Crop Tee",
      category: "tshirt",
      description: "Short boxy tee in heavyweight jersey. Easy to pair with high-waist pants or jeans.",
      price_cents: 3200,
      stock: 3,
      sizes: ["XS", "S", "M", "L"],
      colors: ["White", "Sage"],
      image_url: "/products/tshirt-2.svg",
      featured: false,
      active: true,
    },
    {
      name: "Linen Day Shirt",
      category: "shirt",
      description: "Breathable linen blend shirt with natural shell buttons and a relaxed collar.",
      price_cents: 6400,
      stock: 12,
      sizes: ["S", "M", "L"],
      colors: ["Sand", "Sky"],
      image_url: "/products/shirt-1.svg",
      featured: true,
      active: true,
    },
    {
      name: "Oversized Poplin Shirt",
      category: "shirt",
      description: "Crisp poplin shirt cut oversized for an effortless layered look.",
      price_cents: 5800,
      stock: 0,
      sizes: ["M", "L", "XL"],
      colors: ["White", "Stripe"],
      image_url: "/products/shirt-2.svg",
      featured: false,
      active: true,
    },
    {
      name: "High-Waist Wide Pants",
      category: "pants",
      description: "Flowy wide-leg pants with a hidden side zip and deep pockets.",
      price_cents: 7200,
      stock: 9,
      sizes: ["S", "M", "L", "XL"],
      colors: ["Chocolate", "Black"],
      image_url: "/products/pants-1.svg",
      featured: true,
      active: true,
    },
    {
      name: "Everyday Straight Jeans",
      category: "pants",
      description: "Mid-rise straight jeans in a comfortable stretch denim that keeps its shape.",
      price_cents: 6800,
      stock: 15,
      sizes: ["28", "30", "32", "34"],
      colors: ["Mid Blue", "Dark Blue"],
      image_url: "/products/pants-2.svg",
      featured: false,
      active: true,
    },
    {
      name: "Cloud Runner Sneakers",
      category: "shoes",
      description: "Lightweight everyday sneakers with a cushioned sole and breathable mesh.",
      price_cents: 9500,
      stock: 7,
      sizes: ["36", "37", "38", "39", "40"],
      colors: ["White", "Beige"],
      image_url: "/products/shoes-1.svg",
      featured: true,
      active: true,
    },
    {
      name: "City Leather Loafers",
      category: "shoes",
      description: "Classic loafers in soft vegan leather. Comfy enough for all-day wear.",
      price_cents: 10800,
      stock: 2,
      sizes: ["36", "37", "38", "39"],
      colors: ["Black", "Brown"],
      image_url: "/products/shoes-2.svg",
      featured: false,
      active: true,
    },
  ];
  return rows.map((row, index) => ({
    ...row,
    id: index + 1,
    created_at: t,
    updated_at: t,
  }));
}

function freshData(): DemoData {
  const products = seedProducts();
  return {
    products,
    settings: defaultSettings(),
    orders: [],
    nextProductId: products.length + 1,
    nextOrderId: 1001,
    nextItemId: 1,
  };
}

function hasStorage(): boolean {
  return typeof localStorage !== "undefined";
}

export function loadDemo(): DemoData {
  if (!hasStorage()) return freshData();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const data = freshData();
      saveDemo(data);
      return data;
    }
    const parsed = JSON.parse(raw) as DemoData;
    if (!parsed.products || !parsed.settings) throw new Error("bad data");
    return parsed;
  } catch {
    const data = freshData();
    saveDemo(data);
    return data;
  }
}

export function saveDemo(data: DemoData): void {
  if (!hasStorage()) return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function cloneProduct(p: Product): Product {
  return { ...p, sizes: [...p.sizes], colors: [...p.colors] };
}

function cloneSettings(s: StoreSettings): StoreSettings {
  return { ...s };
}

function cloneOrder(o: Order): Order {
  return { ...o, items: o.items.map((i) => ({ ...i })) };
}

export function demoPublicSettings(): StoreSettings {
  return cloneSettings(loadDemo().settings);
}

export function demoPublicProducts(): Product[] {
  const data = loadDemo();
  return data.products
    .filter((p) => p.active)
    .sort((a, b) => Number(b.featured) - Number(a.featured) || b.id - a.id)
    .map(cloneProduct);
}

export function demoOwnerProducts(): Product[] {
  const data = loadDemo();
  return [...data.products]
    .sort((a, b) => Number(b.featured) - Number(a.featured) || b.id - a.id)
    .map(cloneProduct);
}

function cleanInput(input: ProductInput): ProductInput {
  const name = input.name.trim();
  if (!name) throw new Error("Product name is required.");
  if (!Number.isFinite(input.price_cents) || input.price_cents < 0) {
    throw new Error("Price must be zero or more.");
  }
  if (!Number.isInteger(input.stock) || input.stock < 0) {
    throw new Error("Stock must be zero or more.");
  }
  return {
    ...input,
    name,
    description: input.description.trim(),
    image_url: input.image_url.trim(),
    sizes: input.sizes.map((s) => s.trim()).filter(Boolean),
    colors: input.colors.map((c) => c.trim()).filter(Boolean),
  };
}

export function demoCreateProduct(input: ProductInput): Product {
  const data = loadDemo();
  const clean = cleanInput(input);
  const t = nowIso();
  const product: Product = {
    ...clean,
    id: data.nextProductId++,
    created_at: t,
    updated_at: t,
  };
  data.products.push(product);
  saveDemo(data);
  return cloneProduct(product);
}

export function demoUpdateProduct(id: number, input: ProductInput): Product {
  const data = loadDemo();
  const index = data.products.findIndex((p) => p.id === id);
  if (index === -1) throw new Error("Product not found.");
  const clean = cleanInput(input);
  const product: Product = {
    ...data.products[index],
    ...clean,
    id,
    updated_at: nowIso(),
  };
  data.products[index] = product;
  saveDemo(data);
  return cloneProduct(product);
}

export function demoDeleteProduct(id: number): void {
  const data = loadDemo();
  data.products = data.products.filter((p) => p.id !== id);
  for (const order of data.orders) {
    for (const item of order.items) {
      if (item.product_id === id) item.product_id = null;
    }
  }
  saveDemo(data);
}

export function demoUpdateSettings(input: SettingsInput): StoreSettings {
  const data = loadDemo();
  const storeName = input.store_name.trim();
  if (!storeName) throw new Error("Store name is required.");
  if (!input.currency_symbol.trim()) throw new Error("Currency symbol is required.");
  if (!Number.isFinite(input.shipping_cents) || input.shipping_cents < 0) {
    throw new Error("Shipping cost must be zero or more.");
  }
  if (!Number.isFinite(input.free_shipping_from_cents) || input.free_shipping_from_cents < 0) {
    throw new Error("Free shipping threshold must be zero or more.");
  }
  const settings: StoreSettings = {
    ...input,
    store_name: storeName,
    tagline: input.tagline.trim(),
    announcement: input.announcement.trim(),
    currency_symbol: input.currency_symbol.trim().slice(0, 3),
    contact_phone: input.contact_phone.trim(),
    instagram: input.instagram.trim(),
    updated_at: nowIso(),
  };
  data.settings = settings;
  saveDemo(data);
  return cloneSettings(settings);
}

export function demoOrders(): Order[] {
  const data = loadDemo();
  return [...data.orders]
    .sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id - a.id)
    .map(cloneOrder);
}

function makeCode(): string {
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return `OBK-${code}`;
}

export function demoCreateOrder(input: OrderCreateInput): Order {
  const name = input.customer_name.trim();
  const phone = input.customer_phone.trim();
  if (!name) throw new Error("Please enter your name.");
  if (!phone) throw new Error("Please enter your phone number.");
  if (!input.items.length) throw new Error("Your cart is empty.");

  const data = loadDemo();
  const t = nowIso();

  // Group by product + size so repeated lines combine cleanly.
  const grouped = new Map<string, { product_id: number; size: string; quantity: number }>();
  for (const raw of input.items) {
    const qty = Math.floor(raw.quantity);
    if (qty <= 0) throw new Error("Quantity must be at least 1.");
    const key = `${raw.product_id}::${raw.size}`;
    const existing = grouped.get(key);
    if (existing) existing.quantity += qty;
    else grouped.set(key, { product_id: raw.product_id, size: raw.size, quantity: qty });
  }

  const items: OrderItem[] = [];
  for (const line of grouped.values()) {
    const product = data.products.find((p) => p.id === line.product_id);
    if (!product || !product.active) throw new Error("One of the products is no longer available.");
    if (product.stock < line.quantity) {
      throw new Error(`Only ${product.stock} left of ${product.name}.`);
    }
    if (product.sizes.length > 0 && !product.sizes.includes(line.size)) {
      throw new Error(`Size ${line.size} is not available for ${product.name}.`);
    }
    items.push({
      id: data.nextItemId++,
      product_id: product.id,
      name: product.name,
      category: product.category,
      size: line.size,
      unit_price_cents: product.price_cents,
      quantity: line.quantity,
    });
  }

  const subtotal = items.reduce((sum, item) => sum + item.unit_price_cents * item.quantity, 0);
  const shipping = computeShipping(subtotal, data.settings);

  // Decrement stock only after every line passed validation.
  for (const item of items) {
    const product = data.products.find((p) => p.id === item.product_id);
    if (product) product.stock -= item.quantity;
  }

  let code = makeCode();
  while (data.orders.some((o) => o.code === code)) code = makeCode();

  const order: Order = {
    id: data.nextOrderId++,
    code,
    customer_name: name,
    customer_phone: phone,
    customer_email: input.customer_email.trim(),
    note: input.note.trim(),
    status: "new",
    subtotal_cents: subtotal,
    shipping_cents: shipping,
    total_cents: subtotal + shipping,
    created_at: t,
    updated_at: t,
    items,
  };
  data.orders.push(order);
  saveDemo(data);
  return cloneOrder(order);
}

export function demoUpdateOrderStatus(id: number, status: OrderStatus): Order {
  const data = loadDemo();
  const order = data.orders.find((o) => o.id === id);
  if (!order) throw new Error("Order not found.");
  if (order.status === status) return cloneOrder(order);

  if (status === "cancelled" && order.status !== "cancelled") {
    // Give the stock back.
    for (const item of order.items) {
      const product = data.products.find((p) => p.id === item.product_id);
      if (product) product.stock += item.quantity;
    }
  } else if (order.status === "cancelled" && status !== "cancelled") {
    // Re-open a cancelled order: make sure stock is still there.
    for (const item of order.items) {
      const product = data.products.find((p) => p.id === item.product_id);
      if (!product || product.stock < item.quantity) {
        throw new Error(`Not enough stock to reopen this order (${item.name}).`);
      }
    }
    for (const item of order.items) {
      const product = data.products.find((p) => p.id === item.product_id);
      if (product) product.stock -= item.quantity;
    }
  }
  order.status = status;
  order.updated_at = nowIso();
  saveDemo(data);
  return cloneOrder(order);
}

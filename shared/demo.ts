import {
  computeShipping,
  type CustomerOrderUpdateInput,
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
const SHIRT_CATEGORIES = new Set(["tshirt", "shirt"]);

function requiresOptions(category: string): boolean {
  return SHIRT_CATEGORIES.has(category);
}

function cleanList(values: string[]): string[] {
  const cleaned: string[] = [];
  for (const value of values) {
    const item = value.trim();
    if (item && !cleaned.includes(item)) cleaned.push(item);
  }
  return cleaned;
}

function validateVariant(product: Product, size: string, color: string): void {
  if (requiresOptions(product.category)) {
    if (!size) throw new Error(`Please choose a size for ${product.name}.`);
    if (!product.sizes.includes(size)) {
      throw new Error(`Size ${size} is not available for ${product.name}.`);
    }
    if (!color) throw new Error(`Please choose a color for ${product.name}.`);
    if (!product.colors.includes(color)) {
      throw new Error(`Color ${color} is not available for ${product.name}.`);
    }
    return;
  }
  if (size && product.sizes.length > 0 && !product.sizes.includes(size)) {
    throw new Error(`Size ${size} is not available for ${product.name}.`);
  }
  if (color && product.colors.length > 0 && !product.colors.includes(color)) {
    throw new Error(`Color ${color} is not available for ${product.name}.`);
  }
}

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
    store_name: "Originals By Kalina",
    tagline: "Soft pieces for slow mornings.",
    announcement: "The studio edit is here — considered pieces for everyday dressing.",
    currency_symbol: "RD$",
    shipping_cents: 700,
    free_shipping_from_cents: 8000,
    show_out_of_stock: true,
    contact_phone: "809-495-9620",
    instagram: "Originals By Kalina",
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
      name: "Cloud Runner Sneakers",
      category: "sneakers",
      description: "Lightweight everyday sneakers with a cushioned sole and breathable mesh.",
      price_cents: 9500,
      stock: 7,
      sizes: ["36", "37", "38", "39", "40"],
      colors: ["White", "Beige"],
      image_url: "/products/sneakers-1.svg",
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
    {
      name: "Everyday Cotton Cap",
      category: "caps",
      description: "Structured cotton cap with an adjustable strap and a small embroidered logo.",
      price_cents: 1400,
      stock: 18,
      sizes: [],
      colors: ["Cream", "Black", "Terracotta"],
      image_url: "/products/caps-1.svg",
      featured: false,
      active: true,
    },
    {
      name: "Weekend Denim Shorts",
      category: "shorts",
      description: "High-waist denim shorts with a relaxed fit and a rolled hem.",
      price_cents: 3600,
      stock: 14,
      sizes: ["S", "M", "L", "XL"],
      colors: ["Mid Blue", "Light Blue"],
      image_url: "/products/shorts-1.svg",
      featured: false,
      active: true,
    },
    {
      name: "Beach Flip-Flops",
      category: "flipflops",
      description: "Lightweight rubber flip-flops with a soft footbed for everyday wear.",
      price_cents: 1600,
      stock: 20,
      sizes: ["36", "37", "38", "39", "40"],
      colors: ["Sand", "Black"],
      image_url: "/products/flipflops-1.svg",
      featured: false,
      active: true,
    },
    {
      name: "Everyday Shoulder Handbag",
      category: "handbags",
      description: "Soft structured handbag with a top handle, shoulder strap and inner pocket.",
      price_cents: 6900,
      stock: 8,
      sizes: [],
      colors: ["Cream", "Black", "Terracotta"],
      image_url: "/products/handbags-1.svg",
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
      featured: false,
      active: true,
    },
    {
      name: "Everyday Straight Jeans",
      category: "pants",
      description: "Mid-rise straight jeans in comfortable stretch denim that keeps its shape.",
      price_cents: 6800,
      stock: 15,
      sizes: ["28", "30", "32", "34"],
      colors: ["Mid Blue", "Dark Blue"],
      image_url: "/products/pants-2.svg",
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
  const sizes = cleanList(input.sizes);
  const colors = cleanList(input.colors);
  if (requiresOptions(input.category)) {
    if (sizes.length === 0) throw new Error("Add at least one size for T-Shirts and Shirts.");
    if (colors.length === 0) {
      throw new Error("Add at least one available color for T-Shirts and Shirts.");
    }
  }
  return {
    ...input,
    name,
    description: input.description.trim(),
    image_url: input.image_url.trim(),
    sizes,
    colors,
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

function laterDay(first: string | undefined, second: string | undefined): string {
  const a = first ?? "";
  const b = second ?? "";
  if (!a) return b;
  if (!b) return a;
  return a.slice(0, 10) >= b.slice(0, 10) ? a : b;
}

function defaultDeliverAt(payment: string | undefined, meetAt: string | undefined, stamp: string): string {
  if (payment === "cash" && meetAt) return meetAt;
  return new Date(Date.parse(stamp) + 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export function demoCustomerOrders(email: string): Order[] {
  const clean = email.trim().toLowerCase();
  const data = loadDemo();
  return data.orders
    .filter((order) => order.customer_email.trim().toLowerCase() === clean)
    .sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id - a.id)
    .map(cloneOrder);
}

export function demoCreateOrder(input: OrderCreateInput): Order {
  const name = input.customer_name.trim();
  const phone = (input.customer_phone ?? "").trim();
  if (!name) throw new Error("Please enter your name.");
  if (!input.items.length) throw new Error("Your cart is empty.");

  const data = loadDemo();
  const t = nowIso();
  const email = (input.customer_email ?? "").trim().toLowerCase();

  // Group by product + size + color so repeated lines combine cleanly.
  const grouped = new Map<
    string,
    { product_id: number; size: string; color: string; quantity: number }
  >();
  for (const raw of input.items) {
    const qty = Math.floor(raw.quantity);
    if (qty <= 0) throw new Error("Quantity must be at least 1.");
    const size = (raw.size ?? "").trim();
    const color = (raw.color ?? "").trim();
    const key = `${raw.product_id}::${size}::${color}`;
    const existing = grouped.get(key);
    if (existing) existing.quantity += qty;
    else grouped.set(key, { product_id: raw.product_id, size, color, quantity: qty });
  }

  const resolved: { product: Product; size: string; color: string; quantity: number }[] = [];
  const requestedByProduct = new Map<number, number>();
  for (const line of grouped.values()) {
    const product = data.products.find((p) => p.id === line.product_id);
    if (!product || !product.active) throw new Error("One of the products is no longer available.");
    validateVariant(product, line.size, line.color);
    requestedByProduct.set(
      product.id,
      (requestedByProduct.get(product.id) ?? 0) + line.quantity,
    );
    resolved.push({ product, size: line.size, color: line.color, quantity: line.quantity });
  }

  for (const [productId, quantity] of requestedByProduct) {
    const product = data.products.find((p) => p.id === productId)!;
    if (product.stock < quantity) {
      throw new Error(`Only ${product.stock} left of ${product.name}.`);
    }
  }

  // Decrement stock only after every line passed validation.
  for (const [productId, quantity] of requestedByProduct) {
    const product = data.products.find((p) => p.id === productId)!;
    product.stock -= quantity;
  }

  const open = input.merge_open && email
    ? data.orders.find(
        (order) =>
          order.customer_email.trim().toLowerCase() === email && order.status === "new",
      )
    : undefined;

  if (open) {
    for (const line of resolved) {
      const existing = open.items.find(
        (item) =>
          item.product_id === line.product.id &&
          item.size === line.size &&
          item.color === line.color,
      );
      if (existing) {
        existing.quantity += line.quantity;
        existing.name = line.product.name;
        existing.unit_price_cents = line.product.price_cents;
      } else {
        open.items.push({
          id: data.nextItemId++,
          product_id: line.product.id,
          name: line.product.name,
          category: line.product.category,
          size: line.size,
          color: line.color,
          unit_price_cents: line.product.price_cents,
          quantity: line.quantity,
        });
      }
    }
    if (name) open.customer_name = name;
    if (!open.payment && input.payment) open.payment = input.payment;
    open.meet_at = open.meet_at || input.meet_at || "";
    open.meet_place = open.meet_place || input.meet_place || "";
    open.deliver_at = laterDay(
      open.deliver_at,
      input.deliver_at || defaultDeliverAt(open.payment, open.meet_at, t),
    );
    open.updated_at = t;
    const subtotal = open.items.reduce((sum, item) => sum + item.unit_price_cents * item.quantity, 0);
    const shipping = computeShipping(subtotal, data.settings);
    open.subtotal_cents = subtotal;
    open.shipping_cents = shipping;
    open.total_cents = subtotal + shipping;
    saveDemo(data);
    return cloneOrder(open);
  }

  const items: OrderItem[] = resolved.map((line) => ({
    id: data.nextItemId++,
    product_id: line.product.id,
    name: line.product.name,
    category: line.product.category,
    size: line.size,
    color: line.color,
    unit_price_cents: line.product.price_cents,
    quantity: line.quantity,
  }));

  const subtotal = items.reduce((sum, item) => sum + item.unit_price_cents * item.quantity, 0);
  const shipping = computeShipping(subtotal, data.settings);

  let code = makeCode();
  while (data.orders.some((o) => o.code === code)) code = makeCode();

  const payment = input.payment ?? "";
  const meetAt = payment === "cash" ? (input.meet_at ?? "") : "";
  const meetPlace = payment === "cash" ? (input.meet_place ?? "") : "";
  const order: Order = {
    id: data.nextOrderId++,
    code,
    customer_name: name,
    customer_phone: phone,
    customer_email: email,
    note: (input.note ?? "").trim(),
    payment,
    meet_at: meetAt,
    meet_place: meetPlace,
    deliver_at: input.deliver_at || defaultDeliverAt(payment, meetAt, t),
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

export function demoUpdateCustomerOrder(id: number, input: CustomerOrderUpdateInput): Order {
  const data = loadDemo();
  const order = data.orders.find((entry) => entry.id === id);
  if (!order) throw new Error("Order not found.");
  if (order.status !== "new") throw new Error("This order can no longer be changed.");
  if (order.customer_email.trim().toLowerCase() !== input.email.trim().toLowerCase()) {
    throw new Error("This order belongs to another email.");
  }

  const before = new Map<number, number>();
  for (const item of order.items) {
    if (item.product_id !== null) {
      before.set(item.product_id, (before.get(item.product_id) ?? 0) + item.quantity);
    }
  }

  const afterLines = new Map<
    string,
    { productId: number; size: string; color: string; quantity: number }
  >();
  for (const item of input.items) {
    if (!Number.isInteger(item.quantity) || item.quantity < 1) {
      throw new Error("Every piece needs a whole quantity of 1 or more.");
    }
    const size = (item.size ?? "").trim();
    const color = (item.color ?? "").trim();
    const key = `${item.product_id}::${size}::${color}`;
    const existing = afterLines.get(key);
    if (existing) existing.quantity += item.quantity;
    else afterLines.set(key, { productId: item.product_id, size, color, quantity: item.quantity });
  }
  if (afterLines.size === 0) throw new Error("Keep at least one piece in the order.");

  const afterByProduct = new Map<number, number>();
  for (const line of afterLines.values()) {
    afterByProduct.set(line.productId, (afterByProduct.get(line.productId) ?? 0) + line.quantity);
  }

  const products = new Map<number, Product>();
  for (const [productId, quantity] of afterByProduct) {
    const product = data.products.find((entry) => entry.id === productId);
    if (!product) throw new Error("One of the products is no longer available.");
    const available = product.stock + (before.get(productId) ?? 0);
    if (quantity > available) {
      throw new Error(`Only ${available} left of ${product.name}.`);
    }
    products.set(productId, product);
  }

  for (const line of afterLines.values()) {
    validateVariant(products.get(line.productId)!, line.size, line.color);
  }

  for (const productId of new Set([...before.keys(), ...afterByProduct.keys()])) {
    const delta = (before.get(productId) ?? 0) - (afterByProduct.get(productId) ?? 0);
    if (delta === 0) continue;
    const product = products.get(productId) ?? data.products.find((entry) => entry.id === productId);
    if (product) product.stock += delta;
  }

  const existingByKey = new Map<string, OrderItem>();
  for (const item of [...order.items]) {
    if (item.product_id !== null) {
      const key = `${item.product_id}::${item.size}::${item.color ?? ""}`;
      if (afterLines.has(key) && !existingByKey.has(key)) {
        existingByKey.set(key, item);
        continue;
      }
    }
    order.items = order.items.filter((entry) => entry !== item);
  }

  for (const [key, line] of afterLines) {
    const product = products.get(line.productId)!;
    const existing = existingByKey.get(key);
    if (existing) {
      existing.name = product.name;
      existing.category = product.category;
      existing.size = line.size;
      existing.color = line.color;
      existing.unit_price_cents = product.price_cents;
      existing.quantity = line.quantity;
    } else {
      order.items.push({
        id: data.nextItemId++,
        product_id: product.id,
        name: product.name,
        category: product.category,
        size: line.size,
        color: line.color,
        unit_price_cents: product.price_cents,
        quantity: line.quantity,
      });
    }
  }

  const subtotal = order.items.reduce((sum, item) => sum + item.unit_price_cents * item.quantity, 0);
  const shipping = computeShipping(subtotal, data.settings);
  order.subtotal_cents = subtotal;
  order.shipping_cents = shipping;
  order.total_cents = subtotal + shipping;
  if (input.meet_at !== undefined) order.meet_at = input.meet_at;
  if (input.meet_place !== undefined) order.meet_place = input.meet_place;
  if (order.payment === "cash" && order.meet_at) order.deliver_at = order.meet_at;
  order.updated_at = nowIso();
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

export function demoDeleteCustomerOrder(id: number, email: string): void {
  const data = loadDemo();
  const order = data.orders.find((o) => o.id === id);
  if (!order) throw new Error("Order not found.");
  if (order.customer_email.trim().toLowerCase() !== email.trim().toLowerCase()) {
    throw new Error("This order belongs to another email.");
  }
  if (order.status !== "new") throw new Error("This order can no longer be changed.");
  for (const item of order.items) {
    const product = data.products.find((p) => p.id === item.product_id);
    if (product) product.stock += item.quantity;
  }
  data.orders = data.orders.filter((o) => o.id !== id);
  saveDemo(data);
}

export function demoDeleteOwnerOrder(id: number): void {
  const data = loadDemo();
  const order = data.orders.find((o) => o.id === id);
  if (!order) throw new Error("Order not found.");
  // Stock comes back only when the pieces never left the shop.
  if (order.status === "new" || order.status === "preparing") {
    for (const item of order.items) {
      const product = data.products.find((p) => p.id === item.product_id);
      if (product) product.stock += item.quantity;
    }
  }
  data.orders = data.orders.filter((o) => o.id !== id);
  saveDemo(data);
}

import * as demo from "../../shared/demo";
import {
  DEMO_OWNER_PASSWORD,
  type Order,
  type OrderStatus,
  type Product,
  type ProductInput,
  type SettingsInput,
  type StoreSettings,
} from "../../shared/types";

const API_URL = ((import.meta.env.VITE_API_URL as string | undefined) ?? "http://localhost:8000").replace(/\/$/, "");
const KEY_STORAGE = "obk_owner_key";

export const IS_DEMO =
  import.meta.env.VITE_DEMO_MODE === "true" ||
  (import.meta.env.PROD && !import.meta.env.VITE_API_URL);

export const CATALOG_URL =
  (import.meta.env.VITE_CATALOG_URL as string | undefined)?.replace(/\/$/, "") ||
  (IS_DEMO ? "../" : "http://localhost:5173");

/** Turns a backend path into a full URL. Data URLs and full URLs stay as they are. */
export function absoluteUrl(path: string): string {
  if (!path || path.startsWith("data:") || path.startsWith("http")) return path;
  return `${API_URL}${path}`;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function getSavedKey(): string {
  try {
    return sessionStorage.getItem(KEY_STORAGE) ?? "";
  } catch {
    return "";
  }
}

export function saveKey(key: string): void {
  try {
    sessionStorage.setItem(KEY_STORAGE, key);
  } catch {
    /* private mode: keep the key in memory only */
  }
}

export function clearSavedKey(): void {
  try {
    sessionStorage.removeItem(KEY_STORAGE);
  } catch {
    /* ignore */
  }
}

async function request<T>(path: string, key: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        "X-Owner-Key": key,
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new ApiError("Cannot reach the backend. Is it running on port 8000?", 0);
  }
  if (!response.ok) {
    let detail = `Request failed (${response.status})`;
    try {
      const body = await response.json();
      if (typeof body?.detail === "string") detail = body.detail;
      else if (Array.isArray(body?.detail)) {
        detail = body.detail.map((item: { msg?: string }) => item.msg ?? "Invalid value").join(", ");
      }
    } catch {
      /* keep default detail */
    }
    throw new ApiError(detail, response.status);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

/** Returns the key to save when the passcode is right. Throws on failure. */
export async function ownerLogin(password: string): Promise<string> {
  if (IS_DEMO) {
    if (password !== DEMO_OWNER_PASSWORD) throw new ApiError("Wrong passcode.", 401);
    return password;
  }
  await request<{ ok: boolean }>("/api/owner/login", "", {
    method: "POST",
    body: JSON.stringify({ password }),
  });
  return password;
}

export async function fetchOwnerProducts(key: string): Promise<Product[]> {
  if (IS_DEMO) return demo.demoOwnerProducts();
  return request<Product[]>("/api/owner/products", key);
}

export async function createProduct(key: string, input: ProductInput): Promise<Product> {
  if (IS_DEMO) return demo.demoCreateProduct(input);
  return request<Product>("/api/owner/products", key, { method: "POST", body: JSON.stringify(input) });
}

export async function updateProduct(key: string, id: number, input: ProductInput): Promise<Product> {
  if (IS_DEMO) return demo.demoUpdateProduct(id, input);
  return request<Product>(`/api/owner/products/${id}`, key, { method: "PUT", body: JSON.stringify(input) });
}

export async function deleteProduct(key: string, id: number): Promise<void> {
  if (IS_DEMO) {
    demo.demoDeleteProduct(id);
    return;
  }
  await request<void>(`/api/owner/products/${id}`, key, { method: "DELETE" });
}

export async function fetchOwnerSettings(key: string): Promise<StoreSettings> {
  if (IS_DEMO) return demo.demoPublicSettings();
  return request<StoreSettings>("/api/owner/settings", key);
}

export async function saveOwnerSettings(key: string, input: SettingsInput): Promise<StoreSettings> {
  if (IS_DEMO) return demo.demoUpdateSettings(input);
  return request<StoreSettings>("/api/owner/settings", key, { method: "PUT", body: JSON.stringify(input) });
}

export async function fetchOwnerOrders(key: string): Promise<Order[]> {
  if (IS_DEMO) return demo.demoOrders();
  return request<Order[]>("/api/owner/orders", key);
}

export async function setOrderStatus(key: string, id: number, status: OrderStatus): Promise<Order> {
  if (IS_DEMO) return demo.demoUpdateOrderStatus(id, status);
  return request<Order>(`/api/owner/orders/${id}/status`, key, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export async function deleteOrder(key: string, id: number): Promise<void> {
  if (IS_DEMO) {
    demo.demoDeleteOwnerOrder(id);
    return;
  }
  await request<void>(`/api/owner/orders/${id}`, key, { method: "DELETE" });
}

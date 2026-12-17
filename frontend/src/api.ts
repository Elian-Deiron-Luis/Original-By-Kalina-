import * as demo from "../../shared/demo";
import type {
  CustomerOrderUpdateInput,
  Order,
  OrderCreateInput,
  Product,
  StoreSettings,
} from "../../shared/types";

const API_URL = ((import.meta.env.VITE_API_URL as string | undefined) ?? "http://localhost:8000").replace(/\/$/, "");

/** Turns a backend path into a full URL. Data URLs and full URLs stay as they are. */
export function assetUrl(path: string): string {
  if (!path || path.startsWith("data:") || path.startsWith("http")) return path;
  // In demo mode images come from the frontend's own public folder.
  if (IS_DEMO) return path;
  return `${API_URL}${path}`;
}

/**
 * Demo mode runs in the browser with localStorage and no backend.
 * - npm run demo: production build without VITE_API_URL -> demo mode
 * - dev: set VITE_DEMO_MODE=true to use demo mode
 * - production with backend: set VITE_API_URL -> real API
 */
export const IS_DEMO =
  import.meta.env.VITE_DEMO_MODE === "true" ||
  (import.meta.env.PROD && !import.meta.env.VITE_API_URL);

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  if (IS_DEMO) throw new Error("Demo mode");
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    });
  } catch {
    throw new Error("Cannot reach the store server. Is the backend running on port 8000?");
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
    throw new Error(detail);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export async function fetchSettings(): Promise<StoreSettings> {
  if (IS_DEMO) return demo.demoPublicSettings();
  return request<StoreSettings>("/api/settings");
}

export async function fetchProducts(): Promise<Product[]> {
  if (IS_DEMO) return demo.demoPublicProducts();
  return request<Product[]>("/api/products");
}

export async function placeOrder(input: OrderCreateInput, token = ""): Promise<Order> {
  if (IS_DEMO) return demo.demoCreateOrder(input);
  return request<Order>("/api/orders", {
    method: "POST",
    body: JSON.stringify(input),
    headers: authHeaders(token),
  });
}

export async function fetchCustomerOrders(email: string, token = ""): Promise<Order[]> {
  if (IS_DEMO) return demo.demoCustomerOrders(email);
  return request<Order[]>(`/api/orders?email=${encodeURIComponent(email)}`, {
    headers: authHeaders(token),
  });
}

export async function updateCustomerOrderApi(
  id: number,
  input: CustomerOrderUpdateInput,
  token = "",
): Promise<Order> {
  if (IS_DEMO) return demo.demoUpdateCustomerOrder(id, input);
  return request<Order>(`/api/orders/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
    headers: authHeaders(token),
  });
}

function authHeaders(token: string): Record<string, string> {
  return token ? { Authorization: `Bearer ${token}` } : {};
}

/** Delete one of the customer's own new orders. */
export async function deleteCustomerOrderApi(
  id: number,
  email: string,
  token = "",
): Promise<void> {
  if (IS_DEMO) {
    demo.demoDeleteCustomerOrder(id, email);
    return;
  }
  await request<void>(`/api/orders/${id}`, {
    method: "DELETE",
    headers: authHeaders(token),
  });
}

export type CustomerCodeResponse = {
  ok: boolean;
  cooldown_seconds: number;
  expires_in_seconds: number;
};

export type CustomerSessionResponse = {
  token: string;
  email: string;
  expires_at: string;
};

/** Ask the backend to email a 6-digit code. */
export async function requestCustomerCode(email: string): Promise<CustomerCodeResponse> {
  return request<CustomerCodeResponse>("/api/customer/register", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

/** Ask for a new code (the backend enforces the 60 second cooldown). */
export async function resendCustomerCode(email: string): Promise<CustomerCodeResponse> {
  return request<CustomerCodeResponse>("/api/customer/resend", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

/** Check the code and get a session token. */
export async function verifyCustomerCode(
  email: string,
  code: string,
): Promise<CustomerSessionResponse> {
  return request<CustomerSessionResponse>("/api/customer/verify", {
    method: "POST",
    body: JSON.stringify({ email, code }),
  });
}

import type { Order, OwnerStats, Product } from "../../shared/types";

export function splitList(value: string): string[] {
  const cleaned: string[] = [];
  for (const part of value.split(/[,\n]/)) {
    const item = part.trim();
    if (item && !cleaned.includes(item)) cleaned.push(item);
  }
  return cleaned;
}

/** "45.50" or "45,50" -> 4550. Returns null when the text is not a valid price. */
export function parseMoneyToCents(value: string): number | null {
  const clean = value.trim().replace(",", ".");
  if (!clean) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return null;
  return Math.round(Number(clean) * 100);
}

export function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2);
}

export function computeStats(products: Product[], orders: Order[]): OwnerStats {
  return {
    total_products: products.length,
    active_products: products.filter((p) => p.active).length,
    low_stock: products.filter((p) => p.active && p.stock <= 3).length,
    total_orders: orders.length,
    new_orders: orders.filter((o) => o.status === "new").length,
    revenue_cents: orders.filter((o) => o.status !== "cancelled").reduce((sum, o) => sum + o.total_cents, 0),
  };
}

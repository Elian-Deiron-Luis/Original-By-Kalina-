import { useMemo, useState } from "preact/hooks";
import {
  formatDate,
  formatMoney,
  ORDER_STATUSES,
  statusLabel,
  type Order,
  type OrderStatus,
} from "../../../shared/types";
import { deleteOrder, setOrderStatus } from "../api";

interface OrdersPanelProps {
  ownerKey: string;
  orders: Order[];
  currencySymbol: string;
  onRefresh: () => Promise<void>;
}

type Filter = OrderStatus | "all";

export function OrdersPanel({ ownerKey, orders, currencySymbol, onRefresh }: OrdersPanelProps) {
  const [filter, setFilter] = useState<Filter>("all");
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [error, setError] = useState("");

  const counts = useMemo(() => {
    const result: Record<string, number> = { all: orders.length };
    for (const s of ORDER_STATUSES) result[s.id] = 0;
    for (const o of orders) result[o.status] = (result[o.status] ?? 0) + 1;
    return result;
  }, [orders]);

  const visible = useMemo(
    () => (filter === "all" ? orders : orders.filter((o) => o.status === filter)),
    [orders, filter],
  );

  async function changeStatus(order: Order, status: OrderStatus) {
    setError("");
    setUpdatingId(order.id);
    try {
      await setOrderStatus(ownerKey, order.id, status);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update the order.");
    } finally {
      setUpdatingId(null);
    }
  }

  async function removeOrder(order: Order) {
    const stockNote =
      order.status === "new" || order.status === "preparing"
        ? " The pieces go back to the shop."
        : "";
    const ok = window.confirm(`Delete order ${order.code}? This cannot be undone.${stockNote}`);
    if (!ok) return;
    setError("");
    setDeletingId(order.id);
    try {
      await deleteOrder(ownerKey, order.id);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete the order.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div class="stack">
      <div class="filter-row">
        <div class="chips">
          <button
            type="button"
            class={`chip${filter === "all" ? " is-active" : ""}`}
            onClick={() => setFilter("all")}
          >
            All <span>{counts.all}</span>
          </button>
          {ORDER_STATUSES.map((s) => (
            <button
              type="button"
              key={s.id}
              class={`chip${filter === s.id ? " is-active" : ""}`}
              onClick={() => setFilter(s.id)}
            >
              {s.label} <span>{counts[s.id] ?? 0}</span>
            </button>
          ))}
        </div>
      </div>

      {error && (
        <p class="alert alert-error" role="alert">
          {error}
        </p>
      )}

      {visible.length === 0 ? (
        <div class="empty-panel">
          <h3>{orders.length === 0 ? "No orders yet" : "No orders with this status"}</h3>
          <p>
            {orders.length === 0
              ? "When a customer sends an order from the catalog, it shows up here with their name, phone and items."
              : "Try another filter to see the other orders."}
          </p>
        </div>
      ) : (
        <div class="order-list">
          {visible.map((order) => (
            <article class="order-card" key={order.id}>
              <header class="order-head">
                <div>
                  <strong class="order-code">{order.code}</strong>
                  <span class="order-date">{formatDate(order.created_at)}</span>
                </div>
                <span class={`pill pill-${order.status}`}>{statusLabel(order.status)}</span>
              </header>
              <div class="order-body">
                <div class="order-customer">
                  <span class="eyebrow">Customer</span>
                  <strong>{order.customer_name}</strong>
                  <a href={`tel:${order.customer_phone}`}>{order.customer_phone}</a>
                  {order.customer_email && (
                    <a href={`mailto:${order.customer_email}`}>{order.customer_email}</a>
                  )}
                  {order.payment && (
                    <p class="order-note">
                      <span class="eyebrow">Payment</span>
                      {order.payment === "cash" ? "Cash in person" : "Card · BHD bank transfer"}
                    </p>
                  )}
                  {(order.meet_at || order.meet_place) && (
                    <p class="order-note">
                      <span class="eyebrow">Meet</span>
                      {[order.meet_at, order.meet_place].filter(Boolean).join(" · ")}
                    </p>
                  )}
                  {order.deliver_at && (
                    <p class="order-note">
                      <span class="eyebrow">Deliver</span>
                      {order.deliver_at}
                    </p>
                  )}
                  {order.note && (
                    <p class="order-note">
                      <span class="eyebrow">Note</span>
                      {order.note}
                    </p>
                  )}
                </div>
                <div class="order-items">
                  <span class="eyebrow">Items</span>
                  <ul>
                    {order.items.map((item) => (
                      <li key={item.id}>
                        <span>
                          {item.quantity} × {item.name}
                          {item.size ? ` · Size ${item.size}` : ""}
                          {item.color ? ` · Color ${item.color}` : ""}
                        </span>
                        <span>{formatMoney(item.unit_price_cents * item.quantity, currencySymbol)}</span>
                      </li>
                    ))}
                  </ul>
                  <div class="order-totals">
                    <span>
                      Subtotal {formatMoney(order.subtotal_cents, currencySymbol)} · Shipping{" "}
                      {order.shipping_cents === 0 ? "free" : formatMoney(order.shipping_cents, currencySymbol)}
                    </span>
                    <strong>{formatMoney(order.total_cents, currencySymbol)}</strong>
                  </div>
                </div>
              </div>
              <footer class="order-foot">
                <label class="status-select">
                  <span>Order status</span>
                  <select
                    value={order.status}
                    disabled={updatingId === order.id}
                    onChange={(event) =>
                      void changeStatus(order, (event.currentTarget as HTMLSelectElement).value as OrderStatus)
                    }
                  >
                    {ORDER_STATUSES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </label>
                {updatingId === order.id && <span class="muted-note">Saving...</span>}
                <button
                  type="button"
                  class="btn btn-small btn-danger"
                  disabled={deletingId === order.id || updatingId === order.id}
                  onClick={() => void removeOrder(order)}
                >
                  {deletingId === order.id ? "Deleting..." : "Delete order"}
                </button>
                {order.status === "cancelled" && (
                  <span class="muted-note">Stock was returned to the catalog.</span>
                )}
              </footer>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

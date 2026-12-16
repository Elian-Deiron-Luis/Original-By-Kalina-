import {
  formatDate,
  formatMoney,
  statusLabel,
  type Order,
  type Product,
  type StoreSettings,
} from "../../../shared/types";
import { IconBox, IconPlus, IconReceipt, IconStore } from "../components/Icons";
import { computeStats } from "../helpers";

interface DashboardProps {
  products: Product[];
  orders: Order[];
  settings: StoreSettings;
  onGoTo: (tab: "products" | "orders" | "storefront") => void;
}

export function Dashboard({ products, orders, settings, onGoTo }: DashboardProps) {
  const stats = computeStats(products, orders);
  const symbol = settings.currency_symbol;
  const recentOrders = orders.slice(0, 4);
  const lowStock = products
    .filter((p) => p.active && p.stock <= 3)
    .sort((a, b) => a.stock - b.stock);
  const hiddenCount = products.filter((p) => !p.active).length;

  return (
    <div class="stack">
      <section class="stat-grid" aria-label="Shop summary">
        <article class="stat-card">
          <span class="stat-icon">
            <IconBox />
          </span>
          <div>
            <span class="stat-label">Products</span>
            <strong>{stats.total_products}</strong>
            <small>
              {stats.active_products} visible · {hiddenCount} hidden
            </small>
          </div>
        </article>
        <article class="stat-card">
          <span class="stat-icon is-warn">
            <IconBox />
          </span>
          <div>
            <span class="stat-label">Low stock</span>
            <strong>{stats.low_stock}</strong>
            <small>3 units or less</small>
          </div>
        </article>
        <article class="stat-card">
          <span class="stat-icon is-accent">
            <IconReceipt />
          </span>
          <div>
            <span class="stat-label">Orders</span>
            <strong>{stats.total_orders}</strong>
            <small>{stats.new_orders} waiting to be confirmed</small>
          </div>
        </article>
        <article class="stat-card">
          <span class="stat-icon is-ok">
            <IconStore />
          </span>
          <div>
            <span class="stat-label">Revenue</span>
            <strong>{formatMoney(stats.revenue_cents, symbol)}</strong>
            <small>Cancelled orders not included</small>
          </div>
        </article>
      </section>

      <section class="quick-grid">
        <button type="button" class="quick-card" onClick={() => onGoTo("products")}>
          <span class="quick-icon">
            <IconPlus />
          </span>
          <span>
            <strong>Add or edit products</strong>
            <small>Change names, prices, photos, sizes and stock.</small>
          </span>
        </button>
        <button type="button" class="quick-card" onClick={() => onGoTo("storefront")}>
          <span class="quick-icon">
            <IconStore />
          </span>
          <span>
            <strong>Edit the customer storefront</strong>
            <small>Store name, tagline, banner, shipping and more.</small>
          </span>
        </button>
        <button type="button" class="quick-card" onClick={() => onGoTo("orders")}>
          <span class="quick-icon">
            <IconReceipt />
          </span>
          <span>
            <strong>See customer orders</strong>
            <small>{stats.new_orders} new {stats.new_orders === 1 ? "order" : "orders"} right now.</small>
          </span>
        </button>
      </section>

      <div class="dash-columns">
        <section class="panel-card">
          <div class="panel-head">
            <h2>Recent orders</h2>
            <button type="button" class="text-btn" onClick={() => onGoTo("orders")}>
              View all
            </button>
          </div>
          {recentOrders.length === 0 ? (
            <div class="empty-inline">
              <p>No orders yet.</p>
              <small>When a customer sends an order from the catalog it will appear here.</small>
            </div>
          ) : (
            <ul class="mini-orders">
              {recentOrders.map((order) => (
                <li key={order.id}>
                  <div>
                    <strong>{order.code}</strong>
                    <small>
                      {order.customer_name} · {formatDate(order.created_at)}
                    </small>
                  </div>
                  <div class="mini-order-right">
                    <span class={`pill pill-${order.status}`}>{statusLabel(order.status)}</span>
                    <strong>{formatMoney(order.total_cents, symbol)}</strong>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section class="panel-card">
          <div class="panel-head">
            <h2>Low stock watchlist</h2>
            <button type="button" class="text-btn" onClick={() => onGoTo("products")}>
              Edit stock
            </button>
          </div>
          {lowStock.length === 0 ? (
            <div class="empty-inline">
              <p>Stock looks healthy.</p>
              <small>No visible product has 3 units or less.</small>
            </div>
          ) : (
            <ul class="watch-list">
              {lowStock.map((p) => (
                <li key={p.id}>
                  <div>
                    <strong>{p.name}</strong>
                    <small>{formatMoney(p.price_cents, symbol)}</small>
                  </div>
                  <span class={`pill ${p.stock === 0 ? "pill-cancelled" : "pill-preparing"}`}>
                    {p.stock === 0 ? "Sold out" : `${p.stock} left`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section class="panel-card storefront-snapshot">
        <div class="panel-head">
          <h2>Live on the customer app</h2>
          <button type="button" class="text-btn" onClick={() => onGoTo("storefront")}>
            Edit storefront
          </button>
        </div>
        <div class="snapshot-body">
          <div>
            <span class="eyebrow">Store name</span>
            <strong>{settings.store_name}</strong>
          </div>
          <div>
            <span class="eyebrow">Tagline</span>
            <span>{settings.tagline || "—"}</span>
          </div>
          <div>
            <span class="eyebrow">Announcement bar</span>
            <span>{settings.announcement || "—"}</span>
          </div>
        </div>
      </section>
    </div>
  );
}

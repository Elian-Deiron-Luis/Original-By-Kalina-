import {
  getOrderCounts,
  sortOrdersNewestFirst,
  type Order,
  type OrderStatus,
} from '../shared/demo-data';
import { OrderList } from './order-list';

type OrdersPageProps = {
  orders: Order[];
};

const SUMMARY_ITEMS: { status: OrderStatus; label: string; hint: string }[] = [
  { status: 'new', label: 'New orders', hint: 'Fresh in the studio' },
  { status: 'packing', label: 'Packing', hint: 'Being prepared' },
  { status: 'shipped', label: 'Shipped', hint: 'On the way' },
  { status: 'delivered', label: 'Delivered', hint: 'Complete' },
];

export function OrdersPage({ orders }: OrdersPageProps) {
  const counts = getOrderCounts(orders);
  const sortedOrders = sortOrdersNewestFirst(orders);

  return (
    <div class="page-stack">
      <header class="page-header">
        <div>
          <p class="eyebrow">Orders · Demo data</p>
          <h1>Every order, in one place.</h1>
          <p class="dashboard-header__sub">
            A simple view of what customers have ordered. Status and checkout actions come next.
          </p>
        </div>
        <span class="panel__meta">{counts.all} orders</span>
      </header>

      <section class="order-summary-grid" aria-label="Order summary">
        {SUMMARY_ITEMS.map((item) => (
          <article class="order-summary-card" key={item.status}>
            <span class="order-summary-card__label">
              <span class={`status-dot status-dot--${item.status}`} aria-hidden="true" />
              {item.label}
            </span>
            <strong>{counts[item.status]}</strong>
            <p>{item.hint}</p>
          </article>
        ))}
      </section>

      <section class="panel" aria-labelledby="all-orders-title">
        <div class="panel__header">
          <div>
            <p class="eyebrow">Latest first</p>
            <h2 id="all-orders-title">All orders</h2>
          </div>
          <span class="panel__meta">Read-only for now</span>
        </div>

        <OrderList orders={sortedOrders} />
      </section>

      <footer class="dashboard-footer">
        <span>Original By Kalina · Owner studio</span>
        <span>Orders shown here are demo data</span>
      </footer>
    </div>
  );
}

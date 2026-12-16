import { useState } from 'preact/hooks';
import {
  getOrderCounts,
  sortOrdersNewestFirst,
  type Order,
  type OrderStatus,
  type Product,
} from '../shared/demo-data';
import { CheckIcon, CloseIcon, PlusIcon } from '../shared/icons';
import { OrderEditDialog } from './order-edit-dialog';
import { OrderList } from './order-list';

type OrdersPageProps = {
  orders: Order[];
  products: Product[];
  onSaveOrder: (order: Order, previous: Order | null) => void;
  onDeleteOrder: (order: Order) => void;
};

const SUMMARY_ITEMS: { status: OrderStatus; label: string; hint: string }[] = [
  { status: 'new', label: 'New orders', hint: 'Fresh in the studio' },
  { status: 'packing', label: 'Packing', hint: 'Being prepared' },
  { status: 'shipped', label: 'Shipped', hint: 'On the way' },
  { status: 'delivered', label: 'Delivered', hint: 'Complete' },
];

function nextOrderId(orders: Order[]): string {
  const highest = orders.reduce((top, order) => {
    const match = /^OBK-(\d+)$/.exec(order.id);
    return match ? Math.max(top, Number(match[1])) : top;
  }, 1048);
  return `OBK-${highest + 1}`;
}

export function OrdersPage({
  orders,
  products,
  onSaveOrder,
  onDeleteOrder,
}: OrdersPageProps) {
  const counts = getOrderCounts(orders);
  const sortedOrders = sortOrdersNewestFirst(orders);
  const [draft, setDraft] = useState<Order | null>(null);
  const [previous, setPrevious] = useState<Order | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [notice, setNotice] = useState('');

  function openNewOrder() {
    setNotice('');
    setIsNew(true);
    setPrevious(null);
    setDraft({
      id: nextOrderId(orders),
      customerName: '',
      placedAt: new Date().toISOString(),
      status: 'new',
      items: [],
      total: 0,
    });
  }

  function openOrder(order: Order) {
    setNotice('');
    setIsNew(false);
    setPrevious(order);
    setDraft({ ...order, items: order.items.map((item) => ({ ...item })) });
  }

  function closeDialog() {
    setDraft(null);
    setPrevious(null);
  }

  function handleSave(nextOrder: Order) {
    onSaveOrder(nextOrder, previous);
    closeDialog();
    setNotice(
      isNew
        ? `${nextOrder.id} created. Stock was updated.`
        : `${nextOrder.id} saved. Stock was updated.`,
    );
  }

  function handleDelete(order: Order) {
    onDeleteOrder(order);
    setNotice(`${order.id} deleted. Stock was returned.`);
  }

  return (
    <div class="page-stack">
      <header class="page-header">
        <div>
          <p class="eyebrow">Orders · Owner only</p>
          <h1>Every order, in one place.</h1>
          <p class="dashboard-header__sub">
            Create orders from the pieces you have in stock. Saving an order lowers stock and
            deleting one gives it back.
          </p>
        </div>
        <div class="header-actions">
          <span class="panel__meta">{counts.all} orders</span>
          <button type="button" class="button button--primary" onClick={openNewOrder}>
            <PlusIcon />
            New order
          </button>
        </div>
      </header>

      {notice && (
        <div class="notice" role="status">
          <CheckIcon />
          <span>{notice}</span>
          <button
            type="button"
            class="notice__close"
            onClick={() => setNotice('')}
            aria-label="Dismiss notice"
          >
            <CloseIcon />
          </button>
        </div>
      )}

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
          <span class="panel__meta">Saved in this browser</span>
        </div>

        <OrderList orders={sortedOrders} onEdit={openOrder} onDelete={handleDelete} />
      </section>

      {draft && (
        <OrderEditDialog
          order={draft}
          previous={previous}
          products={products}
          isNew={isNew}
          onSave={handleSave}
          onClose={closeDialog}
        />
      )}

      <footer class="dashboard-footer">
        <span>Original By Kalina · Owner studio</span>
        <span>Orders change your stock in this browser</span>
      </footer>
    </div>
  );
}

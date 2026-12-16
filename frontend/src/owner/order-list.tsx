import { useState } from 'preact/hooks';
import {
  ORDER_STATUS_LABELS,
  countOrderItems,
  formatMoney,
  formatOrderDate,
  type Order,
} from '../shared/demo-data';
import { TrashIcon } from '../shared/icons';

type OrderListProps = {
  orders: Order[];
  onEdit?: (order: Order) => void;
  onDelete?: (order: Order) => void;
};

export function OrderList({ orders, onEdit, onDelete }: OrderListProps) {
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  if (orders.length === 0) {
    return <p class="empty-state">No orders yet.</p>;
  }

  return (
    <ul class="order-list">
      {orders.map((order) => {
        const itemCount = countOrderItems(order);
        return (
          <li class="order-card" key={order.id}>
            <div class="order-card__main">
              <div class="order-card__top">
                <span class="order-id">{order.id}</span>
                <span class="order-date">{formatOrderDate(order.placedAt)}</span>
              </div>
              <strong class="order-customer">{order.customerName}</strong>
              <p class="order-items">
                {order.items.map((item) => `${item.name} × ${item.quantity}`).join(' · ')}
              </p>
            </div>

            <div class="order-card__side">
              <span class={`order-status order-status--${order.status}`}>
                {ORDER_STATUS_LABELS[order.status]}
              </span>
              <strong class="order-total">{formatMoney(order.total)}</strong>
              <span class="order-count">
                {itemCount} {itemCount === 1 ? 'item' : 'items'}
              </span>

              {(onEdit || onDelete) && (
                <div class="order-card__actions">
                  {onEdit && (
                    <button
                      type="button"
                      class="button button--outline button--small"
                      onClick={() => onEdit(order)}
                      aria-label={`Edit order ${order.id}`}
                    >
                      Edit
                    </button>
                  )}
                  {onDelete &&
                    (confirmingId === order.id ? (
                      <>
                        <button
                          type="button"
                          class="button button--danger button--small"
                          onClick={() => {
                            onDelete(order);
                            setConfirmingId(null);
                          }}
                          aria-label={`Confirm delete order ${order.id}`}
                        >
                          Delete?
                        </button>
                        <button
                          type="button"
                          class="button button--ghost button--small"
                          onClick={() => setConfirmingId(null)}
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        class="button button--ghost button--small"
                        onClick={() => setConfirmingId(order.id)}
                        aria-label={`Delete order ${order.id}`}
                      >
                        <TrashIcon />
                        Delete
                      </button>
                    ))}
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

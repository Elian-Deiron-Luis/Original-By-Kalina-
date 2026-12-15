import {
  ORDER_STATUS_LABELS,
  countOrderItems,
  formatMoney,
  formatOrderDate,
  type Order,
} from '../shared/demo-data';

export function OrderList({ orders }: { orders: Order[] }) {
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
            </div>
          </li>
        );
      })}
    </ul>
  );
}

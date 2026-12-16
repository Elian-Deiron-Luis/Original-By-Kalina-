import {
  CATEGORY_DETAILS,
  formatMoney,
  getCatalogSummary,
  sortOrdersNewestFirst,
  type Order,
  type Product,
} from '../shared/demo-data';
import {
  AlertIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  BagIcon,
  BoxIcon,
  TagIcon,
} from '../shared/icons';
import type { Session } from '../shared/storage';
import { OrderList } from './order-list';
import type { OwnerView } from './owner-shell';

type OverviewPageProps = {
  session: Session;
  products: Product[];
  orders: Order[];
  onNavigate: (view: OwnerView) => void;
};

function getGreeting(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function OverviewPage({ session, products, orders, onNavigate }: OverviewPageProps) {
  const { totalPieces, retailValue, publishedCount, lowStock, categories } =
    getCatalogSummary(products);
  const sortedOrders = sortOrdersNewestFirst(orders);
  const recentOrders = sortedOrders.slice(0, 3);
  const newOrdersCount = orders.filter((order) => order.status === 'new').length;

  const now = new Date();
  const greeting = getGreeting(now.getHours());
  const dateLabel = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(now);
  const firstName = session.user.name.trim().split(/\s+/)[0] || 'there';

  return (
    <>
      <header class="dashboard-header">
        <div>
          <p class="eyebrow">Overview · {dateLabel}</p>
          <h1>
            {greeting}, {firstName}.
          </h1>
          <p class="dashboard-header__sub">Here’s what’s happening in your shop today.</p>
        </div>

        <div class="header-actions">
          <span class="status-pill">
            <span class="status-dot" aria-hidden="true" />
            Demo mode
          </span>
          <a class="button button--primary" href="/" target="_blank" rel="noreferrer">
            Open customer app
            <ArrowUpRightIcon />
          </a>
        </div>
      </header>

      <section class="stats-grid stats-grid--four" aria-label="Shop summary">
        <article class="stat-card">
          <div class="stat-card__top">
            <span class="stat-card__label">Pieces in stock</span>
            <span class="stat-card__icon">
              <BoxIcon />
            </span>
          </div>
          <strong class="stat-card__value">{totalPieces}</strong>
          <p class="stat-card__note">
            {products.length} styles · {publishedCount} live in the shop
          </p>
        </article>

        <article class="stat-card">
          <div class="stat-card__top">
            <span class="stat-card__label">Retail value</span>
            <span class="stat-card__icon">
              <TagIcon />
            </span>
          </div>
          <strong class="stat-card__value">{formatMoney(retailValue)}</strong>
          <p class="stat-card__note">At today’s prices and current stock</p>
        </article>

        <article class="stat-card stat-card--warn">
          <div class="stat-card__top">
            <span class="stat-card__label">Low stock</span>
            <span class="stat-card__icon">
              <AlertIcon />
            </span>
          </div>
          <strong class="stat-card__value">{lowStock.length}</strong>
          <p class="stat-card__note">
            {lowStock.length === 0
              ? 'Everything is well stocked today'
              : 'A few favourites need a restock soon'}
          </p>
        </article>

        <article class="stat-card stat-card--orders">
          <div class="stat-card__top">
            <span class="stat-card__label">New orders</span>
            <span class="stat-card__icon">
              <BagIcon />
            </span>
          </div>
          <strong class="stat-card__value">{newOrdersCount}</strong>
          <p class="stat-card__note">of {orders.length} orders in total</p>
        </article>
      </section>

      <div class="dashboard-grid">
        <section class="panel collection-panel" id="collection" aria-labelledby="collection-title">
          <div class="panel__header">
            <div>
              <p class="eyebrow">The collection</p>
              <h2 id="collection-title">Three categories, one point of view.</h2>
            </div>
            <span class="panel__meta">{totalPieces} pieces</span>
          </div>

          <div class="category-grid">
            {categories.map((summary) => {
              const details = CATEGORY_DETAILS[summary.category];
              return (
                <article class="category-card" key={summary.category}>
                  <div class="category-card__media">
                    <img src={details.image} alt="" />
                    <span class="category-card__count">{summary.pieces} pcs</span>
                  </div>
                  <div class="category-card__body">
                    <div class="category-card__title-row">
                      <h3>{summary.category}</h3>
                      <span>{summary.styles} styles</span>
                    </div>
                    <p>{details.blurb}</p>
                    <div
                      class="meter"
                      role="progressbar"
                      aria-label={`${summary.category} share of stock`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={summary.share}
                    >
                      <span style={{ width: `${summary.share}%` }} />
                    </div>
                    <div class="category-card__foot">
                      <span>{summary.share}% of stock</span>
                      <span class={summary.lowCount > 0 ? 'category-card__low' : undefined}>
                        {summary.lowCount > 0 ? `${summary.lowCount} low` : 'Healthy'}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <aside class="panel low-stock-panel" aria-labelledby="low-stock-title">
          <div class="panel__header">
            <div>
              <p class="eyebrow">Heads up</p>
              <h2 id="low-stock-title">Running low</h2>
            </div>
            <span class="count-badge">{lowStock.length}</span>
          </div>

          {lowStock.length > 0 ? (
            <ul class="low-stock-list">
              {lowStock.map((product) => (
                <li key={product.id}>
                  <img src={product.image} alt="" />
                  <div>
                    <strong>{product.name}</strong>
                    <span>
                      {product.category} · <b class="low-count">{product.stock} left</b>
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p class="empty-state">Everything is well stocked today.</p>
          )}

          <p class="panel-note">
            Edit stock in Catalog to keep this list up to date. Customers never see these numbers.
          </p>
        </aside>
      </div>

      <section class="panel recent-orders-panel" aria-labelledby="recent-orders-title">
        <div class="panel__header">
          <div>
            <p class="eyebrow">Orders</p>
            <h2 id="recent-orders-title">Latest from customers</h2>
          </div>
          <button
            type="button"
            class="button button--ghost button--small"
            onClick={() => onNavigate('orders')}
          >
            View all orders
            <ArrowRightIcon />
          </button>
        </div>

        <OrderList orders={recentOrders} />
      </section>

      <footer class="dashboard-footer">
        <span>Original By Kalina · Owner studio</span>
        <span>Frontend demo · saved in this browser</span>
      </footer>
    </>
  );
}

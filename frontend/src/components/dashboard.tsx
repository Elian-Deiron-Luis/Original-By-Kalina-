import { useState } from 'preact/hooks';
import {
  CATEGORY_DETAILS,
  formatMoney,
  getCatalogSummary,
  type Product,
} from '../lib/demo';
import { loadCatalog, type Session } from '../lib/storage';
import { BrandMark } from './brand-mark';
import {
  AlertIcon,
  ArrowDownIcon,
  BagIcon,
  BoxIcon,
  GridIcon,
  HangerIcon,
  LogOutIcon,
  TagIcon,
} from './icons';

type DashboardProps = {
  session: Session;
  onSignOut: () => void;
};

function getGreeting(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

function isLowStock(product: Product): boolean {
  return product.stock <= product.lowStockAt;
}

export function Dashboard({ session, onSignOut }: DashboardProps) {
  const [products] = useState<Product[]>(() => loadCatalog());
  const { totalPieces, retailValue, lowStock, categories } = getCatalogSummary(products);

  const now = new Date();
  const greeting = getGreeting(now.getHours());
  const dateLabel = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(now);
  const firstName = session.user.name.trim().split(/\s+/)[0] || 'there';
  const initial = (session.user.name.trim().charAt(0) || 'K').toUpperCase();

  function scrollToCollection() {
    document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <div class="app-shell">
      <aside class="sidebar" aria-label="Studio navigation">
        <div class="sidebar__top">
          <BrandMark tone="light" />
          <span class="sidebar__tag">Studio</span>
        </div>

        <nav class="sidebar__nav" aria-label="Main">
          <span class="sidebar__label">Workspace</span>
          <a class="nav-item nav-item--active" href="#overview" aria-current="page">
            <GridIcon />
            Overview
          </a>
          <span class="nav-item nav-item--soon">
            <HangerIcon />
            Catalog
            <span class="soon-badge">Soon</span>
          </span>
          <span class="nav-item nav-item--soon">
            <BagIcon />
            Orders
            <span class="soon-badge">Soon</span>
          </span>
        </nav>

        <div class="sidebar__note">
          <span class="sidebar__label">Preview mode</span>
          <p>
            This first version runs only in your browser. Your sign-in and collection are saved on
            this device.
          </p>
        </div>

        <div class="sidebar__account">
          <span class="avatar" aria-hidden="true">
            {initial}
          </span>
          <div class="account-copy">
            <strong>{session.user.name}</strong>
            <span>{session.user.role}</span>
          </div>
          <button
            type="button"
            class="sign-out"
            onClick={onSignOut}
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOutIcon />
          </button>
        </div>
      </aside>

      <main class="dashboard" id="overview">
        <div class="dashboard__inner">
          <header class="dashboard-header">
            <div>
              <p class="eyebrow">Overview · {dateLabel}</p>
              <h1>
                {greeting}, {firstName}.
              </h1>
              <p class="dashboard-header__sub">
                Here’s the shape of your collection today — calm, clear and ready to grow.
              </p>
            </div>

            <div class="header-actions">
              <span class="status-pill">
                <span class="status-dot" aria-hidden="true" />
                Demo mode
              </span>
              <button type="button" class="button button--primary" onClick={scrollToCollection}>
                View collection
                <ArrowDownIcon />
              </button>
            </div>
          </header>

          <section class="stats-grid" aria-label="Collection summary">
            <article class="stat-card">
              <div class="stat-card__top">
                <span class="stat-card__label">Pieces in stock</span>
                <span class="stat-card__icon">
                  <BoxIcon />
                </span>
              </div>
              <strong class="stat-card__value">{totalPieces}</strong>
              <p class="stat-card__note">
                {products.length} styles across three categories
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
                Restock tools arrive in a later step. For now, this is your early warning list.
              </p>
            </aside>
          </div>

          <section class="panel catalog-panel" aria-labelledby="catalog-title">
            <div class="panel__header">
              <div>
                <p class="eyebrow">At a glance</p>
                <h2 id="catalog-title">Collection snapshot</h2>
              </div>
              <span class="panel__meta">Read-only preview</span>
            </div>

            <div class="table-wrap">
              <table class="catalog-table">
                <thead>
                  <tr>
                    <th scope="col">Piece</th>
                    <th scope="col">Category</th>
                    <th scope="col">Price</th>
                    <th scope="col">Stock</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((product) => {
                    const low = isLowStock(product);
                    return (
                      <tr key={product.id}>
                        <td>
                          <div class="product-cell">
                            <img src={product.image} alt="" />
                            <div class="product-cell__copy">
                              <strong>{product.name}</strong>
                              <span>{product.details}</span>
                              <span class="product-mobile-meta">
                                {product.category} · {product.stock} pcs
                              </span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span class="category-pill">{product.category}</span>
                        </td>
                        <td class="price-cell">{formatMoney(product.price)}</td>
                        <td class="stock-cell">{product.stock} pcs</td>
                        <td>
                          <span
                            class={`status-badge ${
                              low ? 'status-badge--low' : 'status-badge--ok'
                            }`}
                          >
                            {low ? 'Low stock' : 'In stock'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <footer class="dashboard-footer">
            <span>Original By Kalina</span>
            <span>Frontend demo · saved in this browser</span>
          </footer>
        </div>
      </main>
    </div>
  );
}

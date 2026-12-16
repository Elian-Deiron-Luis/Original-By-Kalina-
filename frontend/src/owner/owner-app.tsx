import { useEffect, useState } from 'preact/hooks';
import type { Order, Product, Storefront } from '../shared/demo-data';
import {
  clearSession,
  loadOrders,
  loadOwnerCatalog,
  loadOwnerStorefront,
  loadSession,
  ORDERS_STORAGE_KEY,
  OWNER_CATALOG_KEY,
  saveOrders,
  saveOwnerCatalog,
  saveOwnerStorefront,
  saveSession,
  type Session,
} from '../shared/storage';
import { CatalogPage } from './catalog-page';
import { LoginPage } from './login-page';
import { OrdersPage } from './orders-page';
import { OverviewPage } from './overview-page';
import { OwnerShell, type OwnerView } from './owner-shell';
import { StorefrontPage } from './storefront-page';

function getViewFromHash(): OwnerView {
  const hash = window.location.hash.replace(/^#/, '');
  return hash === 'orders' || hash === 'catalog' || hash === 'storefront' ? hash : 'overview';
}

export function OwnerApp() {
  const [session, setSession] = useState<Session | null>(() => loadSession());
  const [products, setProducts] = useState<Product[]>(() => loadOwnerCatalog());
  const [storefront, setStorefront] = useState<Storefront>(() => loadOwnerStorefront());
  const [orders, setOrders] = useState<Order[]>(() => loadOrders());
  const [view, setView] = useState<OwnerView>(() => getViewFromHash());

  useEffect(() => {
    const handleHashChange = () => setView(getViewFromHash());
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  useEffect(() => {
    // The customer app can place an order (and change stock) in another tab.
    const handleStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === ORDERS_STORAGE_KEY) {
        setOrders(loadOrders());
      }
      if (event.key === null || event.key === OWNER_CATALOG_KEY) {
        setProducts(loadOwnerCatalog());
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  function navigate(nextView: OwnerView) {
    setView(nextView);
    try {
      const nextUrl = `${window.location.pathname}${window.location.search}#${nextView}`;
      window.history.replaceState(null, '', nextUrl);
    } catch {
      // Updating the address is nice to have; navigation already works without it.
    }
  }

  function handleLogin(nextSession: Session) {
    saveSession(nextSession);
    setSession(nextSession);
    navigate('overview');
  }

  function handleSignOut() {
    clearSession();
    setSession(null);
  }

  function handleSaveProduct(updated: Product) {
    const exists = products.some((product) => product.id === updated.id);
    const nextProducts = exists
      ? products.map((product) => (product.id === updated.id ? updated : product))
      : [updated, ...products];
    setProducts(nextProducts);
    saveOwnerCatalog(nextProducts);
  }

  function handleDeleteProduct(product: Product) {
    const nextProducts = products.filter((item) => item.id !== product.id);
    setProducts(nextProducts);
    saveOwnerCatalog(nextProducts);
  }

  function unitsByProduct(order: Order | null): Map<string, number> {
    const units = new Map<string, number>();
    order?.items.forEach((item) => {
      units.set(item.productId, (units.get(item.productId) ?? 0) + item.quantity);
    });
    return units;
  }

  function applyOrderStock(nextOrder: Order, previousOrder: Order | null) {
    const before = unitsByProduct(previousOrder);
    const after = unitsByProduct(nextOrder);
    const nextProducts = products.map((product) => {
      const oldUnits = before.get(product.id) ?? 0;
      const newUnits = after.get(product.id) ?? 0;
      if (oldUnits === 0 && newUnits === 0) return product;
      return { ...product, stock: Math.max(0, product.stock + oldUnits - newUnits) };
    });
    setProducts(nextProducts);
    saveOwnerCatalog(nextProducts);
  }

  function handleSaveOrder(nextOrder: Order, previousOrder: Order | null) {
    applyOrderStock(nextOrder, previousOrder);
    const exists = orders.some((order) => order.id === nextOrder.id);
    const nextOrders = exists
      ? orders.map((order) => (order.id === nextOrder.id ? nextOrder : order))
      : [nextOrder, ...orders];
    setOrders(nextOrders);
    saveOrders(nextOrders);
  }

  function handleDeleteOrder(order: Order) {
    applyOrderStock(
      { ...order, items: [] },
      order,
    );
    const nextOrders = orders.filter((item) => item.id !== order.id);
    setOrders(nextOrders);
    saveOrders(nextOrders);
  }

  function handleSaveStorefront(nextStorefront: Storefront): boolean {
    if (!saveOwnerStorefront(nextStorefront)) return false;
    setStorefront(nextStorefront);
    return true;
  }

  if (!session) {
    return <LoginPage onLogin={handleLogin} />;
  }

  return (
    <OwnerShell
      session={session}
      view={view}
      onNavigate={navigate}
      onSignOut={handleSignOut}
    >
      {view === 'overview' && (
        <OverviewPage
          session={session}
          products={products}
          orders={orders}
          onNavigate={navigate}
        />
      )}
      {view === 'orders' && (
        <OrdersPage
          orders={orders}
          products={products}
          onSaveOrder={handleSaveOrder}
          onDeleteOrder={handleDeleteOrder}
        />
      )}
      {view === 'catalog' && (
        <CatalogPage
          products={products}
          onSaveProduct={handleSaveProduct}
          onDeleteProduct={handleDeleteProduct}
        />
      )}
      {view === 'storefront' && (
        <StorefrontPage storefront={storefront} onSave={handleSaveStorefront} />
      )}
    </OwnerShell>
  );
}

import { useEffect, useState } from 'preact/hooks';
import type { Order, Product, Storefront } from '../shared/demo-data';
import {
  clearSession,
  loadOrders,
  loadOwnerCatalog,
  loadOwnerStorefront,
  loadSession,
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
  const [orders] = useState<Order[]>(() => loadOrders());
  const [view, setView] = useState<OwnerView>(() => getViewFromHash());

  useEffect(() => {
    const handleHashChange = () => setView(getViewFromHash());
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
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
      {view === 'orders' && <OrdersPage orders={orders} />}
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

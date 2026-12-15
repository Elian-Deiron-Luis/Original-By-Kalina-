import type { ComponentChildren } from "preact";
import { useEffect, useState } from "preact/hooks";
import type { Order, Product, StoreSettings } from "../../shared/types";
import {
  ApiError,
  CATALOG_URL,
  clearSavedKey,
  fetchOwnerOrders,
  fetchOwnerProducts,
  fetchOwnerSettings,
  getSavedKey,
  IS_DEMO,
  ownerLogin,
  saveKey,
} from "./api";
import {
  IconBox,
  IconExternal,
  IconGrid,
  IconLogout,
  IconReceipt,
  IconRefresh,
  IconStore,
} from "./components/Icons";
import { LoginScreen } from "./LoginScreen";
import { Dashboard } from "./panels/Dashboard";
import { OrdersPanel } from "./panels/OrdersPanel";
import { ProductsPanel } from "./panels/ProductsPanel";
import { StorefrontPanel } from "./panels/StorefrontPanel";

type Tab = "overview" | "products" | "storefront" | "orders";
type Phase = "booting" | "login" | "ready";

const TITLES: Record<Tab, string> = {
  overview: "Overview",
  products: "Products",
  storefront: "Storefront",
  orders: "Orders",
};

async function loadAll(key: string): Promise<{ products: Product[]; settings: StoreSettings; orders: Order[] }> {
  const [products, settings, orders] = await Promise.all([
    fetchOwnerProducts(key),
    fetchOwnerSettings(key),
    fetchOwnerOrders(key),
  ]);
  return { products, settings, orders };
}

export function App() {
  const [phase, setPhase] = useState<Phase>("booting");
  const [ownerKey, setOwnerKey] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [tab, setTab] = useState<Tab>("overview");
  const [refreshing, setRefreshing] = useState(false);
  const [dataError, setDataError] = useState("");

  // On first load, reuse the saved passcode for this tab if it still works.
  useEffect(() => {
    let alive = true;
    async function boot() {
      const saved = getSavedKey();
      if (!saved) {
        if (alive) setPhase("login");
        return;
      }
      try {
        const data = await loadAll(saved);
        if (!alive) return;
        setOwnerKey(saved);
        setProducts(data.products);
        setSettings(data.settings);
        setOrders(data.orders);
        setPhase("ready");
      } catch {
        clearSavedKey();
        if (alive) setPhase("login");
      }
    }
    void boot();
    return () => {
      alive = false;
    };
  }, []);

  // Quiet auto-refresh so new customer orders show up without reloading.
  useEffect(() => {
    if (phase !== "ready" || !ownerKey) return;
    const timer = window.setInterval(async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const data = await loadAll(ownerKey);
        setProducts(data.products);
        setSettings(data.settings);
        setOrders(data.orders);
        setDataError("");
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          clearSavedKey();
          setOwnerKey("");
          setPhase("login");
        }
      }
    }, 15000);
    return () => window.clearInterval(timer);
  }, [phase, ownerKey]);

  async function handleLogin(password: string) {
    const key = await ownerLogin(password);
    const data = await loadAll(key);
    saveKey(key);
    setOwnerKey(key);
    setProducts(data.products);
    setSettings(data.settings);
    setOrders(data.orders);
    setDataError("");
    setTab("overview");
    setPhase("ready");
  }

  async function refresh() {
    if (!ownerKey) return;
    setRefreshing(true);
    try {
      const data = await loadAll(ownerKey);
      setProducts(data.products);
      setSettings(data.settings);
      setOrders(data.orders);
      setDataError("");
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        clearSavedKey();
        setOwnerKey("");
        setPhase("login");
        return;
      }
      setDataError(err instanceof Error ? err.message : "Could not refresh the data.");
    } finally {
      setRefreshing(false);
    }
  }

  function logout() {
    clearSavedKey();
    setOwnerKey("");
    setProducts([]);
    setOrders([]);
    setSettings(null);
    setTab("overview");
    setDataError("");
    setPhase("login");
  }

  if (phase === "booting") {
    return (
      <div class="boot-screen">
        <span class="spinner" aria-hidden="true" />
        <p>Opening your studio...</p>
      </div>
    );
  }

  if (phase === "login") {
    return <LoginScreen onLogin={handleLogin} />;
  }

  if (!settings) return null;

  const newOrders = orders.filter((o) => o.status === "new").length;
  const tabs: { id: Tab; label: string; icon: ComponentChildren }[] = [
    { id: "overview", label: "Overview", icon: <IconGrid /> },
    { id: "products", label: "Products", icon: <IconBox /> },
    { id: "storefront", label: "Storefront", icon: <IconStore /> },
    { id: "orders", label: "Orders", icon: <IconReceipt /> },
  ];

  return (
    <div class="owner-shell">
      <aside class="sidebar">
        <div class="side-brand">
          <span class="brand-mark">{settings.store_name.trim().charAt(0).toUpperCase() || "K"}</span>
          <div>
            <strong>{settings.store_name}</strong>
            <small>Owner studio</small>
          </div>
        </div>

        <nav class="side-nav" aria-label="Owner sections">
          {tabs.map((item) => (
            <button
              type="button"
              key={item.id}
              class={`nav-item${tab === item.id ? " is-active" : ""}`}
              aria-current={tab === item.id ? "page" : undefined}
              onClick={() => setTab(item.id)}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.id === "orders" && newOrders > 0 && <span class="nav-badge">{newOrders}</span>}
            </button>
          ))}
        </nav>

        <div class="side-foot">
          {IS_DEMO && <span class="side-demo">Demo mode · localStorage</span>}
          <a class="side-link" href={CATALOG_URL} target="_blank" rel="noreferrer">
            <IconExternal size={16} /> Open customer app
          </a>
          <button type="button" class="side-link side-logout" onClick={logout}>
            <IconLogout size={16} /> Log out
          </button>
        </div>
      </aside>

      <main class="owner-main">
        <header class="owner-topbar">
          <div>
            <span class="eyebrow">Owner app</span>
            <h1>{TITLES[tab]}</h1>
          </div>
          <div class="topbar-actions">
            <span class="live-note">Live · refreshes every 15s</span>
            <button type="button" class="btn btn-ghost btn-small" onClick={() => void refresh()} disabled={refreshing}>
              <IconRefresh size={16} /> {refreshing ? "Refreshing..." : "Refresh"}
            </button>
          </div>
        </header>

        {dataError && (
          <div class="alert alert-error alert-row" role="alert">
            <span>{dataError}</span>
            <button type="button" class="text-btn" onClick={() => void refresh()}>
              Try again
            </button>
          </div>
        )}

        {tab === "overview" && (
          <Dashboard products={products} orders={orders} settings={settings} onGoTo={setTab} />
        )}
        {tab === "products" && (
          <ProductsPanel
            ownerKey={ownerKey}
            products={products}
            currencySymbol={settings.currency_symbol}
            onRefresh={refresh}
          />
        )}
        {tab === "storefront" && (
          <StorefrontPanel ownerKey={ownerKey} settings={settings} onRefresh={refresh} />
        )}
        {tab === "orders" && (
          <OrdersPanel
            ownerKey={ownerKey}
            orders={orders}
            currencySymbol={settings.currency_symbol}
            onRefresh={refresh}
          />
        )}
      </main>
    </div>
  );
}

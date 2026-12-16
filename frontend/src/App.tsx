import { useCallback, useEffect, useMemo, useRef, useState } from "preact/hooks";
import {
  CATEGORIES,
  formatMoney,
  type CartLine,
  type Category,
  type Order,
  type Product,
  type StoreSettings,
} from "../../shared/types";
import { assetUrl, fetchProducts, fetchSettings } from "./api";
import { averageColor, wallpaperTint } from "./contrast";
import { fillContent, parseContent, splitLines } from "../../shared/content";
import { CartDrawer } from "./components/CartDrawer";
import { Header } from "./components/Header";
import { IconSearch } from "./components/Icons";
import { ProductCard } from "./components/ProductCard";

const CART_KEY = "obk_cart_v1";

function loadCart(): CartLine[] {
  try {
    const raw = localStorage.getItem(CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (line): line is CartLine =>
        line &&
        typeof line.productId === "number" &&
        typeof line.size === "string" &&
        typeof line.quantity === "number" &&
        line.quantity > 0,
    );
  } catch {
    return [];
  }
}

export function App() {
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState<Category | "all">("all");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartLine[]>(() => loadCart());
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState("");
  const toastTimer = useRef<number | null>(null);
  const [wallpaperPortrait, setWallpaperPortrait] = useState(false);
  const [wallpaperTintStyle, setWallpaperTintStyle] = useState<{
    wash: string;
    surface: string;
  } | null>(null);

  const load = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoading(true);
    try {
      const [nextSettings, nextProducts] = await Promise.all([fetchSettings(), fetchProducts()]);
      setSettings(nextSettings);
      setProducts(nextProducts);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load the catalog.");
    } finally {
      if (showSpinner) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(true);
  }, [load]);

  // Pick up owner changes when the customer comes back to the tab, and every 20s.
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") void load();
    };
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    const timer = window.setInterval(refresh, 20000);
    return () => {
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
      window.clearInterval(timer);
    };
  }, [load]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      /* storage can be full or blocked; the cart still works in memory */
    }
  }, [cart]);

  const wallpaperType = settings?.wallpaper_type ?? "";
  const wallpaperUrl = settings?.wallpaper_url ? assetUrl(settings.wallpaper_url) : "";

  // Read the wallpaper so the page can pick a contrasting background.
  useEffect(() => {
    if (wallpaperType !== "image" || !wallpaperUrl) {
      setWallpaperPortrait(false);
      if (wallpaperType !== "video") setWallpaperTintStyle(null);
      return;
    }

    let cancelled = false;
    const image = new Image();
    // The API is on another port, so ask for CORS before reading its pixels.
    image.crossOrigin = "anonymous";
    image.onload = () => {
      if (cancelled) return;
      setWallpaperPortrait(image.naturalHeight > image.naturalWidth);
      const color = averageColor(image, image.naturalWidth, image.naturalHeight);
      setWallpaperTintStyle(color ? wallpaperTint(color) : null);
    };
    image.onerror = () => {
      if (cancelled) return;
      setWallpaperPortrait(false);
      setWallpaperTintStyle(null);
    };
    image.src = wallpaperUrl;

    return () => {
      cancelled = true;
    };
  }, [wallpaperType, wallpaperUrl]);

  function handleWallpaperVideoMetadata(event: Event) {
    const video = event.currentTarget as HTMLVideoElement;
    setWallpaperPortrait(video.videoHeight > video.videoWidth);
  }

  function handleWallpaperVideoFrame(event: Event) {
    const video = event.currentTarget as HTMLVideoElement;
    const color = averageColor(video, video.videoWidth, video.videoHeight);
    setWallpaperTintStyle(color ? wallpaperTint(color) : null);
  }

  function showToast(message: string) {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 2000);
  }

  function addToCart(product: Product, size: string) {
    const existing = cart.find((line) => line.productId === product.id && line.size === size);
    const inCart = existing?.quantity ?? 0;
    if (inCart + 1 > product.stock) {
      showToast(product.stock <= 0 ? "This piece is sold out" : `Only ${product.stock} in stock`);
      return;
    }
    if (existing) {
      setCart((prev) =>
        prev.map((line) =>
          line === existing ? { ...line, quantity: line.quantity + 1, priceCents: product.price_cents } : line,
        ),
      );
    } else {
      setCart((prev) => [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          size,
          priceCents: product.price_cents,
          imageUrl: product.image_url,
          quantity: 1,
        },
      ]);
    }
    showToast(`${product.name} added to cart`);
  }

  function setQuantity(productId: number, size: string, quantity: number) {
    if (quantity <= 0) {
      removeLine(productId, size);
      return;
    }
    setCart((prev) =>
      prev.map((line) =>
        line.productId === productId && line.size === size ? { ...line, quantity } : line,
      ),
    );
  }

  function removeLine(productId: number, size: string) {
    setCart((prev) => prev.filter((line) => !(line.productId === productId && line.size === size)));
  }

  function handleOrderPlaced(_order: Order) {
    setCart([]);
    void load();
  }

  const visibleProducts = useMemo(() => {
    if (!settings) return [];
    return products.filter((p) => settings.show_out_of_stock || p.stock > 0);
  }, [products, settings]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: visibleProducts.length };
    for (const c of CATEGORIES) counts[c.id] = 0;
    for (const p of visibleProducts) counts[p.category] = (counts[p.category] ?? 0) + 1;
    return counts;
  }, [visibleProducts]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return visibleProducts.filter((p) => {
      if (category !== "all" && p.category !== category) return false;
      if (!term) return true;
      return (
        p.name.toLowerCase().includes(term) ||
        p.description.toLowerCase().includes(term) ||
        p.colors.some((c) => c.toLowerCase().includes(term)) ||
        p.category.toLowerCase().includes(term)
      );
    });
  }, [visibleProducts, category, search]);

  const cartCount = cart.reduce((sum, line) => sum + line.quantity, 0);
  const heroProduct = products.find((p) => p.featured && p.active && p.stock > 0) ?? products[0];

  if (loading && !settings) {
    return (
      <div class="page">
        <div class="center-state">
          <span class="spinner" aria-hidden="true" />
          <p>Opening the catalog...</p>
        </div>
      </div>
    );
  }

  if (error && !settings) {
    return (
      <div class="page">
        <div class="center-state">
          <span class="state-mark">!</span>
          <h1>We could not open the shop</h1>
          <p>{error}</p>
          <button type="button" class="btn btn-primary" onClick={() => void load(true)}>
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (!settings) return null;

  const content = parseContent(settings.content_json);
  const contentValues = { store: settings.store_name, year: String(new Date().getFullYear()) };
  const heroImage = settings.hero_image_url
    ? assetUrl(settings.hero_image_url)
    : heroProduct?.image_url;

  const hasVideoWallpaper = wallpaperType === "video" && Boolean(wallpaperUrl);
  const hasImageWallpaper = wallpaperType === "image" && Boolean(wallpaperUrl);
  const hasWallpaper = hasVideoWallpaper || hasImageWallpaper;
  const pageStyle: Record<string, string> = {};
  if (wallpaperTintStyle) {
    pageStyle["--shop-wash"] = wallpaperTintStyle.wash;
    pageStyle["--shop-surface"] = wallpaperTintStyle.surface;
  }
  if (hasImageWallpaper) {
    const wash = wallpaperTintStyle?.wash ?? "rgba(247, 242, 234, 0.74)";
    pageStyle.backgroundImage = `linear-gradient(${wash}, ${wash}), url("${wallpaperUrl}")`;
  }

  return (
    <div
      class={`page${hasWallpaper ? " page--wallpaper" : ""}${
        hasVideoWallpaper ? " page--wallpaper-video" : ""
      }${hasWallpaper && wallpaperPortrait ? " page--wallpaper-vertical" : ""}`}
      style={pageStyle}
    >
      {hasVideoWallpaper && (
        <div class="page-wallpaper-layer">
          <video
            class="page-wallpaper-video"
            src={wallpaperUrl}
            autoPlay
            loop
            muted
            playsInline
            crossOrigin="anonymous"
            aria-hidden="true"
            onLoadedMetadata={handleWallpaperVideoMetadata}
            onLoadedData={handleWallpaperVideoFrame}
          />
        </div>
      )}
      <Header settings={settings} cartCount={cartCount} onCartClick={() => setCartOpen(true)} />

      <main>
        <section class="hero">
          <div class="hero-copy">
            <span class="eyebrow">
              {fillContent(content.hero_eyebrow, contentValues)}
            </span>
            <h1>{settings.tagline || "Clothes with personality, made to be worn every day."}</h1>
            <p class="hero-text">{content.hero_text}</p>
            <div class="hero-actions">
              <a class="btn btn-primary" href="#catalog">
                {content.hero_cta_primary}
              </a>
              <a class="btn btn-ghost" href="#contact">
                {content.hero_cta_secondary}
              </a>
            </div>
            <ul class="hero-points">
              {splitLines(content.hero_points).map((point, index) => (
                <li key={index}>{fillContent(point, contentValues)}</li>
              ))}
            </ul>
          </div>
          <div class="hero-art" aria-hidden="true">
            <div class="hero-blob" />
            {heroProduct || heroImage ? (
              <div class="hero-card">
                <img
                  src={heroImage || "/products/tshirt-1.svg"}
                  alt=""
                  onError={(event) => {
                    const img = event.currentTarget as HTMLImageElement;
                    if (!img.dataset.fallback) {
                      img.dataset.fallback = "1";
                      img.src = heroProduct
                        ? `/products/${heroProduct.category}-1.svg`
                        : "/products/tshirt-1.svg";
                    }
                  }}
                />
                {heroProduct && (
                  <div class="hero-card-info">
                    <span>{heroProduct.name}</span>
                    <strong>{formatMoney(heroProduct.price_cents, settings.currency_symbol)}</strong>
                  </div>
                )}
              </div>
            ) : (
              <div class="hero-monogram">K</div>
            )}
            <span class="hero-sticker">{content.hero_sticker}</span>
          </div>
        </section>

        <section class="catalog" id="catalog">
          <div class="section-head">
            <div>
              <span class="eyebrow">{content.collection_eyebrow}</span>
              <h2>{content.collection_title}</h2>
            </div>
            <p class="section-count">
              {visibleProducts.length} {visibleProducts.length === 1 ? "piece" : "pieces"} available
            </p>
          </div>

          <div class="catalog-tools">
            <div class="chips" role="tablist" aria-label="Filter by category">
              <button
                type="button"
                role="tab"
                aria-selected={category === "all"}
                class={`chip${category === "all" ? " is-active" : ""}`}
                onClick={() => setCategory("all")}
              >
                All <span>{categoryCounts.all}</span>
              </button>
              {CATEGORIES.map((c) => (
                <button
                  type="button"
                  role="tab"
                  key={c.id}
                  aria-selected={category === c.id}
                  class={`chip${category === c.id ? " is-active" : ""}`}
                  onClick={() => setCategory(c.id)}
                >
                  {c.label} <span>{categoryCounts[c.id] ?? 0}</span>
                </button>
              ))}
            </div>
            <label class="search-box">
              <IconSearch size={18} />
              <span class="sr-only">Search products</span>
              <input
                type="search"
                value={search}
                placeholder={content.search_placeholder}
                onInput={(e) => setSearch((e.currentTarget as HTMLInputElement).value)}
              />
            </label>
          </div>

          {filtered.length === 0 ? (
            <div class="empty-catalog">
              <h3>No pieces match your search</h3>
              <p>Try another category or clear the search.</p>
              <button
                type="button"
                class="btn btn-ghost"
                onClick={() => {
                  setCategory("all");
                  setSearch("");
                }}
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div class="product-grid">
              {filtered.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  currencySymbol={settings.currency_symbol}
                  onAdd={addToCart}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      <footer class="site-footer" id="contact">
        <div class="footer-grid">
          <div>
            <span class="brand-mark">{settings.store_name.trim().charAt(0).toUpperCase() || "K"}</span>
            <h3>{settings.store_name}</h3>
            <p>{settings.tagline}</p>
          </div>
          <div>
            <h4>{content.footer_questions}</h4>
            {settings.contact_phone && (
              <p>
                Phone or WhatsApp: <a href={`tel:${settings.contact_phone}`}>{settings.contact_phone}</a>
              </p>
            )}
            {settings.instagram && (
              <p>
                Instagram: <strong>{settings.instagram}</strong>
              </p>
            )}
            <p class="footer-note">{content.footer_note}</p>
          </div>
          <div>
            <h4>{content.footer_how_to}</h4>
            <ol class="steps">
              {splitLines(content.footer_steps).map((step, index) => (
                <li key={index}>{step}</li>
              ))}
            </ol>
          </div>
        </div>
        <div class="footer-bottom">{fillContent(content.footer_credit, contentValues)}</div>
      </footer>

      <CartDrawer
        open={cartOpen}
        cart={cart}
        products={products}
        settings={settings}
        onClose={() => setCartOpen(false)}
        onSetQuantity={setQuantity}
        onRemove={removeLine}
        onOrderPlaced={handleOrderPlaced}
      />

      {toast && (
        <div class="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}

import type { JSX } from 'preact';
import { useCallback, useEffect, useMemo, useState } from 'preact/hooks';
import {
  CATEGORY_ORDER,
  DEFAULT_STOREFRONT,
  ORDER_STATUS_LABELS,
  formatMoney,
  formatOrderDate,
  sortOrdersNewestFirst,
  type Category,
  type Order,
  type Product,
  type Storefront,
} from '../shared/demo-data';
import { BrandMark } from '../shared/brand-mark';
import { ArrowDownIcon, BellIcon, SparkleIcon } from '../shared/icons';
import { averageColor, wallpaperTint, type Rgb } from '../shared/contrast';
import {
  deleteCustomerOrder,
  loadCustomerOrders,
  loadShop,
  placeCustomerOrder,
  updateCustomerOrder,
  type CustomerOrderEdit,
} from './store';
import { PurchaseDialog, type PlaceOrderInput } from './purchase-dialog';
import { OrderEditDialog } from './order-edit-dialog';

type Filter = 'All' | Category;

type WallpaperTint = { wash: string; surface: string };

const FILTERS: Filter[] = ['All', ...CATEGORY_ORDER];
const DEFAULT_WASH = 'rgba(247, 242, 234, 0.74)';
const DEFAULT_HERO_MAIN = '/images/folded-shirts.jpg';
const DEFAULT_HERO_SMALL = '/images/atelier-rack.jpg';
const DAY_MS = 24 * 60 * 60 * 1000;

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

function dayDifference(value: string): number {
  const day = startOfDay(new Date(`${value.slice(0, 10)}T12:00:00`));
  return Math.round((day - startOfDay(new Date())) / DAY_MS);
}

function deliveryLabel(value: string): string {
  const diff = dayDifference(value);
  if (diff === 0) return 'today';
  if (diff === 1) return 'tomorrow';
  if (diff > 1) return `in ${diff} days`;
  if (diff === -1) return 'yesterday';
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(
    new Date(`${value.slice(0, 10)}T12:00:00`),
  );
}

function isDeliverySoon(value: string | undefined): boolean {
  if (!value) return false;
  const diff = dayDifference(value);
  return diff >= 0 && diff <= 2;
}

function whatsappHref(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (!digits) return '';
  return `https://wa.me/${digits.length === 10 ? `1${digits}` : digits}`;
}

function instagramHref(handle: string): string {
  const clean = handle
    .replace(/^@/, '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._]/g, '');
  return clean ? `https://instagram.com/${clean}` : '';
}

function tintFrom(color: Rgb | null): WallpaperTint | null {
  return color ? wallpaperTint(color) : null;
}

function shopStyle(wallpaper: string, tint: WallpaperTint | null): JSX.CSSProperties {
  const style: Record<string, string> = {};
  if (tint) {
    style['--shop-wash'] = tint.wash;
    style['--shop-surface'] = tint.surface;
  }
  if (wallpaper) {
    const wash = tint?.wash ?? DEFAULT_WASH;
    style.backgroundImage = `linear-gradient(${wash}, ${wash}), url("${wallpaper}")`;
  }
  return style as JSX.CSSProperties;
}

function ProductCard({
  product,
  onBuy,
}: {
  product: Product;
  onBuy: (product: Product) => void;
}) {
  const soldOut = product.stock <= 0;
  const lowStock = !soldOut && product.stock <= product.lowStockAt;

  return (
    <article class="product-card">
      <button
        type="button"
        class="product-card__media"
        onClick={() => onBuy(product)}
        disabled={soldOut}
        aria-label={soldOut ? `${product.name} is sold out` : `Buy ${product.name}`}
      >
        <img src={product.image} alt={product.name} />
        {soldOut && <span class="product-card__badge">Sold out</span>}
        {lowStock && <span class="product-card__badge">Only {product.stock} left</span>}
      </button>
      <div class="product-card__body">
        <div class="product-card__meta">
          <span>{product.category}</span>
          <strong>{formatMoney(product.price)}</strong>
        </div>
        <h3>{product.name}</h3>
        <p>{product.details}</p>
      </div>
    </article>
  );
}

export function CustomerApp({ email = '' }: { email?: string }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [storefront, setStorefront] = useState<Storefront>(DEFAULT_STOREFRONT);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [videoPortrait, setVideoPortrait] = useState(false);
  const [imagePortrait, setImagePortrait] = useState(false);
  const [wallpaperTint, setWallpaperTint] = useState<WallpaperTint | null>(null);
  const [purchaseProduct, setPurchaseProduct] = useState<Product | null>(null);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [deletingOrderId, setDeletingOrderId] = useState<string | null>(null);
  const [ordersError, setOrdersError] = useState('');
  const [filter, setFilter] = useState<Filter>('All');

  const reload = useCallback(async () => {
    try {
      const shop = await loadShop();
      setProducts(shop.products);
      setStorefront(shop.storefront);
      setOrders(await loadCustomerOrders(email));
      setLoadError('');
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Could not load the catalog.');
    } finally {
      setLoading(false);
    }
  }, [email]);

  useEffect(() => {
    void reload();
  }, [reload]);

  // Pick up owner changes when the customer comes back to the tab, and every 20s.
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === 'visible') void reload();
    };
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    const timer = window.setInterval(refresh, 20000);
    return () => {
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
      window.clearInterval(timer);
    };
  }, [reload]);

  useEffect(() => {
    if (storefront.wallpaperType !== 'video' || !storefront.wallpaper) {
      setVideoUrl('');
      setVideoPortrait(false);
      return;
    }

    setVideoPortrait(false);
    setWallpaperTint(null);
    setVideoUrl(storefront.wallpaper);
  }, [storefront.wallpaperType, storefront.wallpaper, storefront.wallpaperVersion]);

  useEffect(() => {
    if (storefront.wallpaperType !== 'image' || !storefront.wallpaper) {
      setImagePortrait(false);
      return;
    }

    let cancelled = false;
    const image = new Image();
    // The API runs on another port, so ask for CORS before reading its pixels.
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      if (cancelled) return;
      setImagePortrait(image.naturalHeight > image.naturalWidth);
      setWallpaperTint(tintFrom(averageColor(image, image.naturalWidth, image.naturalHeight)));
    };
    image.onerror = () => {
      if (cancelled) return;
      setImagePortrait(false);
      setWallpaperTint(null);
    };
    image.src = storefront.wallpaper;

    return () => {
      cancelled = true;
    };
  }, [storefront.wallpaperType, storefront.wallpaper]);

  function handleVideoMetadata(event: JSX.TargetedEvent<HTMLVideoElement, Event>) {
    const video = event.currentTarget;
    setVideoPortrait(video.videoHeight > video.videoWidth);
  }

  function handleVideoFrame(event: JSX.TargetedEvent<HTMLVideoElement, Event>) {
    const video = event.currentTarget;
    setWallpaperTint(tintFrom(averageColor(video, video.videoWidth, video.videoHeight)));
  }

  const visibleProducts = useMemo(
    () => products.filter((product) => product.published),
    [products],
  );

  const filteredProducts =
    filter === 'All'
      ? visibleProducts
      : visibleProducts.filter((product) => product.category === filter);

  const countFor = (item: Filter) =>
    item === 'All'
      ? visibleProducts.length
      : visibleProducts.filter((product) => product.category === item).length;

  function scrollToCollection() {
    document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function showCategory(category: Category) {
    setFilter(category);
    scrollToCollection();
  }

  function handleAnchorClick(event: JSX.TargetedEvent<HTMLAnchorElement, Event>) {
    event.preventDefault();
    scrollToCollection();
  }

  const hasVideoWallpaper = storefront.wallpaperType === 'video' && videoUrl !== '';
  const hasImageWallpaper = storefront.wallpaperType === 'image' && storefront.wallpaper !== '';
  const hasPortraitWallpaper =
    (hasVideoWallpaper && videoPortrait) || (hasImageWallpaper && imagePortrait);

  const copy = storefront.copy;
  const heroImages = storefront.heroImages;
  const heroMain = heroImages[0] || DEFAULT_HERO_MAIN;
  const heroSmall = heroImages[1] || DEFAULT_HERO_SMALL;
  const heroGallery = heroImages.slice(2);
  const heroNote = copy.heroNote.replace('{count}', String(visibleProducts.length));

  const myOrders = useMemo(
    () =>
      email
        ? sortOrdersNewestFirst(
            orders.filter(
              (order) => order.customerEmail?.toLowerCase() === email.toLowerCase(),
            ),
          )
        : [],
    [orders, email],
  );
  const soonOrders = myOrders.filter((order) => isDeliverySoon(order.deliverAt));

  async function handlePlaceOrder(input: PlaceOrderInput): Promise<Order | null> {
    if (!purchaseProduct) return null;
    const order = await placeCustomerOrder({
      productId: purchaseProduct.id,
      quantity: input.quantity,
      payment: input.payment,
      email: email || 'guest@originalbykalina.demo',
      customerName: input.customerName,
      meetDate: input.payment === 'cash' ? input.meetDate : undefined,
      meetPlace: input.payment === 'cash' ? input.meetPlace : undefined,
    });
    if (order) await reload();
    return order;
  }

  async function handleUpdateOrder(edit: CustomerOrderEdit): Promise<Order | null> {
    if (!editingOrder) return null;
    const updated = await updateCustomerOrder(editingOrder, email, edit);
    if (updated) await reload();
    return updated;
  }

  async function handleDeleteOrder(order: Order) {
    const ok = window.confirm(
      `Delete order ${order.id}? This cannot be undone and the pieces go back to the shop.`,
    );
    if (!ok) return;
    setOrdersError('');
    setDeletingOrderId(order.id);
    try {
      await deleteCustomerOrder(order, email);
      await reload();
    } catch (err) {
      setOrdersError(err instanceof Error ? err.message : 'Could not delete the order.');
    } finally {
      setDeletingOrderId(null);
    }
  }

  if (loading) {
    return (
      <div class="shop-login">
        <div class="shop-login__card">
          <BrandMark />
          <p class="eyebrow">Original By Kalina · Customer app</p>
          <h1>Opening the catalog...</h1>
        </div>
      </div>
    );
  }

  if (loadError && products.length === 0) {
    return (
      <div class="shop-login">
        <div class="shop-login__card">
          <BrandMark />
          <p class="eyebrow">Original By Kalina · Customer app</p>
          <h1>We could not open the shop.</h1>
          <p class="shop-login__error" role="alert">
            {loadError}
          </p>
          <button
            type="button"
            class="button button--primary button--block"
            onClick={() => {
              setLoading(true);
              void reload();
            }}
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      class={`shop ${
        hasVideoWallpaper
          ? 'shop--wallpaper shop--wallpaper-video'
          : hasImageWallpaper
            ? 'shop--wallpaper'
            : ''
      } ${hasPortraitWallpaper ? 'shop--wallpaper-vertical' : ''}`}
      style={shopStyle(hasImageWallpaper ? storefront.wallpaper : '', wallpaperTint)}
    >
      {hasVideoWallpaper && (
        <div class="shop-wallpaper-layer">
          <video
            class="shop-wallpaper-video"
            src={videoUrl}
            autoPlay
            loop
            muted
            playsInline
            crossOrigin="anonymous"
            aria-hidden="true"
            ref={(element) => {
              if (element) element.muted = true;
            }}
            onLoadedMetadata={handleVideoMetadata}
            onLoadedData={handleVideoFrame}
          />
        </div>
      )}
      {copy.announcement && (
        <div class="shop-announcement">
          <span>{copy.announcement}</span>
        </div>
      )}

      {soonOrders.length > 0 && (
        <div class="shop-reminder" role="status">
          <BellIcon />
          <span>
            {soonOrders.length === 1
              ? `Order ${soonOrders[0].id} arrives ${deliveryLabel(soonOrders[0].deliverAt!)}.`
              : `${soonOrders.length} orders arrive soon. Check My orders below.`}
          </span>
        </div>
      )}

      <header class="shop-header">
        <div class="shop-header__inner">
          <BrandMark logo={storefront.logo} />
          <nav class="shop-nav" aria-label="Catalog categories">
            {CATEGORY_ORDER.map((category) => (
              <a
                key={category}
                href="#collection"
                onClick={(event) => {
                  event.preventDefault();
                  showCategory(category);
                }}
              >
                {category}
              </a>
            ))}
          </nav>
          <a class="shop-header__cta" href="#collection" onClick={handleAnchorClick}>
            {copy.headerCta}
            <ArrowDownIcon />
          </a>
        </div>
      </header>

      <main>
        <section class="shop-hero" aria-labelledby="shop-hero-title">
          <div class="shop-hero__copy">
            <p class="eyebrow">{copy.heroEyebrow}</p>
            <h1 id="shop-hero-title">{copy.heroTitle}</h1>
            <p class="shop-hero__lead">{copy.heroLead}</p>
            <div class="shop-hero__actions">
              <a class="button button--primary" href="#collection" onClick={handleAnchorClick}>
                {copy.heroCta}
                <ArrowDownIcon />
              </a>
              <span class="shop-hero__note">
                <SparkleIcon />
                {heroNote}
              </span>
            </div>
          </div>

          <div class="shop-hero__visual">
            <figure class="shop-hero__main">
              <img
                src={heroMain}
                alt={
                  heroMain === DEFAULT_HERO_MAIN
                    ? 'Folded collared shirts in cream and burgundy on a wooden table'
                    : 'Photo from the Original By Kalina studio'
                }
              />
            </figure>
            <figure class="shop-hero__small">
              <img
                src={heroSmall}
                alt={
                  heroSmall === DEFAULT_HERO_SMALL
                    ? 'A rail of soft neutral clothes in the studio'
                    : 'Another studio photo from Original By Kalina'
                }
              />
            </figure>
            <div class="shop-hero__tag">
              <span>{copy.heroTagLabel}</span>
              <strong>{copy.heroTagTitle}</strong>
            </div>
          </div>
        </section>

        {heroGallery.length > 0 && (
          <div class="shop-gallery" aria-label="More studio photos">
            {heroGallery.map((src, index) => (
              <figure class="shop-gallery__item" key={`${index}-${src.slice(-24)}`}>
                <img src={src} alt={`Studio photo ${index + 1}`} />
              </figure>
            ))}
          </div>
        )}

        <section class="shop-collection" id="collection" aria-labelledby="shop-collection-title">
          <div class="shop-section-head">
            <div>
              <p class="eyebrow">{copy.collectionEyebrow}</p>
              <h2 id="shop-collection-title">{copy.collectionTitle}</h2>
            </div>
            <p class="shop-section-head__note">{copy.collectionNote}</p>
          </div>

          <div class="shop-filters" role="group" aria-label="Filter by category">
            {FILTERS.map((item) => (
              <button
                key={item}
                type="button"
                class={`filter-pill ${filter === item ? 'filter-pill--active' : ''}`}
                aria-pressed={filter === item}
                onClick={() => setFilter(item)}
              >
                {item}
                <span>{countFor(item)}</span>
              </button>
            ))}
          </div>

          {filteredProducts.length > 0 ? (
            <div class="shop-grid">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} onBuy={setPurchaseProduct} />
              ))}
            </div>
          ) : (
            <div class="shop-empty">
              <p class="eyebrow">Coming soon</p>
              <h3>Nothing in this edit yet.</h3>
              <p>Check back soon — new pieces are on their way.</p>
              {filter !== 'All' && (
                <button type="button" class="button button--ghost" onClick={() => setFilter('All')}>
                  View all pieces
                </button>
              )}
            </div>
          )}
        </section>

        {email && (
          <section class="shop-orders" aria-labelledby="shop-orders-title">
            <div class="shop-section-head">
              <div>
                <p class="eyebrow">Your account · {email}</p>
                <h2 id="shop-orders-title">My orders</h2>
              </div>
              <p class="shop-section-head__note">
                Your orders also show up in the owner studio.
              </p>
            </div>

            {ordersError && (
              <p class="shop-login__error" role="alert">
                {ordersError}
              </p>
            )}

            {myOrders.length === 0 ? (
              <p class="shop-orders__empty">
                No orders yet. Click a piece above to order it.
              </p>
            ) : (
              <ul class="shop-orders__list">
                {myOrders.map((order) => {
                  const soon = isDeliverySoon(order.deliverAt);
                  return (
                    <li
                      class={`customer-order ${soon ? 'customer-order--soon' : ''}`}
                      key={order.id}
                    >
                      <div class="customer-order__top">
                        <span class="customer-order__id">{order.id}</span>
                        <span class="customer-order__status">
                          {ORDER_STATUS_LABELS[order.status]}
                        </span>
                        {soon && (
                          <span class="customer-order__soon">
                            <BellIcon />
                            Arriving {deliveryLabel(order.deliverAt!)}
                          </span>
                        )}
                      </div>
                      <p class="customer-order__items">
                        {order.items.map((item) => `${item.name} × ${item.quantity}`).join(' · ')}
                      </p>
                      <div class="customer-order__foot">
                        <span>
                          {order.deliverAt
                            ? `Delivery: ${deliveryLabel(order.deliverAt)}`
                            : `Ordered ${formatOrderDate(order.placedAt)}`}
                        </span>
                        <div class="customer-order__foot-right">
                          <strong>{formatMoney(order.total)}</strong>
                          {order.status === 'new' && (
                            <>
                              <button
                                type="button"
                                class="button button--ghost button--small"
                                onClick={() => setEditingOrder(order)}
                              >
                                Edit order
                              </button>
                              <button
                                type="button"
                                class="button button--ghost button--small"
                                disabled={deletingOrderId === order.id}
                                onClick={() => void handleDeleteOrder(order)}
                              >
                                {deletingOrderId === order.id ? 'Deleting...' : 'Delete order'}
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        )}
      </main>

      <footer class="shop-footer">
        <div class="shop-footer__inner">
          <div class="shop-footer__brand">
            <BrandMark tone="light" logo={storefront.logo} />
            <p>{copy.footerLine}</p>
            <div class="shop-footer__contact">
              {copy.phone && (
                <a href={whatsappHref(copy.phone)} target="_blank" rel="noreferrer">
                  WhatsApp · {copy.phone}
                </a>
              )}
              {copy.instagram && (
                <a href={instagramHref(copy.instagram)} target="_blank" rel="noreferrer">
                  Instagram · {copy.instagram}
                </a>
              )}
            </div>
          </div>
          <ul class="shop-footer__categories" aria-label="Catalog categories">
            {CATEGORY_ORDER.map((category) => (
              <li key={category}>
                <button
                  type="button"
                  class="shop-footer__link"
                  onClick={() => showCategory(category)}
                >
                  {category}
                </button>
              </li>
            ))}
          </ul>
          <p class="shop-footer__note">Catalog preview · Original By Kalina</p>
        </div>
      </footer>

      {purchaseProduct && (
        <PurchaseDialog
          product={purchaseProduct}
          onPlaceOrder={handlePlaceOrder}
          onClose={() => setPurchaseProduct(null)}
        />
      )}

      {editingOrder && (
        <OrderEditDialog
          order={editingOrder}
          products={products}
          onSave={handleUpdateOrder}
          onClose={() => setEditingOrder(null)}
        />
      )}
    </div>
  );
}

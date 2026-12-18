import type { JSX } from 'preact';
import { useCallback, useEffect, useMemo, useState } from 'preact/hooks';
import {
  CATEGORY_ORDER,
  DEFAULT_STOREFRONT,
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
import { LanguageToggle } from '../shared/language-toggle';
import { averageColor, wallpaperTint, type Rgb } from '../shared/contrast';
import {
  categoryLabel,
  getCopy,
  localeFor,
  localizeError,
  statusLabel,
  type Lang,
} from './i18n';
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
import { PaymentDetailsDialog } from './payment-details-dialog';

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

function deliveryLabel(value: string, lang: Lang): string {
  const t = getCopy(lang);
  const diff = dayDifference(value);
  if (diff === 0) return t.delivery.today;
  if (diff === 1) return t.delivery.tomorrow;
  if (diff > 1) return t.delivery.inDays(diff);
  if (diff === -1) return t.delivery.yesterday;
  return new Intl.DateTimeFormat(localeFor(lang), { month: 'short', day: 'numeric' }).format(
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
  lang,
  onBuy,
}: {
  product: Product;
  lang: Lang;
  onBuy: (product: Product) => void;
}) {
  const t = getCopy(lang);
  const soldOut = product.stock <= 0;
  const lowStock = !soldOut && product.stock <= product.lowStockAt;

  return (
    <article class="product-card">
      <button
        type="button"
        class="product-card__media"
        onClick={() => onBuy(product)}
        disabled={soldOut}
        aria-label={
          soldOut ? t.productCard.soldOutAria(product.name) : t.productCard.buyAria(product.name)
        }
      >
        <img src={product.image} alt={product.name} />
        {soldOut && <span class="product-card__badge">{t.productCard.soldOut}</span>}
        {lowStock && (
          <span class="product-card__badge">{t.productCard.onlyLeft(product.stock)}</span>
        )}
      </button>
      <div class="product-card__body">
        <div class="product-card__meta">
          <span>{categoryLabel(product.category, lang)}</span>
          <strong>{formatMoney(product.price)}</strong>
        </div>
        <h3>{product.name}</h3>
        <p>{product.details}</p>
      </div>
    </article>
  );
}

export function CustomerApp({
  email = '',
  lang,
  onLangChange,
}: {
  email?: string;
  lang: Lang;
  onLangChange: (lang: Lang) => void;
}) {
  const t = getCopy(lang);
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
  const [viewingPaymentOrder, setViewingPaymentOrder] = useState<Order | null>(null);
  const [deletingOrderId, setDeletingOrderId] = useState<string | null>(null);
  const [ordersError, setOrdersError] = useState('');
  const [filter, setFilter] = useState<Filter>('All');

  const reload = useCallback(async () => {
    try {
      const shop = await loadShop(lang);
      setProducts(shop.products);
      setStorefront(shop.storefront);
      setOrders(await loadCustomerOrders(email));
      setLoadError('');
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? localizeError(err.message, lang)
          : getCopy(lang).loading.errorDefault,
      );
    } finally {
      setLoading(false);
    }
  }, [email, lang]);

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
      size: input.size,
      color: input.color,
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
    const ok = window.confirm(getCopy(lang).orders.deleteConfirm(order.id));
    if (!ok) return;
    setOrdersError('');
    setDeletingOrderId(order.id);
    try {
      await deleteCustomerOrder(order, email);
      await reload();
    } catch (err) {
      setOrdersError(
        err instanceof Error
          ? localizeError(err.message, lang)
          : getCopy(lang).orders.deleteError,
      );
    } finally {
      setDeletingOrderId(null);
    }
  }

  if (loading) {
    return (
      <div class="shop-login">
        <div class="shop-login__card">
          <BrandMark />
          <p class="eyebrow">{t.loading.eyebrow}</p>
          <h1>{t.loading.title}</h1>
        </div>
      </div>
    );
  }

  if (loadError && products.length === 0) {
    return (
      <div class="shop-login">
        <div class="shop-login__card">
          <BrandMark />
          <p class="eyebrow">{t.loading.eyebrow}</p>
          <h1>{t.loading.errorTitle}</h1>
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
            {t.loading.tryAgain}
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
              ? t.reminder.single(
                  soonOrders[0].id,
                  deliveryLabel(soonOrders[0].deliverAt!, lang),
                )
              : t.reminder.many(soonOrders.length)}
          </span>
        </div>
      )}

      <header class="shop-header">
        <div class="shop-header__inner">
          <BrandMark logo={storefront.logo} />
          <nav class="shop-nav" aria-label={t.nav.categoriesAria}>
            {CATEGORY_ORDER.map((category) => (
              <a
                key={category}
                href="#collection"
                onClick={(event) => {
                  event.preventDefault();
                  showCategory(category);
                }}
              >
                {categoryLabel(category, lang)}
              </a>
            ))}
          </nav>
          <div class="shop-header__right">
            <LanguageToggle lang={lang} onChange={onLangChange} />
            <a
              class="shop-header__cta"
              href="#collection"
              aria-label={t.nav.headerCta}
              onClick={handleAnchorClick}
            >
              {t.nav.headerCta}
              <ArrowDownIcon />
            </a>
          </div>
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
                    ? t.hero.mainAltDefault
                    : t.hero.mainAltCustom
                }
              />
            </figure>
            <figure class="shop-hero__small">
              <img
                src={heroSmall}
                alt={
                  heroSmall === DEFAULT_HERO_SMALL
                    ? t.hero.smallAltDefault
                    : t.hero.smallAltCustom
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
          <div class="shop-gallery" aria-label={t.hero.galleryAria}>
            {heroGallery.map((src, index) => (
              <figure class="shop-gallery__item" key={`${index}-${src.slice(-24)}`}>
                <img src={src} alt={t.hero.galleryAlt(index)} />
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

          <div class="shop-filters" role="group" aria-label={t.collection.filtersAria}>
            {FILTERS.map((item) => (
              <button
                key={item}
                type="button"
                class={`filter-pill ${filter === item ? 'filter-pill--active' : ''}`}
                aria-pressed={filter === item}
                onClick={() => setFilter(item)}
              >
                {item === 'All' ? t.collection.all : categoryLabel(item, lang)}
                <span>{countFor(item)}</span>
              </button>
            ))}
          </div>

          {filteredProducts.length > 0 ? (
            <div class="shop-grid">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  lang={lang}
                  onBuy={setPurchaseProduct}
                />
              ))}
            </div>
          ) : (
            <div class="shop-empty">
              <p class="eyebrow">{t.collection.emptyEyebrow}</p>
              <h3>{t.collection.emptyTitle}</h3>
              <p>{t.collection.emptyText}</p>
              {filter !== 'All' && (
                <button
                  type="button"
                  class="button button--ghost"
                  onClick={() => setFilter('All')}
                >
                  {t.collection.viewAll}
                </button>
              )}
            </div>
          )}
        </section>

        {email && (
          <section class="shop-orders" aria-labelledby="shop-orders-title">
            <div class="shop-section-head">
              <div>
                <p class="eyebrow">{t.orders.accountEyebrow(email)}</p>
                <h2 id="shop-orders-title">{t.orders.title}</h2>
              </div>
              <p class="shop-section-head__note">{t.orders.note}</p>
            </div>

            {ordersError && (
              <p class="shop-login__error" role="alert">
                {ordersError}
              </p>
            )}

            {myOrders.length === 0 ? (
              <p class="shop-orders__empty">{t.orders.empty}</p>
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
                          {statusLabel(order.status, lang)}
                        </span>
                        {soon && (
                          <span class="customer-order__soon">
                            <BellIcon />
                            {t.orders.arriving(deliveryLabel(order.deliverAt!, lang))}
                          </span>
                        )}
                      </div>
                      <p class="customer-order__items">
                        {order.items
                          .map((item) => {
                            const meta = t.purchase.variant(
                              item.size ?? '',
                              item.color ?? '',
                            );
                            return `${item.name}${meta ? ` (${meta})` : ''} × ${item.quantity}`;
                          })
                          .join(' · ')}
                      </p>
                      <div class="customer-order__foot">
                        <span>
                          {order.deliverAt
                            ? t.orders.delivery(deliveryLabel(order.deliverAt, lang))
                            : t.orders.ordered(
                                formatOrderDate(order.placedAt, localeFor(lang)),
                              )}
                        </span>
                        <div class="customer-order__foot-right">
                          <strong>{formatMoney(order.total)}</strong>
                          {order.payment === 'card' && order.status !== 'cancelled' && (
                            <button
                              type="button"
                              class="button button--ghost button--small"
                              onClick={() => setViewingPaymentOrder(order)}
                            >
                              {t.orders.bankDetails}
                            </button>
                          )}
                          {order.status === 'new' && (
                            <>
                              <button
                                type="button"
                                class="button button--ghost button--small"
                                onClick={() => setEditingOrder(order)}
                              >
                                {t.orders.edit}
                              </button>
                              <button
                                type="button"
                                class="button button--ghost button--small"
                                disabled={deletingOrderId === order.id}
                                onClick={() => void handleDeleteOrder(order)}
                              >
                                {deletingOrderId === order.id
                                  ? t.orders.deleting
                                  : t.orders.delete}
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
          <ul class="shop-footer__categories" aria-label={t.footer.categoriesAria}>
            {CATEGORY_ORDER.map((category) => (
              <li key={category}>
                <button
                  type="button"
                  class="shop-footer__link"
                  onClick={() => showCategory(category)}
                >
                  {categoryLabel(category, lang)}
                </button>
              </li>
            ))}
          </ul>
          <p class="shop-footer__note">{t.footer.note}</p>
        </div>
      </footer>

      {purchaseProduct && (
        <PurchaseDialog
          product={purchaseProduct}
          lang={lang}
          onPlaceOrder={handlePlaceOrder}
          onClose={() => setPurchaseProduct(null)}
        />
      )}

      {editingOrder && (
        <OrderEditDialog
          order={editingOrder}
          products={products}
          lang={lang}
          onSave={handleUpdateOrder}
          onClose={() => setEditingOrder(null)}
        />
      )}

      {viewingPaymentOrder && (
        <PaymentDetailsDialog
          order={viewingPaymentOrder}
          lang={lang}
          onClose={() => setViewingPaymentOrder(null)}
        />
      )}
    </div>
  );
}

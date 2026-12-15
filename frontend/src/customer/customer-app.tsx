import type { JSX } from 'preact';
import { useEffect, useMemo, useState } from 'preact/hooks';
import {
  CATEGORY_ORDER,
  formatMoney,
  type Category,
  type Product,
  type Storefront,
} from '../shared/demo-data';
import { BrandMark } from '../shared/brand-mark';
import { ArrowDownIcon, SparkleIcon } from '../shared/icons';
import {
  loadPublicCatalog,
  loadPublicStorefront,
  PUBLIC_CATALOG_KEY,
  PUBLIC_STOREFRONT_KEY,
  STORE_UPDATED_EVENT,
} from '../shared/storage';
import { loadWallpaperVideo } from '../shared/video-store';

type Filter = 'All' | Category;

const FILTERS: Filter[] = ['All', ...CATEGORY_ORDER];

function wallpaperStyle(wallpaper: string): JSX.CSSProperties | undefined {
  if (!wallpaper) return undefined;
  return {
    backgroundImage: `linear-gradient(rgba(247, 242, 234, 0.74), rgba(247, 242, 234, 0.74)), url("${wallpaper}")`,
  };
}

function ProductCard({ product }: { product: Product }) {
  const soldOut = product.stock <= 0;
  const lowStock = !soldOut && product.stock <= product.lowStockAt;

  return (
    <article class="product-card">
      <div class="product-card__media">
        <img src={product.image} alt={product.name} />
        {soldOut && <span class="product-card__badge">Sold out</span>}
        {lowStock && <span class="product-card__badge">Only {product.stock} left</span>}
      </div>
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

export function CustomerApp() {
  const [products, setProducts] = useState<Product[]>(() => loadPublicCatalog());
  const [storefront, setStorefront] = useState<Storefront>(() => loadPublicStorefront());
  const [videoUrl, setVideoUrl] = useState('');
  const [filter, setFilter] = useState<Filter>('All');

  useEffect(() => {
    const refresh = () => {
      setProducts(loadPublicCatalog());
      setStorefront(loadPublicStorefront());
    };
    const handleStorage = (event: StorageEvent) => {
      if (
        event.key === null ||
        event.key === PUBLIC_CATALOG_KEY ||
        event.key === PUBLIC_STOREFRONT_KEY
      ) {
        refresh();
      }
    };

    window.addEventListener('storage', handleStorage);
    window.addEventListener(STORE_UPDATED_EVENT, refresh);

    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener(STORE_UPDATED_EVENT, refresh);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    let objectUrl = '';

    if (storefront.wallpaperType !== 'video') {
      setVideoUrl('');
      return;
    }

    loadWallpaperVideo()
      .then((blob) => {
        if (cancelled) return;
        if (!blob) {
          setVideoUrl('');
          return;
        }
        objectUrl = URL.createObjectURL(blob);
        setVideoUrl(objectUrl);
      })
      .catch(() => {
        if (!cancelled) setVideoUrl('');
      });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [storefront.wallpaperType, storefront.wallpaperVersion]);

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

  return (
    <div
      class={`shop ${
        hasVideoWallpaper
          ? 'shop--wallpaper shop--wallpaper-video'
          : hasImageWallpaper
            ? 'shop--wallpaper'
            : ''
      }`}
      style={hasImageWallpaper ? wallpaperStyle(storefront.wallpaper) : undefined}
    >
      {hasVideoWallpaper && (
        <video
          class="shop-wallpaper-video"
          src={videoUrl}
          autoPlay
          loop
          muted
          playsInline
          aria-hidden="true"
          ref={(element) => {
            if (element) element.muted = true;
          }}
        />
      )}
      <div class="shop-announcement">
        <span>The studio edit is here — considered pieces for everyday dressing.</span>
      </div>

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
            Browse the edit
            <ArrowDownIcon />
          </a>
        </div>
      </header>

      <main>
        <section class="shop-hero" aria-labelledby="shop-hero-title">
          <div class="shop-hero__copy">
            <p class="eyebrow">Original By Kalina · The catalog</p>
            <h1 id="shop-hero-title">Pieces you’ll reach for, again and again.</h1>
            <p class="shop-hero__lead">
              Shirts, t-shirts and shoes chosen for slow mornings, long days and everything in
              between.
            </p>
            <div class="shop-hero__actions">
              <a class="button button--primary" href="#collection" onClick={handleAnchorClick}>
                Explore the collection
                <ArrowDownIcon />
              </a>
              <span class="shop-hero__note">
                <SparkleIcon />
                {visibleProducts.length} {visibleProducts.length === 1 ? 'piece' : 'pieces'} in the
                edit
              </span>
            </div>
          </div>

          <div class="shop-hero__visual">
            <figure class="shop-hero__main">
              <img
                src="/images/folded-shirts.jpg"
                alt="Folded collared shirts in cream and burgundy on a wooden table"
              />
            </figure>
            <figure class="shop-hero__small">
              <img
                src="/images/atelier-rack.jpg"
                alt="A rail of soft neutral clothes in the studio"
              />
            </figure>
            <div class="shop-hero__tag">
              <span>This season</span>
              <strong>The everyday edit</strong>
            </div>
          </div>
        </section>

        <section class="shop-collection" id="collection" aria-labelledby="shop-collection-title">
          <div class="shop-section-head">
            <div>
              <p class="eyebrow">The collection</p>
              <h2 id="shop-collection-title">Find your everyday pieces.</h2>
            </div>
            <p class="shop-section-head__note">
              A small, considered edit. New pieces arrive as the studio grows.
            </p>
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
                <ProductCard key={product.id} product={product} />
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
      </main>

      <footer class="shop-footer">
        <div class="shop-footer__inner">
          <div class="shop-footer__brand">
            <BrandMark tone="light" logo={storefront.logo} />
            <p>A considered wardrobe for every day.</p>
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
    </div>
  );
}

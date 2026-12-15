import { useState } from "preact/hooks";
import { categoryLabel, formatMoney, type Product } from "../../../shared/types";

interface ProductCardProps {
  product: Product;
  currencySymbol: string;
  onAdd: (product: Product, size: string) => void;
}

export function ProductCard({ product, currencySymbol, onAdd }: ProductCardProps) {
  const [selectedSize, setSelectedSize] = useState<string>("");
  const soldOut = product.stock <= 0;
  const needsSize = product.sizes.length > 0;
  const canAdd = !soldOut && (!needsSize || selectedSize !== "");

  const fallbackImage = `/products/${product.category}-1.svg`;

  const stockLabel = soldOut
    ? "Out of stock"
    : product.stock <= 3
      ? `Only ${product.stock} left`
      : `${product.stock} in stock`;

  return (
    <article class={`product-card${soldOut ? " is-sold-out" : ""}`}>
      <div class="product-media">
        <img
          src={product.image_url || fallbackImage}
          alt={product.name}
          loading="lazy"
          onError={(event) => {
            const img = event.currentTarget as HTMLImageElement;
            if (!img.dataset.fallback) {
              img.dataset.fallback = "1";
              img.src = fallbackImage;
            }
          }}
        />
        {product.featured && <span class="badge badge-featured">Favorite</span>}
        {soldOut && <span class="badge badge-soldout">Sold out</span>}
      </div>
      <div class="product-body">
        <div class="product-meta">
          <span class="product-cat">{categoryLabel(product.category)}</span>
          <span class="product-price">{formatMoney(product.price_cents, currencySymbol)}</span>
        </div>
        <h3>{product.name}</h3>
        {product.description && <p class="product-desc">{product.description}</p>}
        {product.colors.length > 0 && (
          <p class="product-colors">
            <span>Colors</span> {product.colors.join(" · ")}
          </p>
        )}
        {needsSize && (
          <div class="size-row" role="group" aria-label={`Choose a size for ${product.name}`}>
            {product.sizes.map((size) => (
              <button
                type="button"
                key={size}
                class={`size-chip${selectedSize === size ? " is-selected" : ""}`}
                disabled={soldOut}
                aria-pressed={selectedSize === size}
                onClick={() => setSelectedSize(size)}
              >
                {size}
              </button>
            ))}
          </div>
        )}
        <div class="product-foot">
          <span class={`stock-note${soldOut ? " is-out" : product.stock <= 3 ? " is-low" : ""}`}>
            {stockLabel}
          </span>
          <button
            type="button"
            class="btn btn-primary btn-small"
            disabled={!canAdd}
            onClick={() => onAdd(product, needsSize ? selectedSize : "")}
          >
            {soldOut ? "Sold out" : needsSize && !selectedSize ? "Pick a size" : "Add to cart"}
          </button>
        </div>
      </div>
    </article>
  );
}

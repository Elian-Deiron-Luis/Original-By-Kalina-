import { useEffect, useState } from "preact/hooks";
import {
  CATEGORIES,
  categoryLabel,
  formatMoney,
  type Category,
  type Product,
  type ProductInput,
} from "../../../shared/types";
import { createProduct, deleteProduct, updateProduct } from "../api";
import { centsToInput, parseMoneyToCents, splitList } from "../helpers";
import { IconClose, IconEdit, IconPlus, IconTrash } from "../components/Icons";

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(reader.error ?? new Error("Could not read the file."));
    reader.readAsDataURL(file);
  });
}

interface ProductsPanelProps {
  ownerKey: string;
  products: Product[];
  currencySymbol: string;
  onRefresh: () => Promise<void>;
}

export function ProductsPanel({ ownerKey, products, currencySymbol, onRefresh }: ProductsPanelProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [flash, setFlash] = useState("");
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [search, setSearch] = useState("");

  const term = search.trim().toLowerCase();
  const visible = term
    ? products.filter(
        (p) =>
          p.name.toLowerCase().includes(term) ||
          categoryLabel(p.category).toLowerCase().includes(term) ||
          p.description.toLowerCase().includes(term) ||
          p.colors.some((color) => color.toLowerCase().includes(term)),
      )
    : products;

  function openCreate() {
    setFlash("");
    setError("");
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(product: Product) {
    setFlash("");
    setError("");
    setEditing(product);
    setFormOpen(true);
  }

  async function handleSave(input: ProductInput) {
    if (editing) {
      await updateProduct(ownerKey, editing.id, input);
      setFlash(`"${input.name}" was updated in the customer catalog.`);
    } else {
      await createProduct(ownerKey, input);
      setFlash(`"${input.name}" was added to the customer catalog.`);
    }
    await onRefresh();
    setFormOpen(false);
    setEditing(null);
  }

  async function handleDelete(product: Product) {
    const ok = window.confirm(`Delete "${product.name}"? This cannot be undone. Old orders keep their history.`);
    if (!ok) return;
    setError("");
    setFlash("");
    setDeletingId(product.id);
    try {
      await deleteProduct(ownerKey, product.id);
      setFlash(`"${product.name}" was deleted.`);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete the product.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div class="stack">
      <div class="toolbar">
        <label class="search-box">
          <span class="sr-only">Search products</span>
          <input
            type="search"
            value={search}
            placeholder="Search products by name or category..."
            onInput={(e) => setSearch((e.currentTarget as HTMLInputElement).value)}
          />
        </label>
        <button type="button" class="btn btn-primary" onClick={openCreate}>
          <IconPlus size={18} /> Add product
        </button>
      </div>

      {flash && (
        <p class="alert alert-ok" role="status">
          {flash}
        </p>
      )}
      {error && (
        <p class="alert alert-error" role="alert">
          {error}
        </p>
      )}

      {visible.length === 0 ? (
        <div class="empty-panel">
          <h3>{products.length === 0 ? "No products yet" : "No products match your search"}</h3>
          <p>
            {products.length === 0
              ? "Add your first product so customers can see it in the catalog."
              : "Try a different search word."}
          </p>
          {products.length === 0 && (
            <button type="button" class="btn btn-primary" onClick={openCreate}>
              <IconPlus size={18} /> Add product
            </button>
          )}
        </div>
      ) : (
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Status</th>
                <th class="right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((product) => (
                <tr key={product.id}>
                  <td>
                    <div class="product-cell">
                      <img
                        src={product.image_url || `/products/${product.category}-1.svg`}
                        alt=""
                        onError={(event) => {
                          const img = event.currentTarget as HTMLImageElement;
                          if (!img.dataset.fallback) {
                            img.dataset.fallback = "1";
                            img.src = `/products/${product.category}-1.svg`;
                          }
                        }}
                      />
                      <div>
                        <strong>{product.name}</strong>
                        <small>
                          {product.sizes.length > 0
                            ? `Sizes: ${product.sizes.join(", ")}`
                            : product.category === "tshirt" || product.category === "shirt"
                              ? "No sizes yet"
                              : "One size"}
                          {product.colors.length > 0
                            ? ` · Colors: ${product.colors.join(", ")}`
                            : product.category === "tshirt" || product.category === "shirt"
                              ? " · No colors yet"
                              : ""}
                        </small>
                      </div>
                    </div>
                  </td>
                  <td>{categoryLabel(product.category)}</td>
                  <td class="nowrap">{formatMoney(product.price_cents, currencySymbol)}</td>
                  <td>
                    <span class={`stock-badge${product.stock === 0 ? " is-out" : product.stock <= 3 ? " is-low" : ""}`}>
                      {product.stock === 0 ? "Sold out" : `${product.stock} in stock`}
                    </span>
                  </td>
                  <td>
                    <div class="status-cell">
                      <span class={`pill ${product.active ? "pill-delivered" : "pill-cancelled"}`}>
                        {product.active ? "Visible" : "Hidden"}
                      </span>
                      {product.featured && <span class="pill pill-featured">Favorite</span>}
                    </div>
                  </td>
                  <td>
                    <div class="row-actions">
                      <button
                        type="button"
                        class="btn btn-small btn-ghost"
                        onClick={() => openEdit(product)}
                        aria-label={`Edit ${product.name}`}
                      >
                        <IconEdit size={15} /> Edit
                      </button>
                      <button
                        type="button"
                        class="btn btn-small btn-danger"
                        disabled={deletingId === product.id}
                        onClick={() => void handleDelete(product)}
                        aria-label={`Delete ${product.name}`}
                      >
                        <IconTrash size={15} /> {deletingId === product.id ? "..." : "Delete"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {formOpen && (
        <div
          class="modal-root"
          role="dialog"
          aria-modal="true"
          aria-label={editing ? "Edit product" : "Add product"}
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setFormOpen(false);
              setEditing(null);
            }
          }}
        >
          <div class="modal-card">
            <ProductForm
              key={editing?.id ?? "new"}
              product={editing}
              currencySymbol={currencySymbol}
              onCancel={() => {
                setFormOpen(false);
                setEditing(null);
              }}
              onSave={handleSave}
            />
          </div>
        </div>
      )}
    </div>
  );
}

interface ProductFormProps {
  product: Product | null;
  currencySymbol: string;
  onCancel: () => void;
  onSave: (input: ProductInput) => Promise<void>;
}

function ProductForm({ product, currencySymbol, onCancel, onSave }: ProductFormProps) {
  const [name, setName] = useState(product?.name ?? "");
  const [category, setCategory] = useState<Category>(product?.category ?? "tshirt");
  const [description, setDescription] = useState(product?.description ?? "");
  const [price, setPrice] = useState(product ? centsToInput(product.price_cents) : "30.00");
  const [stock, setStock] = useState(product ? String(product.stock) : "10");
  const [sizes, setSizes] = useState(product?.sizes.join(", ") ?? "S, M, L");
  const [colors, setColors] = useState(product?.colors.join(", ") ?? "");
  const [imageUrl, setImageUrl] = useState(product?.image_url ?? "");
  const [imageBusy, setImageBusy] = useState(false);
  const [featured, setFeatured] = useState(product?.featured ?? false);
  const [active, setActive] = useState(product?.active ?? true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleImageUpload(file: File | undefined) {
    if (!file) return;
    setError("");
    if (!file.type.startsWith("image/")) {
      setError("Choose an image file from your computer.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError("That image is too big. Use a photo under 2 MB.");
      return;
    }
    setImageBusy(true);
    try {
      setImageUrl(await readAsDataUrl(file));
    } catch {
      setError("Could not read that file.");
    } finally {
      setImageBusy(false);
    }
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  async function submit(event: Event) {
    event.preventDefault();
    setError("");
    if (!name.trim()) {
      setError("Please write a product name.");
      return;
    }
    const priceCents = parseMoneyToCents(price);
    if (priceCents === null) {
      setError("Price must be a number like 29.90.");
      return;
    }
    const stockNumber = Number(stock);
    if (!Number.isInteger(stockNumber) || stockNumber < 0) {
      setError("Stock must be a whole number, zero or more.");
      return;
    }
    const cleanSizes = splitList(sizes);
    const cleanColors = splitList(colors);
    const isShirt = category === "tshirt" || category === "shirt";
    if (isShirt && cleanSizes.length === 0) {
      setError("Add at least one size for T-Shirts and Shirts.");
      return;
    }
    if (isShirt && cleanColors.length === 0) {
      setError("Add at least one available color for T-Shirts and Shirts.");
      return;
    }
    setSaving(true);
    try {
      await onSave({
        name: name.trim(),
        category,
        description: description.trim(),
        price_cents: priceCents,
        stock: stockNumber,
        sizes: cleanSizes,
        colors: cleanColors,
        image_url: imageUrl.trim(),
        featured,
        active,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the product.");
    } finally {
      setSaving(false);
    }
  }

  const isShirt = category === "tshirt" || category === "shirt";

  return (
    <form class="form-card" onSubmit={submit}>
      <header class="modal-head">
        <div>
          <span class="eyebrow">{product ? "Edit product" : "New product"}</span>
          <h2>{product ? product.name : "Add a product to the catalog"}</h2>
        </div>
        <button type="button" class="icon-btn" onClick={onCancel} aria-label="Close form">
          <IconClose />
        </button>
      </header>

      <div class="form-grid">
        <div class="field span-2">
          <label for="pf-name">Product name *</label>
          <input
            id="pf-name"
            type="text"
            value={name}
            required
            placeholder="Kalina Signature Tee"
            onInput={(e) => setName((e.currentTarget as HTMLInputElement).value)}
          />
        </div>

        <div class="field">
          <label for="pf-category">Category *</label>
          <select
            id="pf-category"
            value={category}
            onChange={(e) => setCategory((e.currentTarget as HTMLSelectElement).value as Category)}
          >
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        <div class="field">
          <label for="pf-price">Price ({currencySymbol}) *</label>
          <input
            id="pf-price"
            type="text"
            inputMode="decimal"
            value={price}
            required
            placeholder="29.90"
            onInput={(e) => setPrice((e.currentTarget as HTMLInputElement).value)}
          />
        </div>

        <div class="field">
          <label for="pf-stock">Stock (units) *</label>
          <input
            id="pf-stock"
            type="number"
            min="0"
            step="1"
            value={stock}
            required
            onInput={(e) => setStock((e.currentTarget as HTMLInputElement).value)}
          />
        </div>

        <div class="field">
          <label for="pf-sizes">
            {isShirt ? "Available sizes (comma separated) *" : "Sizes (comma separated)"}
          </label>
          <input
            id="pf-sizes"
            type="text"
            value={sizes}
            placeholder="S, M, L, XL"
            onInput={(e) => setSizes((e.currentTarget as HTMLInputElement).value)}
          />
          {isShirt && <small>Customers must choose one of these sizes.</small>}
        </div>

        <div class="field">
          <label for="pf-colors">
            {isShirt ? "Available colors (comma separated) *" : "Colors (comma separated)"}
          </label>
          <input
            id="pf-colors"
            type="text"
            value={colors}
            placeholder="Cream, Black"
            onInput={(e) => setColors((e.currentTarget as HTMLInputElement).value)}
          />
          {isShirt && (
            <small>Customers can only choose the colors you write here.</small>
          )}
        </div>

        <div class="field span-2">
          <label for="pf-image">Product photo</label>
          <div class="wallpaper-editor">
            <div class="wallpaper-editor__preview">
              {imageUrl.trim() ? (
                <img src={imageUrl.trim()} alt="" />
              ) : (
                <span>No photo yet · the category placeholder is used</span>
              )}
            </div>
            <div class="wallpaper-editor__actions">
              <label class="btn btn-ghost">
                {imageBusy ? "Reading..." : imageUrl.trim() ? "Change photo" : "Choose image"}
                <input
                  type="file"
                  accept="image/*"
                  class="sr-only"
                  disabled={imageBusy || saving}
                  onChange={(e) => {
                    const input = e.currentTarget as HTMLInputElement;
                    const file = input.files?.[0];
                    input.value = "";
                    void handleImageUpload(file);
                  }}
                />
              </label>
              {imageUrl.trim() && (
                <button type="button" class="btn btn-ghost" onClick={() => setImageUrl("")}>
                  Remove photo
                </button>
              )}
              <small>Pick a JPG, PNG or WebP from your computer. Up to 2 MB.</small>
            </div>
          </div>
          <input
            id="pf-image"
            type="text"
            value={imageUrl.startsWith("data:") ? "" : imageUrl}
            placeholder={
              imageUrl.startsWith("data:")
                ? "Photo chosen from your computer"
                : "/products/tshirt-1.svg or https://..."
            }
            onInput={(e) => setImageUrl((e.currentTarget as HTMLInputElement).value)}
          />
          <small>Or paste an image URL. Choosing a file replaces the URL.</small>
        </div>

        <div class="field span-2">
          <label for="pf-description">Description</label>
          <textarea
            id="pf-description"
            rows={3}
            value={description}
            placeholder="Tell customers about the fabric, fit and style."
            onInput={(e) => setDescription((e.currentTarget as HTMLTextAreaElement).value)}
          />
        </div>

        <div class="field span-2 toggles">
          <label class="check">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive((e.currentTarget as HTMLInputElement).checked)}
            />
            <span>
              <strong>Visible in the customer catalog</strong>
              <small>Uncheck to hide it from customers without deleting it.</small>
            </span>
          </label>
          <label class="check">
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured((e.currentTarget as HTMLInputElement).checked)}
            />
            <span>
              <strong>Show as Favorite</strong>
              <small>Featured products appear first in the customer app.</small>
            </span>
          </label>
        </div>
      </div>

      {error && (
        <p class="alert alert-error" role="alert">
          {error}
        </p>
      )}

      <footer class="modal-foot">
        <button type="button" class="btn btn-ghost" onClick={onCancel} disabled={saving}>
          Cancel
        </button>
        <button type="submit" class="btn btn-primary" disabled={saving}>
          {saving ? "Saving..." : product ? "Save changes" : "Add product"}
        </button>
      </footer>
    </form>
  );
}

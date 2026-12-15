import { useState } from 'preact/hooks';
import { formatMoney, PRODUCT_IMAGES, type Product } from '../shared/demo-data';
import {
  ArrowUpRightIcon,
  CheckIcon,
  CloseIcon,
  PlusIcon,
  TrashIcon,
} from '../shared/icons';
import { ProductEditDialog } from './product-edit-dialog';

type CatalogPageProps = {
  products: Product[];
  onSaveProduct: (product: Product) => void;
  onDeleteProduct: (product: Product) => void;
};

function emptyProduct(): Product {
  return {
    id: `piece-${Date.now().toString(36)}`,
    name: '',
    category: 'Shirts',
    price: 0,
    stock: 0,
    lowStockAt: 5,
    image: PRODUCT_IMAGES[0].src,
    details: '',
    published: true,
  };
}

export function CatalogPage({ products, onSaveProduct, onDeleteProduct }: CatalogPageProps) {
  const [editing, setEditing] = useState<Product | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');

  const publishedCount = products.filter((product) => product.published).length;

  function handleSave(updated: Product) {
    onSaveProduct(updated);
    setEditing(null);
    setNotice(
      isNew
        ? `${updated.name} added. The customer app is now up to date.`
        : `${updated.name} saved. The customer app is now up to date.`,
    );
    setIsNew(false);
  }

  function handleDelete(product: Product) {
    onDeleteProduct(product);
    setDeletingId(null);
    setNotice(`${product.name} removed. The customer app is now up to date.`);
  }

  return (
    <div class="page-stack">
      <header class="page-header">
        <div>
          <p class="eyebrow">Catalog · Owner only</p>
          <h1>Shape what customers see.</h1>
          <p class="dashboard-header__sub">
            Add new pieces, edit them, update stock and choose what appears in the customer
            catalog. Customers can only look — these controls live only in your app.
          </p>
        </div>
        <a class="button button--primary" href="/" target="_blank" rel="noreferrer">
          Open customer app
          <ArrowUpRightIcon />
        </a>
      </header>

      {notice && (
        <div class="notice" role="status">
          <CheckIcon />
          <span>{notice}</span>
          <button
            type="button"
            class="notice__close"
            onClick={() => setNotice('')}
            aria-label="Dismiss notice"
          >
            <CloseIcon />
          </button>
        </div>
      )}

      <section class="panel catalog-editor" aria-labelledby="owner-catalog-title">
        <div class="panel__header">
          <div>
            <p class="eyebrow">Your pieces</p>
            <h2 id="owner-catalog-title">Catalog</h2>
          </div>
          <div class="panel__header-actions">
            <span class="panel__meta">
              {products.length} pieces · {publishedCount} live
            </span>
            <button
              type="button"
              class="button button--primary button--small"
              onClick={() => {
                setNotice('');
                setIsNew(true);
                setEditing(emptyProduct());
              }}
            >
              <PlusIcon />
              Add a piece
            </button>
          </div>
        </div>

        <div class="table-wrap">
          <table class="catalog-table catalog-table--owner">
            <thead>
              <tr>
                <th scope="col">Piece</th>
                <th scope="col" class="col-category">
                  Category
                </th>
                <th scope="col" class="col-price">
                  Price
                </th>
                <th scope="col" class="col-stock">
                  Stock
                </th>
                <th scope="col">Customer view</th>
                <th scope="col" class="col-action">
                  <span class="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => {
                const low = product.stock <= product.lowStockAt;
                return (
                  <tr key={product.id}>
                    <td>
                      <div class="product-cell">
                        <img src={product.image} alt="" />
                        <div class="product-cell__copy">
                          <strong>{product.name}</strong>
                          <span>{product.details}</span>
                          <span class="product-mobile-meta">
                            {product.category} · {formatMoney(product.price)} · {product.stock} pcs
                            {low ? ' · Low stock' : ''}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td class="col-category">
                      <span class="category-pill">{product.category}</span>
                    </td>
                    <td class="col-price price-cell">{formatMoney(product.price)}</td>
                    <td class="col-stock stock-cell">
                      <span class={low ? 'stock-low' : undefined}>{product.stock} pcs</span>
                    </td>
                    <td>
                      <span
                        class={`status-badge ${
                          product.published ? 'status-badge--ok' : 'status-badge--muted'
                        }`}
                      >
                        {product.published ? 'Published' : 'Hidden'}
                      </span>
                    </td>
                    <td class="col-action cell-action">
                      <div class="row-actions">
                        <button
                          type="button"
                          class="button button--outline button--small"
                          onClick={() => {
                            setNotice('');
                            setIsNew(false);
                            setEditing(product);
                          }}
                          aria-label={`Edit ${product.name}`}
                        >
                          Edit
                        </button>
                        {deletingId === product.id ? (
                          <>
                            <button
                              type="button"
                              class="button button--danger button--small"
                              onClick={() => handleDelete(product)}
                              aria-label={`Confirm delete ${product.name}`}
                            >
                              Delete?
                            </button>
                            <button
                              type="button"
                              class="button button--ghost button--small"
                              onClick={() => setDeletingId(null)}
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            class="button button--ghost button--small"
                            onClick={() => {
                              setNotice('');
                              setDeletingId(product.id);
                            }}
                            aria-label={`Delete ${product.name}`}
                          >
                            <TrashIcon />
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {editing && (
        <ProductEditDialog
          product={editing}
          isNew={isNew}
          onSave={handleSave}
          onClose={() => setEditing(null)}
        />
      )}

      <footer class="dashboard-footer">
        <span>Original By Kalina · Owner studio</span>
        <span>Changes appear in the customer app in this browser</span>
      </footer>
    </div>
  );
}

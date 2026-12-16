import type { JSX } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import {
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  formatMoney,
  type Order,
  type OrderLine,
  type OrderStatus,
  type Product,
} from '../shared/demo-data';
import { AlertIcon, CloseIcon, PlusIcon, TrashIcon } from '../shared/icons';

type OrderEditDialogProps = {
  order: Order;
  previous: Order | null;
  products: Product[];
  isNew: boolean;
  onSave: (order: Order) => void;
  onClose: () => void;
};

type ItemDraft = { productId: string; quantity: string };

type SelectOption = { id: string; label: string; available: number };

function unitsIn(order: Order | null, productId: string): number {
  return (
    order?.items
      .filter((item) => item.productId === productId)
      .reduce((sum, item) => sum + item.quantity, 0) ?? 0
  );
}

export function OrderEditDialog({
  order,
  previous,
  products,
  isNew,
  onSave,
  onClose,
}: OrderEditDialogProps) {
  const [customerName, setCustomerName] = useState(order.customerName);
  const [status, setStatus] = useState<OrderStatus>(order.status);
  const [items, setItems] = useState<ItemDraft[]>(() =>
    order.items.map((item) => ({ productId: item.productId, quantity: String(item.quantity) })),
  );
  const [error, setError] = useState('');
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    nameRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  function availableFor(productId: string): number {
    const product = products.find((item) => item.id === productId);
    if (!product) return Number.POSITIVE_INFINITY;
    return product.stock + unitsIn(previous, productId);
  }

  const options: SelectOption[] = [
    ...products.map((product) => ({
      id: product.id,
      label: `${product.name} · ${availableFor(product.id)} left`,
      available: availableFor(product.id),
    })),
    ...order.items
      .filter((line) => !products.some((product) => product.id === line.productId))
      .map((line) => ({
        id: line.productId,
        label: `${line.name} · no longer in catalog`,
        available: Number.POSITIVE_INFINITY,
      })),
  ];

  const chosen = new Set(items.map((item) => item.productId));

  function optionsForRow(row: ItemDraft): SelectOption[] {
    return options.filter(
      (option) =>
        option.id === row.productId || (!chosen.has(option.id) && option.available > 0),
    );
  }

  const canAddItem = options.some((option) => !chosen.has(option.id) && option.available > 0);

  function addItem() {
    const next = options.find((option) => !chosen.has(option.id) && option.available > 0);
    if (!next) return;
    setItems((current) => [...current, { productId: next.id, quantity: '1' }]);
    setError('');
  }

  function updateItem(index: number, patch: Partial<ItemDraft>) {
    setItems((current) =>
      current.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)),
    );
    setError('');
  }

  function removeItem(index: number) {
    setItems((current) => current.filter((_, itemIndex) => itemIndex !== index));
    setError('');
  }

  function buildLines(): OrderLine[] {
    return items.map((item) => {
      const product = products.find((entry) => entry.id === item.productId);
      const saved =
        previous?.items.find((line) => line.productId === item.productId) ??
        order.items.find((line) => line.productId === item.productId);
      return {
        productId: item.productId,
        name: product?.name ?? saved?.name ?? 'Removed piece',
        quantity: Number(item.quantity) || 0,
        unitPrice: product?.price ?? saved?.unitPrice ?? 0,
      };
    });
  }

  const previewLines = buildLines();
  const previewTotal = previewLines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);

  function handleSubmit(event: JSX.TargetedEvent<HTMLFormElement, Event>) {
    event.preventDefault();
    setError('');

    const cleanName = customerName.trim();
    if (!cleanName) {
      setError('Write the customer name.');
      nameRef.current?.focus();
      return;
    }

    if (items.length === 0) {
      setError('Add at least one piece to this order.');
      return;
    }

    for (const item of items) {
      const quantity = Number(item.quantity);
      if (!Number.isInteger(quantity) || quantity < 1) {
        setError('Every piece needs a whole quantity of 1 or more.');
        return;
      }
      const option = options.find((entry) => entry.id === item.productId);
      if (option && quantity > option.available) {
        setError(`Only ${option.available} left of ${option.label.split(' · ')[0]}.`);
        return;
      }
    }

    onSave({
      ...order,
      customerName: cleanName,
      status,
      items: buildLines(),
      total: previewTotal,
    });
  }

  return (
    <div
      class="dialog-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div class="dialog" role="dialog" aria-modal="true" aria-labelledby="order-dialog-title">
        <div class="dialog__header">
          <div>
            <p class="eyebrow">{isNew ? 'New order' : 'Edit order'}</p>
            <h2 id="order-dialog-title">{isNew ? 'New order' : order.id}</h2>
          </div>
          <button
            type="button"
            class="icon-button"
            onClick={onClose}
            aria-label="Close order form"
          >
            <CloseIcon />
          </button>
        </div>

        <form class="dialog__form" onSubmit={handleSubmit} noValidate>
          <div class="form-grid">
            <div class="form-field form-field--wide">
              <label for="order-customer">Customer name</label>
              <input
                ref={nameRef}
                id="order-customer"
                type="text"
                value={customerName}
                maxLength={60}
                onInput={(event) => {
                  setCustomerName(event.currentTarget.value);
                  setError('');
                }}
              />
            </div>

            <div class="form-field">
              <label for="order-status">Status</label>
              <select
                id="order-status"
                value={status}
                onChange={(event) => setStatus(event.currentTarget.value as OrderStatus)}
              >
                {ORDER_STATUSES.map((option) => (
                  <option key={option} value={option}>
                    {ORDER_STATUS_LABELS[option]}
                  </option>
                ))}
              </select>
            </div>

            <div class="form-field">
              <label for="order-total">Total</label>
              <input id="order-total" type="text" value={formatMoney(previewTotal)} readOnly />
            </div>
          </div>

          <div class="order-items-editor">
            <div class="order-items-editor__head">
              <span class="eyebrow">Pieces</span>
              <button
                type="button"
                class="button button--outline button--small"
                onClick={addItem}
                disabled={!canAddItem}
              >
                <PlusIcon />
                Add piece
              </button>
            </div>

            {items.length === 0 ? (
              <p class="order-items-editor__empty">
                No pieces yet. Use <strong>Add piece</strong> to choose from your stock.
              </p>
            ) : (
              items.map((item, index) => {
                const rowOptions = optionsForRow(item);
                const current = options.find((option) => option.id === item.productId);
                return (
                  <div class="order-item-row" key={`${item.productId}-${index}`}>
                    <label class="order-item-row__product">
                      <span class="sr-only">Piece</span>
                      <select
                        value={item.productId}
                        aria-label={`Piece ${index + 1}`}
                        onChange={(event) =>
                          updateItem(index, {
                            productId: event.currentTarget.value,
                            quantity: '1',
                          })
                        }
                      >
                        {rowOptions.map((option) => (
                          <option key={option.id} value={option.id}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label class="order-item-row__quantity">
                      <span class="sr-only">Quantity</span>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        max={Number.isFinite(current?.available ?? 0) ? current?.available : undefined}
                        aria-label={`Quantity ${index + 1}`}
                        value={item.quantity}
                        onInput={(event) =>
                          updateItem(index, { quantity: event.currentTarget.value })
                        }
                      />
                    </label>
                    <button
                      type="button"
                      class="button button--ghost button--small"
                      onClick={() => removeItem(index)}
                      aria-label={`Remove piece ${index + 1}`}
                    >
                      <TrashIcon />
                    </button>
                  </div>
                );
              })
            )}
          </div>

          {error && (
            <div class="form-error" role="alert">
              <AlertIcon />
              <span>{error}</span>
            </div>
          )}

          <div class="dialog__actions">
            <button type="button" class="button button--ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" class="button button--primary">
              Save order
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

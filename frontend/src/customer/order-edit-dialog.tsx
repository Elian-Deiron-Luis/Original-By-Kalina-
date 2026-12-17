import { useEffect, useRef, useState } from 'preact/hooks';
import { formatMoney, type Order, type Product } from '../shared/demo-data';
import { AlertIcon, CloseIcon, TrashIcon } from '../shared/icons';
import type { CustomerOrderEdit } from './store';

type OrderEditDialogProps = {
  order: Order;
  products: Product[];
  onSave: (edit: CustomerOrderEdit) => Promise<Order | null>;
  onClose: () => void;
};

type ItemDraft = { productId: string; quantity: string };

export function OrderEditDialog({ order, products, onSave, onClose }: OrderEditDialogProps) {
  const [items, setItems] = useState<ItemDraft[]>(() =>
    order.items.map((item) => ({ productId: item.productId, quantity: String(item.quantity) })),
  );
  const [meetDate, setMeetDate] = useState(order.meetAt ?? '');
  const [meetPlace, setMeetPlace] = useState(order.meetPlace ?? '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    dialogRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  function availableFor(productId: string): number {
    const product = products.find((item) => item.id === productId);
    const reserved = order.items
      .filter((item) => item.productId === productId)
      .reduce((sum, item) => sum + item.quantity, 0);
    return (product?.stock ?? 0) + reserved;
  }

  const previewTotal = items.reduce((sum, item) => {
    const product = products.find((entry) => entry.id === item.productId);
    const oldLine = order.items.find((line) => line.productId === item.productId);
    return sum + (product?.price ?? oldLine?.unitPrice ?? 0) * (Number(item.quantity) || 0);
  }, 0);

  async function handleSave() {
    if (saving) return;
    const clean = items.map((item) => ({
      productId: item.productId,
      quantity: Number(item.quantity),
    }));

    if (clean.length === 0) {
      setError('Keep at least one piece in the order.');
      return;
    }

    if (clean.some((item) => !Number.isInteger(item.quantity) || item.quantity < 1)) {
      setError('Every piece needs a whole quantity of 1 or more.');
      return;
    }

    const ids = clean.map((item) => item.productId);
    if (new Set(ids).size !== ids.length) {
      setError('You picked the same piece twice. Remove one of them.');
      return;
    }

    const tooMuch = clean.find((item) => item.quantity > availableFor(item.productId));
    if (tooMuch) {
      const name = products.find((entry) => entry.id === tooMuch.productId)?.name ?? 'this piece';
      setError(`Only ${availableFor(tooMuch.productId)} left of ${name}.`);
      return;
    }

    setSaving(true);
    try {
      const updated = await onSave({
        items: clean,
        meetDate: order.payment === 'cash' ? meetDate : undefined,
        meetPlace: order.payment === 'cash' ? meetPlace.trim() : undefined,
      });
      if (!updated) {
        setError('We could not save the order. Check the quantities and try again.');
        return;
      }
      setError('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'We could not save the order. Try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      class="shop-dialog-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        class="shop-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-edit-title"
        tabIndex={-1}
        ref={dialogRef}
      >
        <div class="shop-dialog__head">
          <p class="eyebrow">Your order</p>
          <h2 id="order-edit-title">Edit {order.id}</h2>
          <button type="button" class="shop-dialog__close" onClick={onClose} aria-label="Close">
            <CloseIcon />
          </button>
        </div>

        <div class="purchase-body">
          <p class="purchase-note">
            Change the piece or how many you want, or remove it. Stock is updated when you save.
          </p>

          <div class="order-edit-list">
            {items.map((item, index) => {
              const product = products.find((entry) => entry.id === item.productId);
              const oldLine = order.items.find((line) => line.productId === item.productId);
              const name = product?.name ?? oldLine?.name ?? 'Removed piece';
              const price = product?.price ?? oldLine?.unitPrice ?? 0;
              const available = availableFor(item.productId);
              const usedElsewhere = new Set(
                items
                  .filter((_, itemIndex) => itemIndex !== index)
                  .map((entry) => entry.productId),
              );
              const options = products.map((entry) => ({
                id: entry.id,
                name: entry.name,
                disabled: entry.id !== item.productId && usedElsewhere.has(entry.id),
              }));
              if (item.productId && !options.some((entry) => entry.id === item.productId)) {
                options.unshift({
                  id: item.productId,
                  name: oldLine?.name ?? 'Current piece',
                  disabled: false,
                });
              }
              return (
                <div class="order-edit-row" key={`${item.productId}-${index}`}>
                  <div class="order-edit-row__copy">
                    <label class="order-edit-row__product">
                      <span class="sr-only">Piece for line {index + 1}</span>
                      <select
                        value={item.productId}
                        onChange={(event) => {
                          const value = event.currentTarget.value;
                          setItems((current) =>
                            current.map((entry, itemIndex) =>
                              itemIndex === index ? { ...entry, productId: value } : entry,
                            ),
                          );
                          setError('');
                        }}
                      >
                        {options.map((option) => (
                          <option key={option.id} value={option.id} disabled={option.disabled}>
                            {option.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <span>
                      {formatMoney(price)} each · {available} available
                    </span>
                  </div>
                  <label class="order-edit-row__qty">
                    <span class="sr-only">Quantity for {name}</span>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      max={available}
                      value={item.quantity}
                      onInput={(event) => {
                        const value = event.currentTarget.value;
                        setItems((current) =>
                          current.map((entry, itemIndex) =>
                            itemIndex === index ? { ...entry, quantity: value } : entry,
                          ),
                        );
                        setError('');
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    class="button button--ghost button--small"
                    aria-label={`Remove ${name}`}
                    onClick={() => {
                      setItems((current) =>
                        current.filter((_, itemIndex) => itemIndex !== index),
                      );
                      setError('');
                    }}
                  >
                    <TrashIcon />
                  </button>
                </div>
              );
            })}
          </div>

          {order.payment === 'cash' && (
            <div class="purchase-grid">
              <label class="purchase-field">
                <span>Date</span>
                <input
                  type="date"
                  value={meetDate}
                  onInput={(event) => setMeetDate(event.currentTarget.value)}
                />
              </label>
              <label class="purchase-field">
                <span>Place</span>
                <input
                  type="text"
                  maxLength={80}
                  value={meetPlace}
                  onInput={(event) => setMeetPlace(event.currentTarget.value)}
                />
              </label>
            </div>
          )}

          {order.payment === 'card' && (
            <p class="purchase-note">
              Payment: card to the BHD account (<strong>12096370019</strong>).
            </p>
          )}

          {error && (
            <p class="purchase-error" role="alert">
              <AlertIcon />
              {error}
            </p>
          )}

          <div class="purchase-total">
            <span>New total</span>
            <strong>{formatMoney(previewTotal)}</strong>
            <small>
              {items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0)} pieces
            </small>
          </div>

          <div class="shop-dialog__actions">
            <button type="button" class="button button--ghost" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              class="button button--primary"
              disabled={saving}
              onClick={() => void handleSave()}
            >
              {saving ? 'Saving...' : 'Save order'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

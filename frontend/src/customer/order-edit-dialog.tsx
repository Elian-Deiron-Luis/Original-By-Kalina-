import { useEffect, useRef, useState } from 'preact/hooks';
import {
  formatMoney,
  requiresSizeAndColor,
  type Order,
  type Product,
} from '../shared/demo-data';
import { AlertIcon, CloseIcon, TrashIcon } from '../shared/icons';
import { getCopy, localizeError, type Lang } from './i18n';
import type { CustomerOrderEdit } from './store';

type OrderEditDialogProps = {
  order: Order;
  products: Product[];
  lang: Lang;
  onSave: (edit: CustomerOrderEdit) => Promise<Order | null>;
  onClose: () => void;
};

type ItemDraft = { productId: string; quantity: string; size: string; color: string };

export function OrderEditDialog({
  order,
  products,
  lang,
  onSave,
  onClose,
}: OrderEditDialogProps) {
  const t = getCopy(lang);
  const [items, setItems] = useState<ItemDraft[]>(() =>
    order.items.map((item) => ({
      productId: item.productId,
      quantity: String(item.quantity),
      size: item.size ?? '',
      color: item.color ?? '',
    })),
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
      size: item.size.trim(),
      color: item.color.trim(),
    }));

    if (clean.length === 0) {
      setError(t.orderEdit.keepOne);
      return;
    }

    if (clean.some((item) => !Number.isInteger(item.quantity) || item.quantity < 1)) {
      setError(t.orderEdit.wholeQuantity);
      return;
    }

    for (const item of clean) {
      const product = products.find((entry) => entry.id === item.productId);
      if (!product || !requiresSizeAndColor(product.category)) continue;
      if (!item.size || !product.sizes.includes(item.size)) {
        setError(t.orderEdit.sizeError(product.name));
        return;
      }
      if (!item.color || !product.colors.includes(item.color)) {
        setError(t.orderEdit.colorError(product.name));
        return;
      }
    }

    const totals = new Map<string, number>();
    for (const item of clean) {
      totals.set(item.productId, (totals.get(item.productId) ?? 0) + item.quantity);
    }
    for (const [productId, quantity] of totals) {
      if (quantity <= availableFor(productId)) continue;
      const name = products.find((entry) => entry.id === productId)?.name ?? '—';
      setError(t.orderEdit.onlyLeft(availableFor(productId), name));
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
        setError(t.orderEdit.saveFailedCheck);
        return;
      }
      setError('');
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? localizeError(err.message, lang) : t.orderEdit.saveFailed,
      );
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
          <p class="eyebrow">{t.orderEdit.eyebrow}</p>
          <h2 id="order-edit-title">{t.orderEdit.title(order.id)}</h2>
          <button
            type="button"
            class="shop-dialog__close"
            onClick={onClose}
            aria-label={t.common.close}
          >
            <CloseIcon />
          </button>
        </div>

        <div class="purchase-body">
          <p class="purchase-note">{t.orderEdit.note}</p>

          <div class="order-edit-list">
            {items.map((item, index) => {
              const product = products.find((entry) => entry.id === item.productId);
              const oldLine =
                order.items.find(
                  (line) =>
                    line.productId === item.productId &&
                    (line.size ?? '') === item.size &&
                    (line.color ?? '') === item.color,
                ) ?? order.items.find((line) => line.productId === item.productId);
              const name = product?.name ?? oldLine?.name ?? t.orderEdit.removedPiece;
              const price = product?.price ?? oldLine?.unitPrice ?? 0;
              const available = availableFor(item.productId);
              const needsVariant = product ? requiresSizeAndColor(product.category) : false;
              const meta = t.purchase.variant(item.size, item.color);
              const sizeOptions = product?.sizes ?? [];
              const colorOptions = product?.colors ?? [];
              return (
                <div
                  class="order-edit-row"
                  key={`${item.productId}-${item.size}-${item.color}-${index}`}
                >
                  <div class="order-edit-row__copy">
                    <strong>{name}</strong>
                    {needsVariant ? (
                      <div class="order-edit-row__variants">
                        <select
                          aria-label={t.orderEdit.sizeAria(name)}
                          value={item.size}
                          onChange={(event) => {
                            const value = event.currentTarget.value;
                            setItems((current) =>
                              current.map((entry, itemIndex) =>
                                itemIndex === index ? { ...entry, size: value } : entry,
                              ),
                            );
                            setError('');
                          }}
                        >
                          <option value="">
                            {sizeOptions.length > 0 ? t.purchase.chooseSize : t.purchase.noSizes}
                          </option>
                          {sizeOptions.map((option) => (
                            <option key={option} value={option}>
                              {option}
                            </option>
                          ))}
                        </select>
                        <select
                          aria-label={t.orderEdit.colorAria(name)}
                          value={item.color}
                          onChange={(event) => {
                            const value = event.currentTarget.value;
                            setItems((current) =>
                              current.map((entry, itemIndex) =>
                                itemIndex === index ? { ...entry, color: value } : entry,
                              ),
                            );
                            setError('');
                          }}
                        >
                          <option value="">
                            {colorOptions.length > 0
                              ? t.purchase.chooseColor
                              : t.purchase.noColors}
                          </option>
                          {colorOptions.map((option) => (
                            <option key={option} value={option}>
                              {option}
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      meta && <span>{meta}</span>
                    )}
                    <span>{t.orderEdit.eachAvailable(formatMoney(price), available)}</span>
                  </div>
                  <label class="order-edit-row__qty">
                    <span class="sr-only">{t.orderEdit.quantityAria(name)}</span>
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
                    aria-label={t.orderEdit.removeAria(name)}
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
                <span>{t.orderEdit.meetDate}</span>
                <input
                  type="date"
                  value={meetDate}
                  onInput={(event) => setMeetDate(event.currentTarget.value)}
                />
              </label>
              <label class="purchase-field">
                <span>{t.orderEdit.meetPlace}</span>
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
              {t.orderEdit.cardPaymentStrong} (<strong>12096370019</strong>).
            </p>
          )}

          {error && (
            <p class="purchase-error" role="alert">
              <AlertIcon />
              {error}
            </p>
          )}

          <div class="purchase-total">
            <span>{t.orderEdit.newTotal}</span>
            <strong>{formatMoney(previewTotal)}</strong>
            <small>
              {t.orderEdit.pieces(
                items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0),
              )}
            </small>
          </div>

          <div class="shop-dialog__actions">
            <button type="button" class="button button--ghost" onClick={onClose}>
              {t.common.cancel}
            </button>
            <button
              type="button"
              class="button button--primary"
              disabled={saving}
              onClick={() => void handleSave()}
            >
              {saving ? t.common.saving : t.orderEdit.save}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

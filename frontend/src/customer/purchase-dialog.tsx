import { useEffect, useRef, useState } from 'preact/hooks';
import { formatMoney, requiresSizeAndColor, type Order, type Product } from '../shared/demo-data';
import { ArrowRightIcon, CheckIcon, CloseIcon } from '../shared/icons';
import { BankTable } from './bank-table';
import { getCopy, localeFor, localizeError, type Lang } from './i18n';

export type PlaceOrderInput = {
  quantity: number;
  size: string;
  color: string;
  payment: 'card' | 'cash';
  meetDate: string;
  meetPlace: string;
  customerName: string;
};

type PurchaseDialogProps = {
  product: Product;
  lang: Lang;
  onPlaceOrder: (input: PlaceOrderInput) => Promise<Order | null>;
  onClose: () => void;
};

type Payment = 'card' | 'cash';
type Step = 'details' | Payment | 'done';

function todayValue(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

function prettyDate(value: string, lang: Lang): string {
  const date = new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(localeFor(lang), {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function PurchaseDialog({ product, lang, onPlaceOrder, onClose }: PurchaseDialogProps) {
  const t = getCopy(lang);
  const [step, setStep] = useState<Step>('details');
  const [placed, setPlaced] = useState<Order | null>(null);
  const [quantity, setQuantity] = useState('1');
  const [size, setSize] = useState('');
  const [color, setColor] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [payment, setPayment] = useState<Payment>('card');
  const [meetDate, setMeetDate] = useState('');
  const [meetPlace, setMeetPlace] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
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

  const quantityNumber = Number(quantity);
  const validQuantity =
    Number.isInteger(quantityNumber) && quantityNumber > 0 ? quantityNumber : 0;
  const total = product.price * validQuantity;
  const needsVariant = requiresSizeAndColor(product.category);
  const hasSizes = product.sizes.length > 0;
  const hasColors = product.colors.length > 0;
  const canOrder = !needsVariant || (hasSizes && hasColors);
  const variantText =
    needsVariant && size && color ? t.purchase.variant(size, color) : '';

  function handleContinue() {
    if (!customerName.trim()) {
      setError(t.purchase.nameError);
      return;
    }
    if (validQuantity < 1) {
      setError(t.purchase.quantityError);
      return;
    }
    if (validQuantity > product.stock) {
      setError(t.purchase.stockError(product.stock));
      return;
    }
    if (needsVariant) {
      if (!hasSizes || !hasColors) {
        setError(t.purchase.notReady);
        return;
      }
      if (!size || !product.sizes.includes(size)) {
        setError(t.purchase.sizeError);
        return;
      }
      if (!color || !product.colors.includes(color)) {
        setError(t.purchase.colorError);
        return;
      }
    }
    setError('');
    setStep(payment);
  }

  async function finishOrder() {
    if (submitting) return;
    setSubmitting(true);
    try {
      const order = await onPlaceOrder({
        quantity: validQuantity,
        size: needsVariant ? size : '',
        color: needsVariant ? color : '',
        payment,
        meetDate: payment === 'cash' ? meetDate : '',
        meetPlace: payment === 'cash' ? meetPlace.trim() : '',
        customerName: customerName.trim(),
      });
      if (!order) {
        setError(t.purchase.soldOutError);
        return;
      }
      setError('');
      setPlaced(order);
      setStep('done');
    } catch (err) {
      setError(
        err instanceof Error ? localizeError(err.message, lang) : t.purchase.placeError,
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleCashConfirm() {
    if (!meetDate) {
      setError(t.purchase.meetDateError);
      return;
    }
    if (!meetPlace.trim()) {
      setError(t.purchase.meetPlaceError);
      return;
    }
    void finishOrder();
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
        aria-labelledby="purchase-title"
        tabIndex={-1}
        ref={dialogRef}
      >
        <div class="shop-dialog__head">
          <p class="eyebrow">
            {step === 'done'
              ? t.purchase.eyebrowDone
              : step === 'details'
                ? t.purchase.eyebrowDetails
                : t.purchase.eyebrowNext}
          </p>
          <h2 id="purchase-title">
            {step === 'details'
              ? product.name
              : step === 'cash'
                ? t.purchase.titleCash
                : step === 'card'
                  ? t.purchase.titleCard
                  : t.purchase.titleDone}
          </h2>
          <button
            type="button"
            class="shop-dialog__close"
            onClick={onClose}
            aria-label={t.common.close}
          >
            <CloseIcon />
          </button>
        </div>

        {step === 'details' && (
          <div class="purchase-body">
            <div class="purchase-piece">
              <img src={product.image} alt="" />
              <div>
                <strong>{product.name}</strong>
                <span>{product.details}</span>
                <span class="purchase-piece__price">
                  {formatMoney(product.price)} {t.purchase.each}
                </span>
              </div>
            </div>

            {needsVariant && (
              <>
                {!canOrder && <p class="purchase-note">{t.purchase.notReadyNote}</p>}
                <div class="purchase-grid">
                  <label class="purchase-field">
                    <span>{t.purchase.sizeLabel}</span>
                    <select
                      value={size}
                      disabled={!hasSizes}
                      onChange={(event) => {
                        setSize(event.currentTarget.value);
                        setError('');
                      }}
                    >
                      <option value="">
                        {hasSizes ? t.purchase.chooseSize : t.purchase.noSizes}
                      </option>
                      {product.sizes.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label class="purchase-field">
                    <span>{t.purchase.colorLabel}</span>
                    <select
                      value={color}
                      disabled={!hasColors}
                      onChange={(event) => {
                        setColor(event.currentTarget.value);
                        setError('');
                      }}
                    >
                      <option value="">
                        {hasColors ? t.purchase.chooseColor : t.purchase.noColors}
                      </option>
                      {product.colors.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </>
            )}

            <label class="purchase-field">
              <span>{t.purchase.yourName}</span>
              <input
                type="text"
                maxLength={60}
                placeholder={t.purchase.namePlaceholder}
                value={customerName}
                onInput={(event) => {
                  setCustomerName(event.currentTarget.value);
                  setError('');
                }}
              />
            </label>

            <div class="purchase-grid">
              <label class="purchase-field">
                <span>{t.purchase.quantityLabel}</span>
                <input
                  type="number"
                  min="1"
                  max={product.stock}
                  step="1"
                  value={quantity}
                  onInput={(event) => {
                    setQuantity(event.currentTarget.value);
                    setError('');
                  }}
                />
                <small>{t.purchase.stockLeft(product.stock)}</small>
              </label>

              <div class="purchase-total" aria-live="polite">
                <span>{t.purchase.total}</span>
                <strong>{formatMoney(total)}</strong>
                <small>
                  {validQuantity > 0
                    ? `${validQuantity} × ${formatMoney(product.price)}`
                    : t.purchase.chooseQuantity}
                </small>
              </div>
            </div>

            <fieldset class="purchase-payment">
              <legend>{t.purchase.paymentLegend}</legend>
              <label class={`payment-option ${payment === 'card' ? 'payment-option--active' : ''}`}>
                <input
                  type="radio"
                  name="payment"
                  value="card"
                  checked={payment === 'card'}
                  onChange={() => setPayment('card')}
                />
                <span>{t.purchase.card}</span>
                <small>{t.purchase.cardHint}</small>
              </label>
              <label class={`payment-option ${payment === 'cash' ? 'payment-option--active' : ''}`}>
                <input
                  type="radio"
                  name="payment"
                  value="cash"
                  checked={payment === 'cash'}
                  onChange={() => setPayment('cash')}
                />
                <span>{t.purchase.cash}</span>
                <small>{t.purchase.cashHint}</small>
              </label>
            </fieldset>

            {error && (
              <p class="purchase-error" role="alert">
                {error}
              </p>
            )}

            <div class="shop-dialog__actions">
              <button type="button" class="button button--ghost" onClick={onClose}>
                {t.common.cancel}
              </button>
              <button
                type="button"
                class="button button--primary"
                disabled={!canOrder}
                onClick={handleContinue}
              >
                {t.purchase.continue}
                <ArrowRightIcon />
              </button>
            </div>
          </div>
        )}

        {(step === 'cash' || step === 'card') && (
          <div class="purchase-body">
            <div class="purchase-line">
              <img src={product.image} alt="" />
              <div>
                <strong>{product.name}</strong>
                {variantText && <span>{variantText}</span>}
                <span>
                  {validQuantity} × {formatMoney(product.price)}
                </span>
              </div>
              <strong class="purchase-line__total">{formatMoney(total)}</strong>
            </div>

            {step === 'cash' ? (
              <>
                <p class="purchase-note">
                  <strong>{t.purchase.cashPayStrong(formatMoney(total))}</strong>{' '}
                  {t.purchase.cashNoteTail}
                </p>
                <div class="purchase-grid">
                  <label class="purchase-field">
                    <span>{t.purchase.meetDate}</span>
                    <input
                      type="date"
                      min={todayValue()}
                      value={meetDate}
                      onInput={(event) => {
                        setMeetDate(event.currentTarget.value);
                        setError('');
                      }}
                    />
                  </label>
                  <label class="purchase-field">
                    <span>{t.purchase.meetPlace}</span>
                    <input
                      type="text"
                      maxLength={80}
                      placeholder={t.purchase.meetPlacePlaceholder}
                      value={meetPlace}
                      onInput={(event) => {
                        setMeetPlace(event.currentTarget.value);
                        setError('');
                      }}
                    />
                  </label>
                </div>
              </>
            ) : (
              <>
                <p class="purchase-note">
                  <strong>{t.purchase.sendStrong(formatMoney(total))}</strong>{' '}
                  {t.purchase.bankNoteTail}
                </p>
                <BankTable lang={lang} />
              </>
            )}

            {error && (
              <p class="purchase-error" role="alert">
                {error}
              </p>
            )}

            <div class="shop-dialog__actions">
              <button
                type="button"
                class="button button--ghost"
                onClick={() => {
                  setError('');
                  setStep('details');
                }}
              >
                {t.common.back}
              </button>
              {step === 'cash' ? (
                <button
                  type="button"
                  class="button button--primary"
                  disabled={submitting}
                  onClick={handleCashConfirm}
                >
                  {submitting ? t.common.saving : t.purchase.confirm}
                </button>
              ) : (
                <button
                  type="button"
                  class="button button--primary"
                  disabled={submitting}
                  onClick={() => void finishOrder()}
                >
                  {submitting ? t.common.saving : t.purchase.understand}
                </button>
              )}
            </div>
          </div>
        )}

        {step === 'done' && (
          <div class="purchase-body purchase-done">
            <span class="purchase-done__badge" aria-hidden="true">
              <CheckIcon />
            </span>
            <p>
              {placed ? t.purchase.orderPrefix(placed.id) : ''}
              {payment === 'cash'
                ? t.purchase.summaryCash(
                    validQuantity,
                    product.name,
                    variantText,
                    formatMoney(total),
                    prettyDate(meetDate, lang),
                    meetPlace.trim(),
                  )
                : t.purchase.summaryCard(
                    validQuantity,
                    product.name,
                    variantText,
                    formatMoney(total),
                  )}
            </p>
            <p class="purchase-demo-note">{t.purchase.demoNote}</p>
            {payment === 'card' && <BankTable lang={lang} />}
            <button type="button" class="button button--primary" onClick={onClose}>
              {t.purchase.backToCatalog}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

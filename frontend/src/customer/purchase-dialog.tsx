import { useEffect, useRef, useState } from 'preact/hooks';
import { formatMoney, type Order, type Product } from '../shared/demo-data';
import { ArrowRightIcon, CheckIcon, CloseIcon } from '../shared/icons';

export type PlaceOrderInput = {
  quantity: number;
  payment: 'card' | 'cash';
  meetDate: string;
  meetPlace: string;
  customerName: string;
};

type PurchaseDialogProps = {
  product: Product;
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

function prettyDate(value: string): string {
  const date = new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function PurchaseDialog({ product, onPlaceOrder, onClose }: PurchaseDialogProps) {
  const [step, setStep] = useState<Step>('details');
  const [placed, setPlaced] = useState<Order | null>(null);
  const [quantity, setQuantity] = useState('1');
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

  function handleContinue() {
    if (!customerName.trim()) {
      setError('Write your name, so the owner knows who ordered.');
      return;
    }
    if (validQuantity < 1) {
      setError('Choose how many pieces you want.');
      return;
    }
    if (validQuantity > product.stock) {
      setError(`Only ${product.stock} left in stock.`);
      return;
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
        payment,
        meetDate: payment === 'cash' ? meetDate : '',
        meetPlace: payment === 'cash' ? meetPlace.trim() : '',
        customerName: customerName.trim(),
      });
      if (!order) {
        setError('Sorry, this piece just sold out. Close this window and pick another.');
        return;
      }
      setError('');
      setPlaced(order);
      setStep('done');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'We could not place the order. Try again.');
    } finally {
      setSubmitting(false);
    }
  }

  function handleCashConfirm() {
    if (!meetDate) {
      setError('Pick the day you want to meet.');
      return;
    }
    if (!meetPlace.trim()) {
      setError('Write where you want to meet.');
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
            {step === 'done' ? 'Order summary' : step === 'details' ? 'Buy a piece' : 'Next step'}
          </p>
          <h2 id="purchase-title">
            {step === 'details'
              ? product.name
              : step === 'cash'
                ? 'When and where should we meet?'
                : step === 'card'
                  ? 'Pay by card'
                  : 'Thank you!'}
          </h2>
          <button type="button" class="shop-dialog__close" onClick={onClose} aria-label="Close">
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
                <span class="purchase-piece__price">{formatMoney(product.price)} each</span>
              </div>
            </div>

            <label class="purchase-field">
              <span>Your name</span>
              <input
                type="text"
                maxLength={60}
                placeholder="e.g. Ana Pérez"
                value={customerName}
                onInput={(event) => {
                  setCustomerName(event.currentTarget.value);
                  setError('');
                }}
              />
            </label>

            <div class="purchase-grid">
              <label class="purchase-field">
                <span>How many do you want?</span>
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
                <small>
                  {product.stock === 1 ? 'Only 1 left in stock' : `Only ${product.stock} left in stock`}
                </small>
              </label>

              <div class="purchase-total" aria-live="polite">
                <span>Total</span>
                <strong>{formatMoney(total)}</strong>
                <small>
                  {validQuantity > 0
                    ? `${validQuantity} × ${formatMoney(product.price)}`
                    : 'Choose a quantity'}
                </small>
              </div>
            </div>

            <fieldset class="purchase-payment">
              <legend>How will you pay?</legend>
              <label class={`payment-option ${payment === 'card' ? 'payment-option--active' : ''}`}>
                <input
                  type="radio"
                  name="payment"
                  value="card"
                  checked={payment === 'card'}
                  onChange={() => setPayment('card')}
                />
                <span>Card</span>
                <small>BHD bank transfer</small>
              </label>
              <label class={`payment-option ${payment === 'cash' ? 'payment-option--active' : ''}`}>
                <input
                  type="radio"
                  name="payment"
                  value="cash"
                  checked={payment === 'cash'}
                  onChange={() => setPayment('cash')}
                />
                <span>Cash</span>
                <small>Meet in person</small>
              </label>
            </fieldset>

            {error && (
              <p class="purchase-error" role="alert">
                {error}
              </p>
            )}

            <div class="shop-dialog__actions">
              <button type="button" class="button button--ghost" onClick={onClose}>
                Cancel
              </button>
              <button type="button" class="button button--primary" onClick={handleContinue}>
                Continue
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
                <span>
                  {validQuantity} × {formatMoney(product.price)}
                </span>
              </div>
              <strong class="purchase-line__total">{formatMoney(total)}</strong>
            </div>

            {step === 'cash' ? (
              <>
                <p class="purchase-note">
                  You will pay <strong>{formatMoney(total)} in cash</strong> when you meet. Pick a
                  day and a place.
                </p>
                <div class="purchase-grid">
                  <label class="purchase-field">
                    <span>Date</span>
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
                    <span>Place</span>
                    <input
                      type="text"
                      maxLength={80}
                      placeholder="e.g. The studio, Santo Domingo"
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
                  Send <strong>{formatMoney(total)}</strong> to this BHD account and keep your
                  receipt.
                </p>
                <dl class="bank-table">
                  <div>
                    <dt>Bank</dt>
                    <dd>BHD</dd>
                  </div>
                  <div>
                    <dt>Account number</dt>
                    <dd class="bank-table__number">12096370019</dd>
                  </div>
                  <div>
                    <dt>Account name</dt>
                    <dd>Stanislav Kalina</dd>
                  </div>
                  <div>
                    <dt>Reference</dt>
                    <dd class="bank-table__number">402-2232873-0</dd>
                  </div>
                </dl>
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
                Back
              </button>
              {step === 'cash' ? (
                <button
                  type="button"
                  class="button button--primary"
                  disabled={submitting}
                  onClick={handleCashConfirm}
                >
                  {submitting ? 'Saving...' : 'Confirm'}
                </button>
              ) : (
                <button
                  type="button"
                  class="button button--primary"
                  disabled={submitting}
                  onClick={() => void finishOrder()}
                >
                  {submitting ? 'Saving...' : 'I understand'}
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
              {placed ? `Order ${placed.id}: ` : ''}
              {payment === 'cash'
                ? `You chose ${validQuantity} × ${product.name} for ${formatMoney(total)}, to pay in cash on ${prettyDate(meetDate)} at ${meetPlace.trim()}.`
                : `You chose ${validQuantity} × ${product.name} for ${formatMoney(total)}, to pay by card to the BHD account.`}
            </p>
            <p class="purchase-demo-note">
              The order is saved for the owner. No payment was taken online. If you order more
              pieces, they are added to this order until the owner starts packing it.
            </p>
            <button type="button" class="button button--primary" onClick={onClose}>
              Back to the catalog
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

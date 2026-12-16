import { useEffect, useState } from "preact/hooks";
import {
  computeShipping,
  formatMoney,
  type CartLine,
  type Order,
  type Product,
  type StoreSettings,
} from "../../../shared/types";
import { placeOrder } from "../api";
import { IconBag, IconCheck, IconClose, IconMinus, IconPlus, IconTrash } from "./Icons";

interface CartDrawerProps {
  open: boolean;
  cart: CartLine[];
  products: Product[];
  settings: StoreSettings;
  onClose: () => void;
  onSetQuantity: (productId: number, size: string, quantity: number) => void;
  onRemove: (productId: number, size: string) => void;
  onOrderPlaced: (order: Order) => void;
}

type Step = "cart" | "checkout" | "success";

export function CartDrawer({
  open,
  cart,
  products,
  settings,
  onClose,
  onSetQuantity,
  onRemove,
  onOrderPlaced,
}: CartDrawerProps) {
  const [step, setStep] = useState<Step>("cart");
  const [order, setOrder] = useState<Order | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) {
      setError("");
      setSubmitting(false);
      if (step === "success") {
        setStep("cart");
        setOrder(null);
        setName("");
        setPhone("");
        setEmail("");
        setNote("");
      } else {
        setStep("cart");
      }
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const lines = cart.map((line) => {
    const product = products.find((p) => p.id === line.productId);
    return {
      ...line,
      name: product?.name ?? line.name,
      priceCents: product?.price_cents ?? line.priceCents,
      stock: product?.stock ?? line.quantity,
    };
  });

  const itemCount = lines.reduce((sum, line) => sum + line.quantity, 0);
  const subtotal = lines.reduce((sum, line) => sum + line.priceCents * line.quantity, 0);
  const shipping = computeShipping(subtotal, settings);
  const total = subtotal + shipping;
  const symbol = settings.currency_symbol;

  const freeThreshold = settings.free_shipping_from_cents;
  const missingForFree = freeThreshold > 0 && subtotal > 0 && subtotal < freeThreshold ? freeThreshold - subtotal : 0;

  async function handleSubmit(event: Event) {
    event.preventDefault();
    setError("");
    if (!name.trim()) {
      setError("Please enter your name.");
      return;
    }
    if (!phone.trim()) {
      setError("Please enter your phone number.");
      return;
    }
    setSubmitting(true);
    try {
      const created = await placeOrder({
        customer_name: name.trim(),
        customer_phone: phone.trim(),
        customer_email: email.trim(),
        note: note.trim(),
        items: cart.map((line) => ({
          product_id: line.productId,
          size: line.size,
          quantity: line.quantity,
        })),
      });
      setOrder(created);
      setStep("success");
      onOrderPlaced(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div class={`drawer-root${open ? " is-open" : ""}`} aria-hidden={!open}>
      <div class="drawer-overlay" onClick={onClose} />
      <aside class="drawer" role="dialog" aria-modal="true" aria-label="Shopping cart">
        <div class="drawer-head">
          <h2>
            {step === "cart" && `Your cart${itemCount > 0 ? ` (${itemCount})` : ""}`}
            {step === "checkout" && "Checkout"}
            {step === "success" && "Order confirmed"}
          </h2>
          <button type="button" class="icon-button" onClick={onClose} aria-label="Close cart">
            <IconClose />
          </button>
        </div>

        {step === "cart" && (
          <div class="drawer-body">
            {lines.length === 0 ? (
              <div class="cart-empty">
                <span class="cart-empty-icon">
                  <IconBag size={30} />
                </span>
                <h3>Your cart is empty</h3>
                <p>Add a few pieces you love and they will show up here.</p>
                <button
                  type="button"
                  class="btn btn-primary"
                  onClick={() => {
                    onClose();
                    document.getElementById("catalog")?.scrollIntoView({ behavior: "smooth" });
                  }}
                >
                  Browse catalog
                </button>
              </div>
            ) : (
              <>
                <ul class="cart-lines">
                  {lines.map((line) => (
                    <li class="cart-line" key={`${line.productId}-${line.size}`}>
                      <img
                        src={line.imageUrl || "/products/tshirt-1.svg"}
                        alt=""
                        onError={(event) => {
                          const img = event.currentTarget as HTMLImageElement;
                          if (!img.dataset.fallback) {
                            img.dataset.fallback = "1";
                            img.src = "/products/tshirt-1.svg";
                          }
                        }}
                      />
                      <div class="cart-line-info">
                        <strong>{line.name}</strong>
                        <span class="cart-line-meta">
                          {line.size ? `Size ${line.size} · ` : ""}
                          {formatMoney(line.priceCents, symbol)} each
                        </span>
                        <div class="qty-row">
                          <button
                            type="button"
                            class="qty-btn"
                            aria-label={`Less ${line.name}`}
                            disabled={line.quantity <= 1}
                            onClick={() => onSetQuantity(line.productId, line.size, line.quantity - 1)}
                          >
                            <IconMinus size={14} />
                          </button>
                          <span class="qty-value">{line.quantity}</span>
                          <button
                            type="button"
                            class="qty-btn"
                            aria-label={`More ${line.name}`}
                            disabled={line.quantity >= line.stock}
                            onClick={() => onSetQuantity(line.productId, line.size, line.quantity + 1)}
                          >
                            <IconPlus size={14} />
                          </button>
                          {line.quantity >= line.stock && <span class="qty-max">Max</span>}
                        </div>
                      </div>
                      <div class="cart-line-right">
                        <strong>{formatMoney(line.priceCents * line.quantity, symbol)}</strong>
                        <button
                          type="button"
                          class="remove-btn"
                          aria-label={`Remove ${line.name}`}
                          onClick={() => onRemove(line.productId, line.size)}
                        >
                          <IconTrash size={16} />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
                <div class="cart-summary">
                  <div class="summary-row">
                    <span>Subtotal</span>
                    <strong>{formatMoney(subtotal, symbol)}</strong>
                  </div>
                  <div class="summary-row">
                    <span>Shipping</span>
                    <strong>{shipping === 0 ? "Free" : formatMoney(shipping, symbol)}</strong>
                  </div>
                  {missingForFree > 0 && (
                    <p class="ship-hint">Add {formatMoney(missingForFree, symbol)} more for free shipping.</p>
                  )}
                  {missingForFree === 0 && shipping === 0 && subtotal > 0 && (
                    <p class="ship-hint is-good">You get free shipping.</p>
                  )}
                  <div class="summary-row summary-total">
                    <span>Total</span>
                    <strong>{formatMoney(total, symbol)}</strong>
                  </div>
                </div>
                <button type="button" class="btn btn-primary btn-block" onClick={() => setStep("checkout")}>
                  Continue to checkout
                </button>
              </>
            )}
          </div>
        )}

        {step === "checkout" && (
          <div class="drawer-body">
            <button type="button" class="link-button" onClick={() => setStep("cart")}>
              ← Back to cart
            </button>
            <form class="checkout-form" onSubmit={handleSubmit}>
              <div class="form-field">
                <label for="checkout-name">Full name *</label>
                <input
                  id="checkout-name"
                  type="text"
                  value={name}
                  required
                  autocomplete="name"
                  placeholder="Ana Lopez"
                  onInput={(e) => setName((e.currentTarget as HTMLInputElement).value)}
                />
              </div>
              <div class="form-field">
                <label for="checkout-phone">Phone *</label>
                <input
                  id="checkout-phone"
                  type="tel"
                  value={phone}
                  required
                  autocomplete="tel"
                  placeholder="+1 555 0100"
                  onInput={(e) => setPhone((e.currentTarget as HTMLInputElement).value)}
                />
              </div>
              <div class="form-field">
                <label for="checkout-email">Email (optional)</label>
                <input
                  id="checkout-email"
                  type="email"
                  value={email}
                  autocomplete="email"
                  placeholder="you@example.com"
                  onInput={(e) => setEmail((e.currentTarget as HTMLInputElement).value)}
                />
              </div>
              <div class="form-field">
                <label for="checkout-note">Note for the owner (optional)</label>
                <textarea
                  id="checkout-note"
                  rows={3}
                  value={note}
                  placeholder="Size doubts, gift wrap, delivery details..."
                  onInput={(e) => setNote((e.currentTarget as HTMLTextAreaElement).value)}
                />
              </div>
              {error && (
                <p class="form-error" role="alert">
                  {error}
                </p>
              )}
              <div class="checkout-recap">
                <span>
                  {itemCount} {itemCount === 1 ? "item" : "items"} · Shipping{" "}
                  {shipping === 0 ? "free" : formatMoney(shipping, symbol)}
                </span>
                <strong>{formatMoney(total, symbol)}</strong>
              </div>
              <button type="submit" class="btn btn-primary btn-block" disabled={submitting || lines.length === 0}>
                {submitting ? "Placing order..." : `Place order · ${formatMoney(total, symbol)}`}
              </button>
              <p class="secure-note">You pay directly to the shop when the order is ready. No card needed here.</p>
            </form>
          </div>
        )}

        {step === "success" && order && (
          <div class="drawer-body">
            <div class="success-box">
              <span class="success-icon">
                <IconCheck size={28} />
              </span>
              <h3>Thank you, {order.customer_name}!</h3>
              <p>Your order is in. The owner will see it right away in the owner app.</p>
              <div class="order-code">
                <span>Order code</span>
                <strong>{order.code}</strong>
              </div>
              <ul class="success-lines">
                {order.items.map((item) => (
                  <li key={item.id}>
                    <span>
                      {item.quantity} × {item.name}
                      {item.size ? ` (${item.size})` : ""}
                    </span>
                    <strong>{formatMoney(item.unit_price_cents * item.quantity, symbol)}</strong>
                  </li>
                ))}
              </ul>
              <div class="cart-summary">
                <div class="summary-row">
                  <span>Shipping</span>
                  <strong>{order.shipping_cents === 0 ? "Free" : formatMoney(order.shipping_cents, symbol)}</strong>
                </div>
                <div class="summary-row summary-total">
                  <span>Total</span>
                  <strong>{formatMoney(order.total_cents, symbol)}</strong>
                </div>
              </div>
              <button type="button" class="btn btn-primary btn-block" onClick={onClose}>
                Continue shopping
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}

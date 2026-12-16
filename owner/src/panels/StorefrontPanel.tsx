import { useEffect, useState } from "preact/hooks";
import { formatMoney, type StoreSettings } from "../../../shared/types";
import { saveOwnerSettings } from "../api";
import { centsToInput, parseMoneyToCents } from "../helpers";

interface StorefrontPanelProps {
  ownerKey: string;
  settings: StoreSettings;
  onRefresh: () => Promise<void>;
}

export function StorefrontPanel({ ownerKey, settings, onRefresh }: StorefrontPanelProps) {
  const [storeName, setStoreName] = useState(settings.store_name);
  const [tagline, setTagline] = useState(settings.tagline);
  const [announcement, setAnnouncement] = useState(settings.announcement);
  const [currency, setCurrency] = useState(settings.currency_symbol);
  const [shipping, setShipping] = useState(centsToInput(settings.shipping_cents));
  const [freeFrom, setFreeFrom] = useState(centsToInput(settings.free_shipping_from_cents));
  const [showOutOfStock, setShowOutOfStock] = useState(settings.show_out_of_stock);
  const [contactPhone, setContactPhone] = useState(settings.contact_phone);
  const [instagram, setInstagram] = useState(settings.instagram);
  const [saving, setSaving] = useState(false);
  const [flash, setFlash] = useState("");
  const [error, setError] = useState("");

  // Keep the form in sync if a refresh brings newer settings.
  useEffect(() => {
    setStoreName(settings.store_name);
    setTagline(settings.tagline);
    setAnnouncement(settings.announcement);
    setCurrency(settings.currency_symbol);
    setShipping(centsToInput(settings.shipping_cents));
    setFreeFrom(centsToInput(settings.free_shipping_from_cents));
    setShowOutOfStock(settings.show_out_of_stock);
    setContactPhone(settings.contact_phone);
    setInstagram(settings.instagram);
  }, [settings.updated_at]);

  async function submit(event: Event) {
    event.preventDefault();
    setFlash("");
    setError("");
    if (!storeName.trim()) {
      setError("Store name cannot be empty.");
      return;
    }
    if (!currency.trim()) {
      setError("Please write a currency symbol, for example $ or €.");
      return;
    }
    const shippingCents = parseMoneyToCents(shipping);
    if (shippingCents === null) {
      setError("Shipping cost must be a number like 7.00 (or 0 for free shipping).");
      return;
    }
    const freeFromCents = parseMoneyToCents(freeFrom);
    if (freeFromCents === null) {
      setError("Free shipping from must be a number like 80.00 (or 0 to turn it off).");
      return;
    }
    setSaving(true);
    try {
      await saveOwnerSettings(ownerKey, {
        store_name: storeName.trim(),
        tagline: tagline.trim(),
        announcement: announcement.trim(),
        currency_symbol: currency.trim().slice(0, 3),
        shipping_cents: shippingCents,
        free_shipping_from_cents: freeFromCents,
        show_out_of_stock: showOutOfStock,
        contact_phone: contactPhone.trim(),
        instagram: instagram.trim(),
      });
      await onRefresh();
      setFlash("Storefront updated. Customers will see these changes right away.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the storefront.");
    } finally {
      setSaving(false);
    }
  }

  const previewSymbol = currency.trim().slice(0, 3) || "$";
  const shippingCents = parseMoneyToCents(shipping);
  const freeFromCents = parseMoneyToCents(freeFrom);

  return (
    <div class="storefront-layout">
      <form class="form-card" onSubmit={submit}>
        <header class="panel-head">
          <div>
            <span class="eyebrow">Customer app settings</span>
            <h2>Edit the storefront</h2>
          </div>
        </header>

        <div class="form-grid">
          <div class="field span-2">
            <label for="sf-name">Store name *</label>
            <input
              id="sf-name"
              type="text"
              value={storeName}
              required
              onInput={(e) => setStoreName((e.currentTarget as HTMLInputElement).value)}
            />
            <small>Shown in the header, hero and footer of the customer app.</small>
          </div>

          <div class="field span-2">
            <label for="sf-tagline">Tagline</label>
            <input
              id="sf-tagline"
              type="text"
              value={tagline}
              placeholder="Clothes with personality..."
              onInput={(e) => setTagline((e.currentTarget as HTMLInputElement).value)}
            />
            <small>This is the big title customers read first.</small>
          </div>

          <div class="field span-2">
            <label for="sf-announcement">Announcement bar</label>
            <input
              id="sf-announcement"
              type="text"
              value={announcement}
              placeholder="Free shipping on orders over $80 · Sale this weekend"
              onInput={(e) => setAnnouncement((e.currentTarget as HTMLInputElement).value)}
            />
            <small>Shown at the very top of the catalog. Leave empty to hide the bar.</small>
          </div>

          <div class="field">
            <label for="sf-currency">Currency symbol *</label>
            <input
              id="sf-currency"
              type="text"
              value={currency}
              maxLength={3}
              required
              onInput={(e) => setCurrency((e.currentTarget as HTMLInputElement).value)}
            />
          </div>

          <div class="field">
            <label for="sf-shipping">Shipping cost</label>
            <input
              id="sf-shipping"
              type="text"
              inputMode="decimal"
              value={shipping}
              onInput={(e) => setShipping((e.currentTarget as HTMLInputElement).value)}
            />
            <small>Use 0 for free shipping on every order.</small>
          </div>

          <div class="field span-2">
            <label for="sf-freefrom">Free shipping from (0 = turned off)</label>
            <input
              id="sf-freefrom"
              type="text"
              inputMode="decimal"
              value={freeFrom}
              onInput={(e) => setFreeFrom((e.currentTarget as HTMLInputElement).value)}
            />
            <small>Orders at or above this amount ship free.</small>
          </div>

          <div class="field span-2">
            <label class="check">
              <input
                type="checkbox"
                checked={showOutOfStock}
                onChange={(e) => setShowOutOfStock((e.currentTarget as HTMLInputElement).checked)}
              />
              <span>
                <strong>Show sold-out products to customers</strong>
                <small>If unchecked, products with 0 stock are hidden from the catalog.</small>
              </span>
            </label>
          </div>

          <div class="field">
            <label for="sf-phone">Contact phone / WhatsApp</label>
            <input
              id="sf-phone"
              type="text"
              value={contactPhone}
              placeholder="+1 555 0100"
              onInput={(e) => setContactPhone((e.currentTarget as HTMLInputElement).value)}
            />
          </div>

          <div class="field">
            <label for="sf-instagram">Instagram</label>
            <input
              id="sf-instagram"
              type="text"
              value={instagram}
              placeholder="@originalbykalina"
              onInput={(e) => setInstagram((e.currentTarget as HTMLInputElement).value)}
            />
          </div>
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

        <footer class="modal-foot">
          <button type="submit" class="btn btn-primary" disabled={saving}>
            {saving ? "Saving..." : "Save storefront"}
          </button>
        </footer>
      </form>

      <aside class="preview-card" aria-label="Customer app preview">
        <span class="eyebrow">Live preview</span>
        <div class="mini-store">
          {announcement.trim() && <div class="mini-announce">{announcement.trim()}</div>}
          <div class="mini-bar">
            <span class="mini-mark">{(storeName.trim().charAt(0) || "K").toUpperCase()}</span>
            <div>
              <strong>{storeName.trim() || "Store name"}</strong>
              <small>{tagline.trim() || "Your tagline appears here"}</small>
            </div>
          </div>
          <div class="mini-hero">
            <span class="eyebrow">{storeName.trim() || "Store"} · New season</span>
            <h3>{tagline.trim() || "Clothes with personality, made to be worn every day."}</h3>
            <span class="mini-btn">Shop the catalog</span>
            <ul>
              <li>
                {freeFromCents && freeFromCents > 0
                  ? `Free shipping from ${formatMoney(freeFromCents, previewSymbol)}`
                  : "Shipping calculated at checkout"}
              </li>
              <li>
                Shipping:{" "}
                {shippingCents === null
                  ? "—"
                  : shippingCents === 0
                    ? "Free"
                    : formatMoney(shippingCents, previewSymbol)}
              </li>
            </ul>
          </div>
          <div class="mini-foot">
            {contactPhone.trim() && <span>{contactPhone.trim()}</span>}
            {instagram.trim() && <span>{instagram.trim()}</span>}
          </div>
        </div>
        <p class="preview-note">
          The customer app reads this settings automatically. Switch to it and the changes appear after a refresh
          (or within 20 seconds).
        </p>
      </aside>
    </div>
  );
}

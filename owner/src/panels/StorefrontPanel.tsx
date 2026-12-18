import { useEffect, useState } from "preact/hooks";
import { formatMoney, type StoreSettings } from "../../../shared/types";
import {
  CONTENT_FIELDS,
  CONTENT_FIELDS_ES,
  parseContent,
  type CustomerContent,
} from "../../../shared/content";
import { absoluteUrl, saveOwnerSettings } from "../api";
import { centsToInput, parseMoneyToCents } from "../helpers";

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(reader.error ?? new Error("Could not read the file."));
    reader.readAsDataURL(file);
  });
}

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
  const [wallpaperType, setWallpaperType] = useState<"" | "image" | "video">(
    settings.wallpaper_type ?? "",
  );
  const [wallpaperData, setWallpaperData] = useState<string | null>(null);
  const [wallpaperPreview, setWallpaperPreview] = useState(absoluteUrl(settings.wallpaper_url ?? ""));
  const [wallpaperBusy, setWallpaperBusy] = useState(false);
  const [logoData, setLogoData] = useState<string | null>(null);
  const [logoPreview, setLogoPreview] = useState(absoluteUrl(settings.logo_url ?? ""));
  const [logoBusy, setLogoBusy] = useState(false);
  const [heroData, setHeroData] = useState<string | null>(null);
  const [heroPreview, setHeroPreview] = useState(absoluteUrl(settings.hero_image_url ?? ""));
  const [heroBusy, setHeroBusy] = useState(false);
  const [content, setContent] = useState<CustomerContent>(() => parseContent(settings.content_json));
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
    setWallpaperType(settings.wallpaper_type ?? "");
    setWallpaperData(null);
    setWallpaperPreview(absoluteUrl(settings.wallpaper_url ?? ""));
    setLogoData(null);
    setLogoPreview(absoluteUrl(settings.logo_url ?? ""));
    setHeroData(null);
    setHeroPreview(absoluteUrl(settings.hero_image_url ?? ""));
    setContent(parseContent(settings.content_json));
  }, [settings.updated_at]);

  async function handleWallpaperUpload(file: File | undefined) {
    if (!file) return;
    setFlash("");
    setError("");
    const isVideo = file.type.startsWith("video/");
    const isImage = file.type.startsWith("image/");
    if (!isVideo && !isImage) {
      setError("Choose an image or a video file.");
      return;
    }
    const maxBytes = isVideo ? 8 * 1024 * 1024 : 2 * 1024 * 1024;
    if (file.size > maxBytes) {
      setError(
        isVideo
          ? "That video is too big. Use a video under 8 MB."
          : "That image is too big. Use an image under 2 MB.",
      );
      return;
    }
    setWallpaperBusy(true);
    try {
      const dataUrl = await readAsDataUrl(file);
      setWallpaperType(isVideo ? "video" : "image");
      setWallpaperData(dataUrl);
      setWallpaperPreview(dataUrl);
    } catch {
      setError("Could not read that file.");
    } finally {
      setWallpaperBusy(false);
    }
  }

  function removeWallpaper() {
    setWallpaperType("");
    setWallpaperData("");
    setWallpaperPreview("");
    setFlash("");
    setError("");
  }

  async function handleLogoUpload(file: File | undefined) {
    if (!file) return;
    setFlash("");
    setError("");
    if (!file.type.startsWith("image/")) {
      setError("Choose an image file for the logo.");
      return;
    }
    if (file.size > 1024 * 1024) {
      setError("That logo is too big. Use an image under 1 MB.");
      return;
    }
    setLogoBusy(true);
    try {
      const dataUrl = await readAsDataUrl(file);
      setLogoData(dataUrl);
      setLogoPreview(dataUrl);
    } catch {
      setError("Could not read that file.");
    } finally {
      setLogoBusy(false);
    }
  }

  function removeLogo() {
    setLogoData("");
    setLogoPreview("");
    setFlash("");
    setError("");
  }

  async function handleHeroUpload(file: File | undefined) {
    if (!file) return;
    setFlash("");
    setError("");
    if (!file.type.startsWith("image/")) {
      setError("Choose an image file for the hero photo.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError("That photo is too big. Use an image under 2 MB.");
      return;
    }
    setHeroBusy(true);
    try {
      const dataUrl = await readAsDataUrl(file);
      setHeroData(dataUrl);
      setHeroPreview(dataUrl);
    } catch {
      setError("Could not read that file.");
    } finally {
      setHeroBusy(false);
    }
  }

  function removeHero() {
    setHeroData("");
    setHeroPreview("");
    setFlash("");
    setError("");
  }

  function updateContent(key: keyof CustomerContent, value: string) {
    setContent((current) => ({ ...current, [key]: value }));
  }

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
        wallpaper_type: wallpaperType,
        wallpaper_data: wallpaperData ?? undefined,
        wallpaper_url: wallpaperPreview,
        logo_data: logoData ?? undefined,
        logo_url: logoPreview,
        content_json: JSON.stringify(content),
        hero_image: heroData ?? undefined,
        hero_image_url: heroPreview,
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
            <label>Shop logo</label>
            <div class="wallpaper-editor">
              <div class="wallpaper-editor__preview wallpaper-editor__preview--logo">
                {logoPreview ? (
                  <img src={logoPreview} alt="" />
                ) : (
                  <span>No logo · the first letter of the name is used</span>
                )}
              </div>
              <div class="wallpaper-editor__actions">
                <label class="btn btn-ghost">
                  {logoBusy ? "Reading..." : logoPreview ? "Change logo" : "Upload logo"}
                  <input
                    type="file"
                    accept="image/*"
                    class="sr-only"
                    disabled={logoBusy || saving}
                    onChange={(e) => {
                      const input = e.currentTarget as HTMLInputElement;
                      const file = input.files?.[0];
                      input.value = "";
                      void handleLogoUpload(file);
                    }}
                  />
                </label>
                {logoPreview && (
                  <button type="button" class="btn btn-ghost" onClick={removeLogo}>
                    Remove logo
                  </button>
                )}
                <small>PNG with a clear background works best. Up to 1 MB.</small>
              </div>
            </div>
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

          <div class="field span-2">
            <label>Customer wallpaper</label>
            <div class="wallpaper-editor">
              <div class="wallpaper-editor__preview">
                {wallpaperPreview ? (
                  wallpaperType === "video" ? (
                    <video src={wallpaperPreview} autoplay loop muted playsinline />
                  ) : (
                    <img src={wallpaperPreview} alt="" />
                  )
                ) : (
                  <span>Default cream background</span>
                )}
              </div>
              <div class="wallpaper-editor__actions">
                <label class="btn btn-ghost">
                  {wallpaperBusy
                    ? "Reading..."
                    : wallpaperPreview
                      ? "Change wallpaper"
                      : "Upload wallpaper"}
                  <input
                    type="file"
                    accept="image/*,video/*"
                    class="sr-only"
                    disabled={wallpaperBusy || saving}
                    onChange={(e) => {
                      const input = e.currentTarget as HTMLInputElement;
                      const file = input.files?.[0];
                      input.value = "";
                      void handleWallpaperUpload(file);
                    }}
                  />
                </label>
                {wallpaperPreview && (
                  <button type="button" class="btn btn-ghost" onClick={removeWallpaper}>
                    Remove wallpaper
                  </button>
                )}
                <small>
                  Photo or video (JPG, PNG, MP4, WebM). Images up to 2 MB, videos up to 8 MB. The
                  customer app adds a soft layer so the text stays readable.
                </small>
              </div>
            </div>
          </div>

          <div class="field span-2">
            <label>Hero photo</label>
            <div class="wallpaper-editor">
              <div class="wallpaper-editor__preview">
                {heroPreview ? (
                  <img src={heroPreview} alt="" />
                ) : (
                  <span>The first product photo is used</span>
                )}
              </div>
              <div class="wallpaper-editor__actions">
                <label class="btn btn-ghost">
                  {heroBusy ? "Reading..." : heroPreview ? "Change hero photo" : "Upload hero photo"}
                  <input
                    type="file"
                    accept="image/*"
                    class="sr-only"
                    disabled={heroBusy || saving}
                    onChange={(e) => {
                      const input = e.currentTarget as HTMLInputElement;
                      const file = input.files?.[0];
                      input.value = "";
                      void handleHeroUpload(file);
                    }}
                  />
                </label>
                {heroPreview && (
                  <button type="button" class="btn btn-ghost" onClick={removeHero}>
                    Remove hero photo
                  </button>
                )}
                <small>The big photo in the customer hero. Up to 2 MB.</small>
              </div>
            </div>
          </div>

          <div class="field span-2">
            <label>Customer words</label>
            <small>
              Every main line the customer reads. Use {"{store}"} and {"{year}"} where needed.
            </small>
          </div>

          {CONTENT_FIELDS.map((field) => (
            <div class={`field ${field.multiline ? "span-2" : ""}`} key={field.key}>
              <label for={`sf-copy-${field.key}`}>{field.label}</label>
              {field.multiline ? (
                <textarea
                  id={`sf-copy-${field.key}`}
                  rows={3}
                  value={content[field.key]}
                  onInput={(e) =>
                    updateContent(field.key, (e.currentTarget as HTMLTextAreaElement).value)
                  }
                />
              ) : (
                <input
                  id={`sf-copy-${field.key}`}
                  type="text"
                  value={content[field.key]}
                  onInput={(e) =>
                    updateContent(field.key, (e.currentTarget as HTMLInputElement).value)
                  }
                />
              )}
            </div>
          ))}

          <div class="field span-2">
            <label>Spanish words</label>
            <small>
              Shown when the customer chooses Español. Use {"{store}"} and {"{year}"} where
              needed.
            </small>
          </div>

          {CONTENT_FIELDS_ES.map((field) => (
            <div class={`field ${field.multiline ? "span-2" : ""}`} key={field.key}>
              <label for={`sf-copy-${field.key}`}>{field.label}</label>
              {field.multiline ? (
                <textarea
                  id={`sf-copy-${field.key}`}
                  rows={3}
                  value={content[field.key]}
                  onInput={(e) =>
                    updateContent(field.key, (e.currentTarget as HTMLTextAreaElement).value)
                  }
                />
              ) : (
                <input
                  id={`sf-copy-${field.key}`}
                  type="text"
                  value={content[field.key]}
                  onInput={(e) =>
                    updateContent(field.key, (e.currentTarget as HTMLInputElement).value)
                  }
                />
              )}
            </div>
          ))}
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
        <div
          class="mini-store"
          style={
            wallpaperPreview && wallpaperType === "image"
              ? {
                  backgroundImage: `linear-gradient(rgba(255,252,247,0.72), rgba(255,252,247,0.72)), url("${wallpaperPreview}")`,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                }
              : undefined
          }
        >
          {announcement.trim() && <div class="mini-announce">{announcement.trim()}</div>}
          <div class="mini-bar">
            {logoPreview ? (
              <img class="mini-mark mini-mark--logo" src={logoPreview} alt="" />
            ) : (
              <span class="mini-mark">{(storeName.trim().charAt(0) || "K").toUpperCase()}</span>
            )}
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

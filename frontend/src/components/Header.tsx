import type { StoreSettings } from "../../../shared/types";
import { assetUrl, IS_DEMO } from "../api";
import { IconBag } from "./Icons";

interface HeaderProps {
  settings: StoreSettings;
  cartCount: number;
  onCartClick: () => void;
}

export function Header({ settings, cartCount, onCartClick }: HeaderProps) {
  return (
    <header class="site-header" id="top">
      {settings.announcement && <div class="announcement">{settings.announcement}</div>}
      <div class="topbar">
        <a class="brand" href="#top" aria-label={settings.store_name}>
          {settings.logo_url ? (
            <img class="brand-logo" src={assetUrl(settings.logo_url)} alt="" />
          ) : (
            <span class="brand-mark" aria-hidden="true">
              {settings.store_name.trim().charAt(0).toUpperCase() || "K"}
            </span>
          )}
          <span class="brand-text">
            <strong>{settings.store_name}</strong>
            {settings.tagline && <small>{settings.tagline}</small>}
          </span>
        </a>
        <nav class="topnav" aria-label="Main">
          <a href="#catalog">Catalog</a>
          <a href="#contact">Contact</a>
        </nav>
        <button type="button" class="cart-button" onClick={onCartClick} aria-label="Open cart">
          <IconBag size={20} />
          <span>Cart</span>
          {cartCount > 0 && <span class="cart-count">{cartCount}</span>}
        </button>
      </div>
      {IS_DEMO && <div class="demo-strip">Demo mode: data is saved in this browser (localStorage).</div>}
    </header>
  );
}

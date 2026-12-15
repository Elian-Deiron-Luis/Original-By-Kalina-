import type { ComponentChildren } from 'preact';
import { BrandMark } from '../shared/brand-mark';
import {
  ArrowUpRightIcon,
  BagIcon,
  GridIcon,
  HangerIcon,
  LogOutIcon,
  SparkleIcon,
} from '../shared/icons';
import type { Session } from '../shared/storage';

export type OwnerView = 'overview' | 'orders' | 'catalog' | 'storefront';

type OwnerShellProps = {
  session: Session;
  view: OwnerView;
  onNavigate: (view: OwnerView) => void;
  onSignOut: () => void;
  children: ComponentChildren;
};

const NAV_ITEMS: { id: OwnerView; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'orders', label: 'Orders' },
  { id: 'catalog', label: 'Catalog' },
  { id: 'storefront', label: 'Storefront' },
];

function NavIcon({ view }: { view: OwnerView }) {
  if (view === 'orders') return <BagIcon />;
  if (view === 'catalog') return <HangerIcon />;
  if (view === 'storefront') return <SparkleIcon />;
  return <GridIcon />;
}

export function OwnerShell({ session, view, onNavigate, onSignOut, children }: OwnerShellProps) {
  const initial = (session.user.name.trim().charAt(0) || 'K').toUpperCase();

  return (
    <div class="app-shell">
      <aside class="sidebar" aria-label="Owner navigation">
        <div class="sidebar__top">
          <BrandMark tone="light" />
          <span class="sidebar__tag">Owner</span>
        </div>

        <nav class="sidebar__nav" aria-label="Owner workspace">
          <span class="sidebar__label">Workspace</span>
          {NAV_ITEMS.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              class={`nav-item ${view === item.id ? 'nav-item--active' : ''}`}
              aria-current={view === item.id ? 'page' : undefined}
              onClick={(event) => {
                event.preventDefault();
                onNavigate(item.id);
              }}
            >
              <NavIcon view={item.id} />
              {item.label}
            </a>
          ))}

          <span class="sidebar__divider" aria-hidden="true" />
          <span class="sidebar__label">Customer view</span>
          <a class="nav-item nav-item--shop" href="/" target="_blank" rel="noreferrer">
            <ArrowUpRightIcon />
            Open catalog
          </a>
        </nav>

        <div class="sidebar__note">
          <span class="sidebar__label">Owner only</span>
          <p>
            You can edit the catalog, the customer page words and photos, the logo and wallpaper.
            Customers only see published pieces in their app.
          </p>
        </div>

        <div class="sidebar__account">
          <span class="avatar" aria-hidden="true">
            {initial}
          </span>
          <div class="account-copy">
            <strong>{session.user.name}</strong>
            <span>{session.user.role}</span>
          </div>
          <button
            type="button"
            class="sign-out"
            onClick={onSignOut}
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOutIcon />
          </button>
        </div>
      </aside>

      <main class="dashboard" id="overview">
        <div class="dashboard__inner">{children}</div>
      </main>
    </div>
  );
}

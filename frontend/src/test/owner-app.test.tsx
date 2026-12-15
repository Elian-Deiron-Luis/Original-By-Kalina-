import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/preact';
import userEvent from '@testing-library/user-event';
import { CustomerApp } from '../customer/customer-app';
import { OwnerApp } from '../owner/owner-app';
import { DEMO_ACCOUNT } from '../shared/demo-data';
import {
  OWNER_CATALOG_KEY,
  PUBLIC_CATALOG_KEY,
  SESSION_STORAGE_KEY,
  loadOwnerCatalog,
} from '../shared/storage';

async function signIn(user: ReturnType<typeof userEvent.setup>) {
  const view = render(<OwnerApp />);
  await user.click(screen.getByRole('button', { name: /fill demo details/i }));
  await user.click(screen.getByRole('button', { name: /enter the studio/i }));
  await screen.findByRole('heading', { level: 1, name: /kalina/i });
  return view;
}

function statCard(label: string): HTMLElement {
  const card = screen.getByText(label).closest('article');
  if (!card) throw new Error(`Stat card not found for ${label}`);
  return card;
}

describe('Owner app', () => {
  beforeEach(() => {
    localStorage.clear();
    window.history.replaceState(null, '', '/owner/');
  });

  it('shows the owner login screen when signed out', () => {
    render(<OwnerApp />);

    expect(
      screen.getByRole('heading', { level: 2, name: 'Step into your studio.' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /enter the studio/i })).toBeInTheDocument();
    expect(screen.getByText(/owner app · customers can only view the catalog/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /sign out/i })).not.toBeInTheDocument();
  });

  it('shows a friendly error when the login details are wrong', async () => {
    const user = userEvent.setup();
    render(<OwnerApp />);

    await user.type(screen.getByLabelText('Email address'), 'wrong@example.com');
    await user.type(screen.getByLabelText('Password'), 'not-the-password');
    await user.click(screen.getByRole('button', { name: /enter the studio/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/match the demo account/i);
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('signs in to the overview with stats, low stock and recent orders', async () => {
    const user = userEvent.setup();
    await signIn(user);

    expect(within(statCard('Pieces in stock')).getByText('78')).toBeInTheDocument();
    expect(within(statCard('Pieces in stock')).getByText(/7 styles · 6 live in the shop/i)).toBeInTheDocument();
    expect(within(statCard('Retail value')).getByText('DOP 5,082')).toBeInTheDocument();
    expect(within(statCard('Low stock')).getByText('3')).toBeInTheDocument();
    expect(within(statCard('New orders')).getByText('2')).toBeInTheDocument();

    expect(
      screen.getByRole('heading', { level: 2, name: /latest from customers/i }),
    ).toBeInTheDocument();
    expect(screen.getByText('OBK-1048')).toBeInTheDocument();
    expect(screen.getByText('Maya K.')).toBeInTheDocument();
    expect(screen.queryByText('Lena Ribbed Tee')).not.toBeInTheDocument();

    const savedSession = localStorage.getItem(SESSION_STORAGE_KEY);
    expect(savedSession).not.toBeNull();
    expect(JSON.parse(savedSession ?? '{}').user.email).toBe(DEMO_ACCOUNT.email);
  });

  it('opens the Orders page and lists the demo orders', async () => {
    const user = userEvent.setup();
    await signIn(user);

    await user.click(screen.getByRole('link', { name: 'Orders' }));

    expect(
      screen.getByRole('heading', { level: 1, name: /every order, in one place/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Orders' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('heading', { level: 2, name: 'All orders' })).toBeInTheDocument();
    expect(screen.getAllByText(/^OBK-10/)).toHaveLength(5);

    for (const name of ['Maya K.', 'Elira D.', 'Sara P.', 'Nora B.', 'Lina M.']) {
      expect(screen.getByText(name)).toBeInTheDocument();
    }

    const order = screen.getByText('OBK-1046').closest('li');
    expect(order).not.toBeNull();
    expect(within(order as HTMLElement).getByText('Sara P.')).toBeInTheDocument();
    expect(within(order as HTMLElement).getByText('Packing')).toBeInTheDocument();
    expect(within(order as HTMLElement).getByText('DOP 194')).toBeInTheDocument();
  });

  it('lets the owner edit a piece and shows the change in the customer app', async () => {
    const user = userEvent.setup();
    const ownerView = await signIn(user);

    await user.click(screen.getByRole('link', { name: 'Catalog' }));
    expect(
      screen.getByRole('heading', { level: 1, name: /shape what customers see/i }),
    ).toBeInTheDocument();
    expect(screen.getByText('Hidden')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Edit Aria Linen Shirt' }));
    const dialog = screen.getByRole('dialog', { name: 'Aria Linen Shirt' });

    const nameInput = within(dialog).getByLabelText('Name');
    await user.clear(nameInput);
    await user.type(nameInput, 'Aria Linen Shirt II');

    const priceInput = within(dialog).getByLabelText('Price (DOP)');
    await user.clear(priceInput);
    await user.type(priceInput, '82');

    const stockInput = within(dialog).getByLabelText('Stock');
    await user.clear(stockInput);
    await user.type(stockInput, '21');

    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/customer app is now up to date/i);
    expect(screen.getByRole('button', { name: 'Edit Aria Linen Shirt II' })).toBeInTheDocument();

    const publicCatalog = JSON.parse(
      localStorage.getItem(PUBLIC_CATALOG_KEY) ?? '[]',
    ) as Array<{ id: string; name: string; price: number; stock: number }>;
    expect(publicCatalog.find((product) => product.id === 'aria-linen-shirt')).toMatchObject({
      name: 'Aria Linen Shirt II',
      price: 82,
      stock: 21,
    });
    expect(publicCatalog.some((product) => product.id === 'lena-ribbed-tee')).toBe(false);

    const ownerCatalog = JSON.parse(localStorage.getItem(OWNER_CATALOG_KEY) ?? '[]');
    expect(ownerCatalog).toHaveLength(7);

    ownerView.unmount();
    render(<CustomerApp />);

    expect(
      screen.getByRole('heading', { level: 3, name: 'Aria Linen Shirt II' }),
    ).toBeInTheDocument();
    expect(screen.getByText('DOP 82')).toBeInTheDocument();
  });

  it('lets the owner hide a piece from the customer app and keeps it hidden after reload', async () => {
    const user = userEvent.setup();
    const ownerView = await signIn(user);

    await user.click(screen.getByRole('link', { name: 'Catalog' }));
    await user.click(screen.getByRole('button', { name: 'Edit Noa City Sneaker' }));

    const dialog = screen.getByRole('dialog', { name: 'Noa City Sneaker' });
    const visibility = within(dialog).getByRole('checkbox', { name: 'Show in customer catalog' });
    expect(visibility).toBeChecked();
    await user.click(visibility);
    expect(visibility).not.toBeChecked();
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));

    const row = screen.getByRole('button', { name: 'Edit Noa City Sneaker' }).closest('tr');
    expect(row).not.toBeNull();
    expect(within(row as HTMLElement).getByText('Hidden')).toBeInTheDocument();

    const publicCatalog = JSON.parse(localStorage.getItem(PUBLIC_CATALOG_KEY) ?? '[]') as Array<{
      id: string;
    }>;
    expect(publicCatalog.some((product) => product.id === 'noa-city-sneaker')).toBe(false);

    const ownerCatalog = loadOwnerCatalog();
    expect(ownerCatalog.find((product) => product.id === 'noa-city-sneaker')?.published).toBe(
      false,
    );

    ownerView.unmount();
    render(<CustomerApp />);

    expect(screen.queryByRole('heading', { level: 3, name: 'Noa City Sneaker' })).not.toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(5);
  });

  it('keeps the edit dialog open with a clear error when the price is not valid', async () => {
    const user = userEvent.setup();
    await signIn(user);

    await user.click(screen.getByRole('link', { name: 'Catalog' }));
    await user.click(screen.getByRole('button', { name: 'Edit Aria Linen Shirt' }));

    const dialog = screen.getByRole('dialog', { name: 'Aria Linen Shirt' });
    const priceInput = within(dialog).getByLabelText('Price (DOP)');
    await user.clear(priceInput);
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));

    expect(within(dialog).getByRole('alert')).toHaveTextContent(/whole-number price/i);
    expect(within(dialog).getByLabelText('Price (DOP)')).toHaveFocus();

    const publicCatalog = JSON.parse(localStorage.getItem(PUBLIC_CATALOG_KEY) ?? '[]') as Array<{
      id: string;
      price: number;
    }>;
    expect(publicCatalog.find((product) => product.id === 'aria-linen-shirt')?.price).toBe(78);
  });

  it('signs out and clears the saved session', async () => {
    const user = userEvent.setup();
    await signIn(user);

    await user.click(screen.getByRole('button', { name: /sign out/i }));

    expect(
      screen.getByRole('heading', { level: 2, name: 'Step into your studio.' }),
    ).toBeInTheDocument();
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });
});

import { beforeEach, describe, expect, it } from 'vitest';
import { act, render, screen, within } from '@testing-library/preact';
import userEvent from '@testing-library/user-event';
import { CustomerApp } from '../customer/customer-app';
import { loadOwnerCatalog, saveOwnerCatalog } from '../shared/storage';

function categoryFilter(name: RegExp) {
  const filters = screen.getByRole('group', { name: 'Filter by category' });
  return within(filters).getByRole('button', { name });
}

describe('Customer catalog app', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('shows only published pieces and has no owner controls', () => {
    render(<CustomerApp />);

    expect(
      screen.getByRole('heading', { level: 1, name: /pieces you’ll reach for/i }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(6);
    expect(screen.getByRole('heading', { level: 3, name: 'Aria Linen Shirt' })).toBeInTheDocument();
    expect(screen.queryByText('Lena Ribbed Tee')).not.toBeInTheDocument();

    expect(screen.queryByRole('button', { name: /edit/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /sign out/i })).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/password/i)).not.toBeInTheDocument();
  });

  it('filters the catalog by category', async () => {
    const user = userEvent.setup();
    render(<CustomerApp />);

    await user.click(categoryFilter(/^Shoes/));

    expect(categoryFilter(/^Shoes/)).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('heading', { level: 3, name: 'Mara Court Sneaker' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Noa City Sneaker' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 3, name: 'Aria Linen Shirt' })).not.toBeInTheDocument();

    await user.click(categoryFilter(/^All/));

    expect(screen.getByRole('heading', { level: 3, name: 'Aria Linen Shirt' })).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(6);
  });

  it('shows a gentle low-stock badge on pieces that are running low', () => {
    render(<CustomerApp />);

    expect(screen.getByText('Only 4 left')).toBeInTheDocument();
    expect(screen.getByText('Only 6 left')).toBeInTheDocument();
    expect(screen.getByText('Only 3 left')).toBeInTheDocument();
    expect(screen.queryByText('Sold out')).not.toBeInTheDocument();
  });

  it('reflects changes the owner published from the owner catalog', () => {
    const products = loadOwnerCatalog().map((product) =>
      product.id === 'aria-linen-shirt'
        ? { ...product, name: 'Aria Linen Shirt — Studio', price: 84 }
        : product.id === 'noa-city-sneaker'
          ? { ...product, published: false }
          : product,
    );
    saveOwnerCatalog(products);

    render(<CustomerApp />);

    expect(
      screen.getByRole('heading', { level: 3, name: 'Aria Linen Shirt — Studio' }),
    ).toBeInTheDocument();
    expect(screen.getByText('DOP 84')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 3, name: 'Noa City Sneaker' })).not.toBeInTheDocument();
    expect(screen.queryByText('Lena Ribbed Tee')).not.toBeInTheDocument();
  });

  it('refreshes when the owner saves while the catalog is already open', async () => {
    render(<CustomerApp />);
    expect(screen.getByRole('heading', { level: 3, name: 'Aria Linen Shirt' })).toBeInTheDocument();

    const updated = loadOwnerCatalog().map((product) =>
      product.id === 'aria-linen-shirt'
        ? { ...product, name: 'Aria Linen Shirt — Updated' }
        : product,
    );

    act(() => {
      saveOwnerCatalog(updated);
    });

    expect(
      await screen.findByRole('heading', { level: 3, name: 'Aria Linen Shirt — Updated' }),
    ).toBeInTheDocument();
  });

  it('shows a calm empty state when every piece is hidden', () => {
    saveOwnerCatalog(loadOwnerCatalog().map((product) => ({ ...product, published: false })));

    render(<CustomerApp />);

    expect(
      screen.getByRole('heading', { level: 3, name: 'Nothing in this edit yet.' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 3, name: 'Aria Linen Shirt' })).not.toBeInTheDocument();
  });
});

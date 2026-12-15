import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/preact';
import userEvent from '@testing-library/user-event';
import { App } from '../app';
import { DEMO_ACCOUNT, DEMO_PRODUCTS } from '../lib/demo';
import { CATALOG_STORAGE_KEY, SESSION_STORAGE_KEY } from '../lib/storage';

function createSavedSession() {
  return {
    user: {
      name: DEMO_ACCOUNT.name,
      email: DEMO_ACCOUNT.email,
      role: DEMO_ACCOUNT.role,
    },
    signedInAt: '2026-12-15T10:00:00.000Z',
  };
}

describe('Original By Kalina frontend demo', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('shows the login screen when there is no saved session', () => {
    render(<App />);

    expect(
      screen.getByRole('heading', { level: 2, name: 'Step into your studio.' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /enter the studio/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /sign out/i })).not.toBeInTheDocument();
  });

  it('shows a friendly error when the login details are wrong', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByLabelText('Email address'), 'wrong@example.com');
    await user.type(screen.getByLabelText('Password'), 'not-the-password');
    await user.click(screen.getByRole('button', { name: /enter the studio/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/match the demo account/i);
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('fills the demo account and opens the dashboard after signing in', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /fill demo details/i }));

    expect(screen.getByLabelText('Email address')).toHaveValue(DEMO_ACCOUNT.email);
    expect(screen.getByLabelText('Password')).toHaveValue(DEMO_ACCOUNT.password);

    await user.click(screen.getByRole('button', { name: /enter the studio/i }));

    expect(
      await screen.findByRole('heading', { level: 1, name: /kalina/i }),
    ).toBeInTheDocument();
    expect(screen.getByText('Pieces in stock')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /collection snapshot/i })).toBeInTheDocument();
    expect(screen.getAllByText('Low stock').length).toBeGreaterThan(0);

    const savedSession = localStorage.getItem(SESSION_STORAGE_KEY);
    expect(savedSession).not.toBeNull();
    expect(JSON.parse(savedSession ?? '{}').user.email).toBe(DEMO_ACCOUNT.email);

    const savedCatalog = localStorage.getItem(CATALOG_STORAGE_KEY);
    expect(savedCatalog).not.toBeNull();
    expect(JSON.parse(savedCatalog ?? '[]')).toHaveLength(DEMO_PRODUCTS.length);
  });

  it('restores a saved session when the app opens again', () => {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(createSavedSession()));

    render(<App />);

    expect(
      screen.getByRole('heading', { level: 1, name: /kalina/i }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /enter the studio/i })).not.toBeInTheDocument();
  });

  it('signs out and clears the saved session', async () => {
    const user = userEvent.setup();
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(createSavedSession()));
    render(<App />);

    await user.click(screen.getByRole('button', { name: /sign out/i }));

    expect(screen.getByRole('button', { name: /enter the studio/i })).toBeInTheDocument();
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('ignores a damaged saved session and asks the user to sign in', () => {
    localStorage.setItem(SESSION_STORAGE_KEY, '{not valid json');

    render(<App />);

    expect(
      screen.getByRole('heading', { level: 2, name: 'Step into your studio.' }),
    ).toBeInTheDocument();
  });
});

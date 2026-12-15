import { DEMO_ACCOUNT, DEMO_PRODUCTS, type Category, type Product } from './demo';

export const SESSION_STORAGE_KEY = 'original-by-kalina:session';
export const CATALOG_STORAGE_KEY = 'original-by-kalina:catalog';

export type Session = {
  user: {
    name: string;
    email: string;
    role: string;
  };
  signedInAt: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isSession(value: unknown): value is Session {
  if (!isRecord(value) || !isRecord(value.user)) return false;
  return (
    typeof value.signedInAt === 'string' &&
    typeof value.user.name === 'string' &&
    typeof value.user.email === 'string' &&
    typeof value.user.role === 'string'
  );
}

function isCategory(value: unknown): value is Category {
  return value === 'Shirts' || value === 'T-shirts' || value === 'Shoes';
}

function isProduct(value: unknown): value is Product {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    isCategory(value.category) &&
    typeof value.price === 'number' &&
    typeof value.stock === 'number' &&
    typeof value.lowStockAt === 'number' &&
    typeof value.image === 'string' &&
    typeof value.details === 'string'
  );
}

export function buildDemoSession(): Session {
  return {
    user: {
      name: DEMO_ACCOUNT.name,
      email: DEMO_ACCOUNT.email,
      role: DEMO_ACCOUNT.role,
    },
    signedInAt: new Date().toISOString(),
  };
}

export function loadSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isSession(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveSession(session: Session): void {
  try {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // The app still works for this visit when storage is unavailable.
  }
}

export function clearSession(): void {
  try {
    localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Nothing to clear when storage is unavailable.
  }
}

function saveCatalog(products: Product[]): void {
  try {
    localStorage.setItem(CATALOG_STORAGE_KEY, JSON.stringify(products));
  } catch {
    // The in-memory catalog is enough for this visit.
  }
}

export function loadCatalog(): Product[] {
  const fallback = DEMO_PRODUCTS.map((product) => ({ ...product }));

  try {
    const raw = localStorage.getItem(CATALOG_STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0 && parsed.every(isProduct)) {
        return parsed;
      }
    }
  } catch {
    // A broken value is replaced with the demo catalog below.
  }

  saveCatalog(fallback);
  return fallback;
}

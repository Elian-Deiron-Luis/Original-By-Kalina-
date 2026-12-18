export type Category =
  | 'Shirts'
  | 'T-shirts'
  | 'Shorts'
  | 'Pants'
  | 'Sneakers'
  | 'Shoes'
  | 'Flip-flops'
  | 'Handbags'
  | 'Caps';

export type Product = {
  id: string;
  name: string;
  category: Category;
  price: number;
  stock: number;
  lowStockAt: number;
  image: string;
  details: string;
  published: boolean;
};

export type OrderStatus = 'new' | 'preparing' | 'shipped' | 'delivered' | 'cancelled';

export type OrderLine = {
  productId: string;
  name: string;
  quantity: number;
  unitPrice: number;
};

export type Order = {
  id: string;
  backendId?: number;
  customerName: string;
  placedAt: string;
  status: OrderStatus;
  items: OrderLine[];
  total: number;
  customerEmail?: string;
  payment?: 'card' | 'cash';
  meetAt?: string;
  meetPlace?: string;
  deliverAt?: string;
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  new: 'New',
  preparing: 'Preparing',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export type CustomerCopy = {
  announcement: string;
  headerCta: string;
  heroEyebrow: string;
  heroTitle: string;
  heroLead: string;
  heroCta: string;
  heroNote: string;
  heroTagLabel: string;
  heroTagTitle: string;
  collectionEyebrow: string;
  collectionTitle: string;
  collectionNote: string;
  footerLine: string;
  phone: string;
  instagram: string;
};

export const DEFAULT_COPY: CustomerCopy = {
  announcement: 'The studio edit is here — considered pieces for everyday dressing.',
  headerCta: 'Browse the edit',
  heroEyebrow: 'Original By Kalina · The catalog',
  heroTitle: 'Pieces you’ll reach for, again and again.',
  heroLead:
    'Shirts, t-shirts, shorts, pants, sneakers, shoes, flip-flops, handbags and caps chosen for slow mornings, long days and everything in between.',
  heroCta: 'Explore the collection',
  heroNote: '{count} pieces in the edit',
  heroTagLabel: 'This season',
  heroTagTitle: 'The everyday edit',
  collectionEyebrow: 'The collection',
  collectionTitle: 'Find your everyday pieces.',
  collectionNote: 'A small, considered edit. New pieces arrive as the studio grows.',
  footerLine: 'A considered wardrobe for every day.',
  phone: '809-495-9620',
  instagram: 'Originals By Kalina',
};

export type Storefront = {
  logo: string;
  wallpaper: string;
  wallpaperType: 'image' | 'video';
  wallpaperVersion: string;
  heroImages: string[];
  copy: CustomerCopy;
};

export const DEFAULT_STOREFRONT: Storefront = {
  logo: '',
  wallpaper: '',
  wallpaperType: 'image',
  wallpaperVersion: '',
  heroImages: [],
  copy: DEFAULT_COPY,
};

export const CATEGORY_ORDER: Category[] = [
  'Shirts',
  'T-shirts',
  'Shorts',
  'Pants',
  'Sneakers',
  'Shoes',
  'Flip-flops',
  'Handbags',
  'Caps',
];

export function sortOrdersNewestFirst(orders: Order[]): Order[] {
  return [...orders].sort((a, b) => Date.parse(b.placedAt) - Date.parse(a.placedAt));
}

const moneyFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 0,
});

export function formatMoney(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `RD$${moneyFormatter.format(safe)}`;
}

const orderDateFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

export function formatOrderDate(isoDate: string): string {
  return orderDateFormatter.format(new Date(isoDate));
}

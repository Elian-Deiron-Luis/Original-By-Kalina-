export type Category = 'Shirts' | 'T-shirts' | 'Shoes';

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

export type OrderStatus = 'new' | 'packing' | 'shipped' | 'delivered';

export type OrderLine = {
  productId: string;
  name: string;
  quantity: number;
  unitPrice: number;
};

export type Order = {
  id: string;
  customerName: string;
  placedAt: string;
  status: OrderStatus;
  items: OrderLine[];
  total: number;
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
};

export const DEFAULT_COPY: CustomerCopy = {
  announcement: 'The studio edit is here — considered pieces for everyday dressing.',
  headerCta: 'Browse the edit',
  heroEyebrow: 'Original By Kalina · The catalog',
  heroTitle: 'Pieces you’ll reach for, again and again.',
  heroLead:
    'Shirts, t-shirts and shoes chosen for slow mornings, long days and everything in between.',
  heroCta: 'Explore the collection',
  heroNote: '{count} pieces in the edit',
  heroTagLabel: 'This season',
  heroTagTitle: 'The everyday edit',
  collectionEyebrow: 'The collection',
  collectionTitle: 'Find your everyday pieces.',
  collectionNote: 'A small, considered edit. New pieces arrive as the studio grows.',
  footerLine: 'A considered wardrobe for every day.',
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

export const CATEGORY_ORDER: Category[] = ['Shirts', 'T-shirts', 'Shoes'];

export const CATEGORY_DETAILS: Record<Category, { blurb: string; image: string }> = {
  Shirts: {
    blurb: 'Linen, poplin and easy button-downs for slow mornings.',
    image: '/images/woven-shirt.jpg',
  },
  'T-shirts': {
    blurb: 'Soft jersey basics you reach for again and again.',
    image: '/images/studio-tee.jpg',
  },
  Shoes: {
    blurb: 'Comfort-first sneakers for busy days and long walks.',
    image: '/images/day-sneaker.jpg',
  },
};

export const PRODUCT_IMAGES: { src: string; label: string }[] = [
  { src: '/images/woven-shirt.jpg', label: 'Coastal blue shirt' },
  { src: '/images/folded-shirts.jpg', label: 'Folded shirts on wood' },
  { src: '/images/studio-tee.jpg', label: 'Green tees on hangers' },
  { src: '/images/white-tee.jpg', label: 'White tee' },
  { src: '/images/day-sneaker.jpg', label: 'Tan sneaker on mustard cloth' },
  { src: '/images/court-sneaker.jpg', label: 'Colourful sneakers' },
  { src: '/images/atelier-rack.jpg', label: 'Atelier clothing rack' },
];

export const DEMO_ACCOUNT = {
  name: 'Kalina',
  role: 'Owner · Studio',
  email: 'kalina@originalbykalina.demo',
  password: 'demo1234',
} as const;

export const DEMO_PRODUCTS: Product[] = [
  {
    id: 'aria-linen-shirt',
    name: 'Aria Linen Shirt',
    category: 'Shirts',
    price: 78,
    stock: 18,
    lowStockAt: 5,
    image: '/images/woven-shirt.jpg',
    details: 'Coastal blue · linen blend',
    published: true,
  },
  {
    id: 'sienna-poplin-shirt',
    name: 'Sienna Poplin Shirt',
    category: 'Shirts',
    price: 72,
    stock: 4,
    lowStockAt: 5,
    image: '/images/folded-shirts.jpg',
    details: 'Warm berry · cotton poplin',
    published: true,
  },
  {
    id: 'studio-stripe-tee',
    name: 'Studio Stripe Tee',
    category: 'T-shirts',
    price: 42,
    stock: 26,
    lowStockAt: 8,
    image: '/images/studio-tee.jpg',
    details: 'Forest green · organic cotton',
    published: true,
  },
  {
    id: 'everyday-heavyweight-tee',
    name: 'Everyday Tee',
    category: 'T-shirts',
    price: 38,
    stock: 6,
    lowStockAt: 6,
    image: '/images/white-tee.jpg',
    details: 'Cloud white · heavyweight cotton',
    published: true,
  },
  {
    id: 'mara-court-sneaker',
    name: 'Mara Court Sneaker',
    category: 'Shoes',
    price: 132,
    stock: 9,
    lowStockAt: 4,
    image: '/images/day-sneaker.jpg',
    details: 'Honey tan · soft leather',
    published: true,
  },
  {
    id: 'noa-city-sneaker',
    name: 'Noa City Sneaker',
    category: 'Shoes',
    price: 118,
    stock: 3,
    lowStockAt: 4,
    image: '/images/court-sneaker.jpg',
    details: 'Colour mix · suede and mesh',
    published: true,
  },
  {
    id: 'lena-ribbed-tee',
    name: 'Lena Ribbed Tee',
    category: 'T-shirts',
    price: 44,
    stock: 12,
    lowStockAt: 6,
    image: '/images/studio-tee.jpg',
    details: 'Sage green · ribbed cotton',
    published: false,
  },
];

export const DEMO_ORDERS: Order[] = [
  {
    id: 'OBK-1048',
    customerName: 'Maya K.',
    placedAt: '2026-12-15T09:20:00.000Z',
    status: 'new',
    items: [
      { productId: 'aria-linen-shirt', name: 'Aria Linen Shirt', quantity: 1, unitPrice: 78 },
      { productId: 'studio-stripe-tee', name: 'Studio Stripe Tee', quantity: 1, unitPrice: 42 },
    ],
    total: 120,
  },
  {
    id: 'OBK-1047',
    customerName: 'Elira D.',
    placedAt: '2026-12-14T16:45:00.000Z',
    status: 'new',
    items: [{ productId: 'mara-court-sneaker', name: 'Mara Court Sneaker', quantity: 1, unitPrice: 132 }],
    total: 132,
  },
  {
    id: 'OBK-1046',
    customerName: 'Sara P.',
    placedAt: '2026-12-13T11:10:00.000Z',
    status: 'packing',
    items: [
      {
        productId: 'everyday-heavyweight-tee',
        name: 'Everyday Tee',
        quantity: 2,
        unitPrice: 38,
      },
      { productId: 'noa-city-sneaker', name: 'Noa City Sneaker', quantity: 1, unitPrice: 118 },
    ],
    total: 194,
  },
  {
    id: 'OBK-1045',
    customerName: 'Nora B.',
    placedAt: '2026-12-11T14:05:00.000Z',
    status: 'shipped',
    items: [
      { productId: 'sienna-poplin-shirt', name: 'Sienna Poplin Shirt', quantity: 1, unitPrice: 72 },
      { productId: 'studio-stripe-tee', name: 'Studio Stripe Tee', quantity: 2, unitPrice: 42 },
    ],
    total: 156,
  },
  {
    id: 'OBK-1044',
    customerName: 'Lina M.',
    placedAt: '2026-12-09T10:30:00.000Z',
    status: 'delivered',
    items: [
      { productId: 'aria-linen-shirt', name: 'Aria Linen Shirt', quantity: 1, unitPrice: 78 },
    ],
    total: 78,
  },
];

export const ORDER_STATUSES: OrderStatus[] = ['new', 'packing', 'shipped', 'delivered'];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  new: 'New',
  packing: 'Packing',
  shipped: 'Shipped',
  delivered: 'Delivered',
};

export type CategorySummary = {
  category: Category;
  styles: number;
  pieces: number;
  lowCount: number;
  share: number;
};

export type CatalogSummary = {
  totalPieces: number;
  retailValue: number;
  publishedCount: number;
  lowStock: Product[];
  categories: CategorySummary[];
};

export function getCatalogSummary(products: Product[]): CatalogSummary {
  const totalPieces = products.reduce((sum, product) => sum + product.stock, 0);
  const retailValue = products.reduce(
    (sum, product) => sum + product.price * product.stock,
    0,
  );
  const lowStock = products.filter((product) => product.stock <= product.lowStockAt);

  const categories = CATEGORY_ORDER.map((category) => {
    const items = products.filter((product) => product.category === category);
    const pieces = items.reduce((sum, product) => sum + product.stock, 0);
    return {
      category,
      styles: items.length,
      pieces,
      lowCount: items.filter((product) => product.stock <= product.lowStockAt).length,
      share: totalPieces === 0 ? 0 : Math.round((pieces / totalPieces) * 100),
    };
  });

  return {
    totalPieces,
    retailValue,
    publishedCount: products.filter((product) => product.published).length,
    lowStock,
    categories,
  };
}

export type OrderCounts = Record<OrderStatus | 'all', number>;

export function getOrderCounts(orders: Order[]): OrderCounts {
  const counts: OrderCounts = { all: orders.length, new: 0, packing: 0, shipped: 0, delivered: 0 };
  for (const order of orders) {
    counts[order.status] += 1;
  }
  return counts;
}

export function sortOrdersNewestFirst(orders: Order[]): Order[] {
  return [...orders].sort((a, b) => Date.parse(b.placedAt) - Date.parse(a.placedAt));
}

export function countOrderItems(order: Order): number {
  return order.items.reduce((sum, item) => sum + item.quantity, 0);
}

const moneyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

export function formatMoney(value: number): string {
  return moneyFormatter.format(value);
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

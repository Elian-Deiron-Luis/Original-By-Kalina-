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
  },
];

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

  return { totalPieces, retailValue, lowStock, categories };
}

const moneyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

export function formatMoney(value: number): string {
  return moneyFormatter.format(value);
}

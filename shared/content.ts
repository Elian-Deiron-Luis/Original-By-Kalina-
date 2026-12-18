export interface CustomerContent {
  hero_eyebrow: string;
  hero_text: string;
  hero_cta_primary: string;
  hero_cta_secondary: string;
  hero_points: string;
  hero_sticker: string;
  collection_eyebrow: string;
  collection_title: string;
  search_placeholder: string;
  footer_questions: string;
  footer_note: string;
  footer_how_to: string;
  footer_steps: string;
  footer_credit: string;
  tagline_es: string;
  announcement_es: string;
  hero_eyebrow_es: string;
  hero_text_es: string;
  hero_cta_primary_es: string;
  hero_cta_secondary_es: string;
  hero_points_es: string;
  hero_sticker_es: string;
  collection_eyebrow_es: string;
  collection_title_es: string;
  search_placeholder_es: string;
  footer_questions_es: string;
  footer_note_es: string;
  footer_how_to_es: string;
  footer_steps_es: string;
  footer_credit_es: string;
}

export const DEFAULT_CONTENT: CustomerContent = {
  hero_eyebrow: "{store} · New season",
  hero_text:
    "T-shirts, shirts, shorts, pants, sneakers, shoes, flip-flops, handbags and men's caps picked with care. Pick your size, add to your cart and send your order in a few clicks.",
  hero_cta_primary: "Shop the catalog",
  hero_cta_secondary: "Contact the shop",
  hero_points: "Small batches\nEasy ordering\nEasy delivery to your door",
  hero_sticker: "Original pieces",
  collection_eyebrow: "The collection",
  collection_title: "Find your next favorite piece",
  search_placeholder: "Search tee, linen, sneakers...",
  footer_questions: "Questions about an order?",
  footer_note: "Send your order code (OBK-...) when you write to us.",
  footer_how_to: "How to order",
  footer_steps:
    "Pick a piece and your size.\nAdd it to the cart.\nFill in your name and phone.\nWait for the owner to confirm.",
  footer_credit: "© {year} {store} · Catalog app",

  // Spanish copy used when the customer switches the catalog to Español.
  tagline_es: "Piezas suaves para mañanas sin prisa.",
  announcement_es:
    "La selección del estudio ya está aquí — piezas pensadas para vestir todos los días.",
  hero_eyebrow_es: "{store} · Nueva temporada",
  hero_text_es:
    "Camisetas, Camisas, Shorts, Pantalones, Tenis, Zapatos, Chancletas, Carteras y Gorras de Hombre elegidas con cuidado. Elige tu talla, añádelo al carrito y envía tu pedido en unos pocos clics.",
  hero_cta_primary_es: "Ver el catálogo",
  hero_cta_secondary_es: "Contactar a la tienda",
  hero_points_es: "Lotes pequeños\nPedidos fáciles\nEntrega fácil a tu puerta",
  hero_sticker_es: "Piezas originales",
  collection_eyebrow_es: "La colección",
  collection_title_es: "Encuentra tu próxima pieza favorita",
  search_placeholder_es: "Buscar camiseta, lino, tenis...",
  footer_questions_es: "¿Preguntas sobre un pedido?",
  footer_note_es: "Envía el código de tu pedido (OBK-...) cuando nos escribas.",
  footer_how_to_es: "Cómo pedir",
  footer_steps_es:
    "Elige una pieza y tu talla.\nAñádela al carrito.\nEscribe tu nombre y teléfono.\nEspera a que el dueño confirme.",
  footer_credit_es: "© {year} {store} · App del catálogo",
};

export const CONTENT_FIELDS: {
  key: keyof CustomerContent;
  label: string;
  multiline?: boolean;
}[] = [
  { key: "hero_eyebrow", label: "Hero, small line above the title" },
  { key: "hero_text", label: "Hero paragraph", multiline: true },
  { key: "hero_cta_primary", label: "Hero main button" },
  { key: "hero_cta_secondary", label: "Hero second button" },
  { key: "hero_points", label: "Hero bullet points (one per line)", multiline: true },
  { key: "hero_sticker", label: "Sticker on the hero photo" },
  { key: "collection_eyebrow", label: "Collection, small line" },
  { key: "collection_title", label: "Collection title" },
  { key: "search_placeholder", label: "Search box placeholder" },
  { key: "footer_questions", label: "Footer, contact title" },
  { key: "footer_note", label: "Footer, small note under the contact" },
  { key: "footer_how_to", label: "Footer, how-to title" },
  { key: "footer_steps", label: "Footer, how-to steps (one per line)", multiline: true },
  { key: "footer_credit", label: "Footer, bottom line" },
];

export const CONTENT_FIELDS_ES: {
  key: keyof CustomerContent;
  label: string;
  multiline?: boolean;
}[] = [
  { key: "tagline_es", label: "Spanish · Tagline (big hero title and footer line)" },
  { key: "announcement_es", label: "Spanish · Announcement bar" },
  { key: "hero_eyebrow_es", label: "Spanish · Hero, small line above the title" },
  { key: "hero_text_es", label: "Spanish · Hero paragraph", multiline: true },
  { key: "hero_cta_primary_es", label: "Spanish · Hero main button" },
  { key: "hero_cta_secondary_es", label: "Spanish · Hero second button" },
  { key: "hero_points_es", label: "Spanish · Hero bullet points (one per line)", multiline: true },
  { key: "hero_sticker_es", label: "Spanish · Sticker on the hero photo" },
  { key: "collection_eyebrow_es", label: "Spanish · Collection, small line" },
  { key: "collection_title_es", label: "Spanish · Collection title" },
  { key: "search_placeholder_es", label: "Spanish · Search box placeholder" },
  { key: "footer_questions_es", label: "Spanish · Footer, contact title" },
  { key: "footer_note_es", label: "Spanish · Footer, small note under the contact" },
  { key: "footer_how_to_es", label: "Spanish · Footer, how-to title" },
  {
    key: "footer_steps_es",
    label: "Spanish · Footer, how-to steps (one per line)",
    multiline: true,
  },
  { key: "footer_credit_es", label: "Spanish · Footer, bottom line" },
];

export function parseContent(raw: string | undefined): CustomerContent {
  const content: CustomerContent = { ...DEFAULT_CONTENT };
  if (!raw) return content;

  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    (Object.keys(DEFAULT_CONTENT) as (keyof CustomerContent)[]).forEach((key) => {
      if (typeof parsed[key] === "string") content[key] = parsed[key] as string;
    });
  } catch {
    // A broken value falls back to the defaults.
  }
  return content;
}

export function fillContent(
  text: string,
  values: { store: string; year: string },
): string {
  return text.replace(/\{store\}/g, values.store).replace(/\{year\}/g, values.year);
}

export function splitLines(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

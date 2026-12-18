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
}

export const DEFAULT_CONTENT: CustomerContent = {
  hero_eyebrow: "{store} · New season",
  hero_text:
    "T-shirts, shirts, shorts, pants, sneakers, shoes, flip-flops, handbags and caps picked with care. Pick your size, add to your cart and send your order in a few clicks.",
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

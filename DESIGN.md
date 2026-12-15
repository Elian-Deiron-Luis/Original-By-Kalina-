# Design — Original By Kalina

Source of truth for **colors and fonts** in both apps (`frontend/` and `owner/`).
`design.pen` is the source of truth for layout and look when a design file is added to the repo.

## Colors

| Role | Name | Hex |
| --- | --- | --- |
| Page background | Warm cream | `#FAF6F0` (owner app: `#F7F2EB`) |
| Soft background | Sand | `#F3EBE2` |
| Cards | White | `#FFFFFF` |
| Main text | Espresso ink | `#241C18` |
| Secondary text | Soft brown | `#4A3F38` |
| Muted text | Taupe | `#7B6E64` |
| Brand / buttons | Terracotta | `#B4533A` |
| Brand hover / price text | Deep terracotta | `#8E3F2B` |
| Brand tint | Peach | `#F6E4DB` |
| Lines / borders | Warm line | `#E9DDD1` |
| Success | Forest | `#2F6B4F` on `#E3F1E9` |
| Warning / low stock | Amber | `#A86A12` on `#FBEFD9` |
| Error / danger | Brick | `#B3261E` on `#FBE8E6` |
| Info / shipped | Denim | `#35506F` on `#E5ECF5` |

## Fonts

- **Headings:** Cormorant Garamond (600 / 700), fallback `Georgia, "Times New Roman", serif`.
- **Body and UI:** Inter (400 / 500 / 600 / 700), fallback `system-ui, -apple-system, "Segoe UI", sans-serif`.
- Loaded from Google Fonts in both `index.html` files. Apps still work offline with the fallback fonts.

## Shape and spacing

- Card radius: `18px` (large 22–24px for modals and hero cards). Buttons and chips are pill-shaped.
- Soft shadow: `0 4px 16px rgba(36, 28, 24, 0.06)`. Strong shadow: `0 14px 40px rgba(36, 28, 24, 0.09)`.
- Customer app: light cream background, dark espresso footer, terracotta accents.
- Owner app: dark espresso sidebar with terracotta active tab, warm cream workspace and white cards.

## Rules

1. Change colors here first, then update the `:root` variables in `frontend/src/styles.css` and `owner/src/styles.css`.
2. Always use CSS variables (`var(--accent)`, etc.), never raw hex values inside components.
3. The customer app never shows editing controls. All editing lives in the owner app.

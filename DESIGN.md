# Original By Kalina — Design System

Source of truth for colors and fonts. `design.pen` is not in the repo yet; when it is added, use it for layout and keep these tokens aligned.

## Mood

A calm, warm editorial boutique: paper, clay, espresso, and soft botanical green. Generous white space, serif headlines, quiet details, and clear shopping data.

## Colors

| Token | Hex | Used for |
| --- | --- | --- |
| Canvas | `#F4EEE5` | Dashboard page background |
| Surface | `#FFFCF7` | Cards, panels, login panel |
| Surface bright | `#FFFDFA` | Inputs and raised details |
| Ink | `#241C18` | Headlines, body, primary button |
| Ink soft | `#3C302A` | Hover states |
| Muted | `#7A6B61` | Supporting text |
| Line | `#E5D8CA` | Card borders and dividers |
| Line soft | `#EFE6DC` | Table dividers |
| Terracotta | `#AE4A31` | Brand seal, accents, warnings |
| Terracotta dark | `#8E3823` | Eyebrows and text links on light |
| Terracotta soft | `#F3D8CB` | Icon chips |
| Sage | `#5F8164` | In-stock and healthy states |
| Gold | `#BD8A50` | Shoes category meter |
| Espresso | `#201916` | Dark sidebar and login overlay |

## Typography

- **Display:** Fraunces (fallback: Georgia, serif). Headlines, big numbers, brand name. Weight 400–600, tight tracking on large sizes.
- **Body and UI:** DM Sans (fallback: Segoe UI, sans-serif). Labels, forms, tables, buttons, supporting copy.

Both fonts load from Google Fonts in `frontend/index.html`. The app still works with fallback fonts offline.

## Shape and spacing

- Panels: `24px` radius; cards and inputs: `14px`–`22px`; pills and primary buttons: fully rounded.
- Sidebar width: `268px` on desktop; it becomes a top bar under `980px`.
- Use soft, warm shadows, not heavy drop shadows. Example: `0 22px 48px -38px rgba(45, 30, 22, 0.45)`.
- Focus rings use terracotta `2px` outlines with a `3px` offset.
- Respect `prefers-reduced-motion`.

## Screens in this version

### Login

- Split layout on desktop: editorial photo on the left, sign-in form on the right.
- On mobile the photo panel is hidden and the brand mark sits above the form.
- Shows demo account details and a working "Fill demo details" button.
- Uses inline validation messages with `role="alert"`.

### Dashboard

- Dark espresso sidebar with Overview active; Catalog and Orders are marked "Soon".
- Greeting with date, demo-mode pill, and a "View collection" button that scrolls to the category cards.
- Three summary cards: pieces in stock, retail value, low stock.
- Three category cards: Shirts, T-shirts, Shoes, each with stock share and low-stock count.
- "Running low" panel and a read-only "Collection snapshot" table.
- Sign out button in the sidebar/top bar clears the session.

## Voice

Short, warm, clear English. No jargon, no hype. Labels describe what the user sees ("Pieces in stock", "Running low").

# Original By Kalina — Design System

Source of truth for colors and fonts. `design.pen` is not in the repo yet; when it is added, use it for layout and keep these tokens aligned.

## Mood

A calm, warm editorial boutique: paper, clay, espresso, and soft botanical green. Generous white space, serif headlines, quiet details, and clear shopping data.

## Colors

| Token | Hex | Used for |
| --- | --- | --- |
| Canvas | `#F4EEE5` | Dashboard and owner page background |
| Shop canvas | `#F7F2EA` | Customer catalog background |
| Surface | `#FFFCF7` | Cards, panels, login panel |
| Surface bright | `#FFFDFA` | Inputs and raised details |
| Ink | `#241C18` | Headlines, body, primary button, announcement bar |
| Ink soft | `#3C302A` | Hover states |
| Muted | `#7A6B61` | Supporting text |
| Line | `#E5D8CA` | Card borders and dividers |
| Line soft | `#EFE6DC` | Table and order dividers |
| Terracotta | `#AE4A31` | Brand seal, accents, warnings, switches |
| Terracotta dark | `#8E3823` | Eyebrows and text links on light |
| Terracotta soft | `#F3D8CB` | Icon chips, order ID tags |
| Sage | `#5F8164` | In-stock, delivered, and healthy states |
| Gold | `#BD8A50` | Shoes meter, packing status |
| Espresso | `#201916` | Dark sidebar, footer, login overlay |

Status colors:

- New order: `#A6432C` on `#FAECE4`
- Packing: `#8A6428` on `#FAF0DE`
- Shipped: `#3F647A` on `#EAF0F4`
- Delivered / published: `#4A6A50` on `#EEF4EC`
- Hidden: `#75675D` on `#F1E9E0`

## Typography

- **Display:** Fraunces (fallback: Georgia, serif). Headlines, big numbers, product names, prices. Weight 400–600, tight tracking on large sizes.
- **Body and UI:** DM Sans (fallback: Segoe UI, sans-serif). Labels, forms, tables, buttons, supporting copy.

Both fonts load from Google Fonts in each HTML entry. Both apps still work with fallback fonts offline.

## Shape and spacing

- Panels: `24px` radius; product cards and images: `16px`–`28px`; pills and primary buttons: fully rounded.
- Owner sidebar width: `268px` on desktop. Under `980px` it becomes a two-row top bar: brand and account, then Overview / Orders / Catalog tabs.
- Use soft, warm shadows, not heavy drop shadows. Example: `0 22px 48px -38px rgba(45, 30, 22, 0.45)`.
- Focus rings use terracotta `2px` outlines with a `3px` offset. The edit switch shows its focus ring on the visible track.
- Respect `prefers-reduced-motion`.

## Two-app structure

- **Customer app** (`frontend/index.html`, `/`) — public, read-only catalog. No login, no edit controls, no order data.
- **Owner app** (`frontend/owner/index.html`, `/owner/`) — private studio. Login, overview, orders, and catalog editor.

The apps share a demo data layer in `frontend/src/shared/`. The owner app saves an owner catalog (all pieces, including drafts) and a public catalog (published pieces only). The customer app reads only the public catalog.

## Screens

### Customer catalog

- Dark announcement bar, sticky light header with brand, category links, and "Browse the edit".
- Editorial hero: large Fraunces headline on the left; layered photo collage on the right with a floating "The everyday edit" tag.
- Section header with a short note, then filter pills: All, Shirts, T-shirts, Shoes, each with a count.
- Three-column product grid on desktop, two columns on tablet, one column on phone.
- Product cards show a photo, category, price, name, short description, and a gentle "Only N left" badge when stock is low. Sold-out pieces show "Sold out".
- No edit buttons or owner links. Footer uses the dark espresso background.

### Owner login

- Split layout on desktop: editorial photo on the left, sign-in form on the right.
- On mobile the photo panel is hidden and the brand mark sits above the form.
- Shows demo account details and a working "Fill demo details" button.
- Inline validation messages use `role="alert"`.

### Owner overview

- Dark espresso sidebar: Overview, Orders, Catalog, "Open catalog" link, owner-only note, account card, and sign-out.
- Greeting with date, demo-mode pill, and "Open customer app" link.
- Four summary cards: pieces in stock, retail value, low stock, new orders.
- Three category cards: Shirts, T-shirts, Shoes, each with stock share and low-stock count.
- "Running low" panel and "Latest from customers" panel with the three newest demo orders.

### Owner orders

- Header with order count and a read-only note.
- Four summary cards: New orders, Packing, Shipped, Delivered.
- All orders list, newest first: order ID, date, customer name, items, status, total, and item count.
- Orders are demo data until checkout and a backend exist.

### Owner catalog

- Header explains that these controls are owner-only, with an "Open customer app" link.
- Table columns: Piece, Category, Price, Stock, Customer view, Edit.
- Low stock numbers use terracotta bold text. Customer view shows Published or Hidden.
- On phones the table keeps Piece, Customer view, and Edit; category, price, stock, and low-stock note move under the piece name.
- After saving, a green notice says the customer app is up to date.

### Edit piece dialog

- Centered dialog on desktop, bottom sheet on phones, with a dimmed blurred backdrop.
- Fields: Name, Category, Price (USD), Stock, Photo (choose from local studio photos), Short description, and a "Show in customer catalog" switch.
- Price and stock accept whole numbers of 0 or more. Name and description are required.
- Validation errors appear inline with `role="alert"`. Escape, Cancel, the close button, and clicking the backdrop close the dialog.
- Save updates both the owner catalog and the public catalog.

## Voice

Short, warm, clear English. No jargon, no hype. Labels describe what the user sees ("Pieces in stock", "Running low", "Show in customer catalog").

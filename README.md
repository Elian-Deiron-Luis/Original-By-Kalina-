# Original By Kalina

A shop app for shirts, t-shirts, and shoes. This version is **frontend-only** and has two apps:

- **Customer catalog** at `/` — public and read-only. Customers can browse pieces and filter by category. There is no login and no edit button.
- **Owner studio** at `/owner/` — protected by the demo login. The owner can see orders, edit pieces, and choose what customers see.

Both apps run on one Vite server and share browser `localStorage`, so changes in the owner app appear in an open customer tab right away.

## Run both apps

```powershell
cd frontend
npm install
npm run dev
```

- Customer app: <http://localhost:5173/>
- Owner app: <http://localhost:5173/owner/>

### Demo owner login

- **Email:** `kalina@originalbykalina.demo`
- **Password:** `demo1234`

This is demo data only. There is no real account and nothing is sent to a server.

## Try it

1. Open the customer app and the owner app in two browser tabs.
2. In the owner app, click **Fill demo details**, then **Enter the studio**.
3. Open **Orders** to see five demo orders. This page is read-only for now.
4. Open **Catalog**. Click **Edit** on any piece and change its name, category, price, stock, description, photo, or **Show in customer catalog** switch.
5. Click **Save changes**. The customer tab updates by itself. Hidden pieces disappear from the customer app.
6. Use the sign-out button to leave the owner app.

Customers cannot place real orders yet. The five orders on the Orders page are seeded demo data.

## Who can do what

- **Customer app:** loads only the published catalog. It has no login, no order data, and no edit controls.
- **Owner app:** requires sign-in. Orders and editing controls live only in this app.
- **Demo limit:** because this version has no backend, all data lives in the browser. A technical customer could still inspect or change browser data. Real login, real permissions, and saved orders need the FastAPI backend and database in a later step.

## Test and build

```powershell
cd frontend
npm test
npm run build
```

14 tests cover the customer catalog, owner login, orders, editing, hiding pieces, validation, and sign-out.

## Project layout

- `frontend/index.html` — customer app entry
- `frontend/owner/index.html` — owner app entry
- `frontend/src/customer/` — customer catalog app
- `frontend/src/owner/` — owner login, overview, orders, catalog, and edit form
- `frontend/src/shared/` — brand mark, icons, demo data, storage, shared theme
- `frontend/src/test/` — tests for both apps
- `backend/` — planned (FastAPI + SQLAlchemy + Alembic with uv)
- `AGENTS.md` — how we work on this project
- `DESIGN.md` — colors, fonts, and screen notes

## Demo data

Saved in browser `localStorage`:

- `original-by-kalina:session` — owner sign-in
- `original-by-kalina:owner-catalog` — all pieces, including hidden drafts
- `original-by-kalina:public-catalog` — published pieces only (read by the customer app)
- `original-by-kalina:orders` — demo orders (read by the owner app)

Clear the site data in your browser to reset the demo.

Demo photos are from [Unsplash](https://unsplash.com).

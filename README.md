# Original By Kalina

Clothing shop app with **two separate apps** and one shared backend:

| App | Folder | Who uses it | What it does |
| --- | --- | --- | --- |
| **Customer catalog** | `frontend/` | Customers | Browse t-shirts, shirts and shoes, filter by category, pick sizes, add to cart and send an order. Read-only: customers can never edit the shop. |
| **Owner studio** | `owner/` | Owner (passcode) | Add / edit / hide / delete products, edit everything customers see on the storefront, and see + manage every customer order. |
| **API** | `backend/` | Both apps | FastAPI + SQLAlchemy + Alembic. SQLite in development, Neon Postgres in production. |

The owner app edits the customer app. Customers do not get any edit tools, and the API rejects edit requests without the owner passcode.

## Stack

- Frontend (customer): Preact + TypeScript + Vite in `frontend/`
- Frontend (owner): Preact + TypeScript + Vite in `owner/`
- Shared types + demo store: `shared/`
- Backend: FastAPI + SQLAlchemy + Alembic with `uv` in `backend/`
- Demo mode: browser `localStorage`, no backend
- Development: SQLite (`backend/original_kalina.db`)
- Production: Neon Postgres, hosted on Vercel
- Design: `DESIGN.md` (colors and fonts), `design.pen` (layout, when added)

## Quick start (development, with backend)

You need Node.js 22+ and `uv`.

**Terminal 1 — backend**

```powershell
cd backend
uv sync
uv run uvicorn app.main:app --reload --port 8000
```

The first start creates `backend/original_kalina.db` and fills it with 8 demo products. API docs: http://localhost:8000/docs

**Terminal 2 — customer catalog**

```powershell
cd frontend
npm install
npm run dev
```

Open http://localhost:5173

**Terminal 3 — owner studio**

```powershell
cd owner
npm install
npm run dev
```

Open http://localhost:5174 and enter the owner passcode: **`kalina-demo`** (local default, set `OWNER_PASSWORD` to change it).

Shortcuts from the repo root: `npm run install:all`, `npm run dev:api`, `npm run dev:catalog`, `npm run dev:owner`.

## Demo mode (no backend)

Demo mode saves everything in `localStorage`. From the repo root:

```powershell
npm run install:all
npm run demo
```

Open http://localhost:4173/ (customer) and http://localhost:4173/owner/ (owner, passcode `kalina-demo`).
Both apps share the same browser data, so owner changes show up in the customer catalog and customer orders show up in the owner studio. To reset demo data, clear the site data of `localhost:4173` in the browser.

To use demo mode in dev servers, create `frontend/.env.local` and `owner/.env.local` with `VITE_DEMO_MODE=true`. Note: different ports have separate `localStorage`, so use `npm run demo` to see the same data in both apps.

## How to test the main flow

1. Open the customer catalog and the owner studio.
2. In the owner studio, open **Storefront** and change the store name, announcement, logo, hero photo, wallpaper (photo or video) or any of the **customer words**. Save.
3. Go back to the customer catalog and press refresh (F5). The new text appears.
4. In the customer catalog, choose a size, add a product to the cart, write your name and phone and place the order. Note the order code (`OBK-XXXXXX`).
5. In the owner studio, open **Orders**. The order is there with the customer name, phone, items and total. Change the status to **Preparing** or **Delivered**.
6. In the owner studio, open **Products** and edit a price or hide a product. Refresh the customer catalog to see the change.
7. Try opening http://localhost:8000/api/owner/orders in the browser: it returns `401 Owner login required`, because only the owner app has the passcode.

## Tests

```powershell
cd backend
uv run pytest
```

Covers: public catalog, owner protection, product create/update/delete reflected in the customer catalog, storefront settings, order creation, stock changes, free shipping, cancel/restock and validation.

Build check for both frontends (also type-checks TypeScript):

```powershell
npm run build
```

## API overview

Public (customer app):

- `GET /api/products?category=&q=` — visible products (featured first)
- `GET /api/settings` — storefront settings
- `GET /api/wallpaper`, `GET /api/logo`, `GET /api/hero-image` — the uploaded background, logo and hero photo
- `POST /api/orders` — place an order (validates stock and sizes, decreases stock)
- `GET /api/health`

Owner only (need `X-Owner-Key` header, obtained by logging in with the passcode):

- `POST /api/owner/login`
- `GET /api/owner/products`, `POST /api/owner/products`, `PUT /api/owner/products/{id}`, `DELETE /api/owner/products/{id}`
- `GET /api/owner/settings`, `PUT /api/owner/settings`
- `GET /api/owner/orders`, `PATCH /api/owner/orders/{id}/status`
- `GET /api/owner/stats`

Order statuses: `new`, `preparing`, `shipped`, `delivered`, `cancelled`. Cancelling returns stock to the catalog; reopening takes it again.

## Environment variables

Names only are in `.env.example` files. Copy to `.env` / `.env.local` and never commit real values.

| File | Variable | Purpose |
| --- | --- | --- |
| `backend/.env.example` | `DATABASE_URL` | SQLite path or Neon Postgres URL. Empty = local SQLite |
| `backend/.env.example` | `DATABASE_URL_UNPOOLED` | Neon direct URL, used only by migrations |
| `backend/.env.example` | `ENVIRONMENT` | `production` switches the app to Neon |
| `backend/.env.example` | `OWNER_PASSWORD` | Owner passcode. Local default `kalina-demo` |
| `backend/.env.example` | `FRONTEND_ORIGINS` | Extra allowed CORS origins, comma separated |
| `frontend/.env.example` | `VITE_API_URL` | Backend URL (dev default `http://localhost:8000`) |
| `frontend/.env.example` | `VITE_DEMO_MODE` | `true` forces localStorage demo mode |
| `owner/.env.example` | `VITE_API_URL` | Backend URL |
| `owner/.env.example` | `VITE_DEMO_MODE` | `true` forces localStorage demo mode |
| `owner/.env.example` | `VITE_CATALOG_URL` | Link to the customer app shown in the sidebar |

## Database migrations

```powershell
cd backend
uv run alembic upgrade head
```

`0001_initial` creates `products`, `store_settings`, `orders` and `order_items`. On startup the app also calls `create_all` and seeds demo data if the tables are empty, which makes local development easy.

## Shortcuts (Make)

```powershell
make demo             # browser-only demo (both frontends, no backend)
make dev              # FastAPI on SQLite
make build            # build both frontends
make test             # backend tests
make migrate-prod     # Neon: create/update the tables (direct connection)
make seed-credentials # Neon: the single owner login, no demo data
make backend-prod     # Neon: run the API in production mode
```

`make` is optional: every target is a short command you can copy from the `Makefile`.

## Production database (Neon)

`ENVIRONMENT=production` switches the app to Neon Postgres. Development stays on SQLite and the demo stays browser-only.

1. Sign in once with the Neon CLI: `neon login` (or set `NEON_API_KEY` in the environment).
2. Create or link a Neon project (for example `OriginalByKalina.com`) and copy its connection strings.
3. Create `backend/.env.production` (never commit it):

   ```text
   ENVIRONMENT=production
   DATABASE_URL=<pooled connection string>
   DATABASE_URL_UNPOOLED=<direct connection string>
   OWNER_PASSWORD=<a private passcode>
   ```

4. `make migrate-prod` creates the tables. Migrations use the direct `DATABASE_URL_UNPOOLED`.
5. `make seed-credentials` creates the single owner login. No demo products or orders are copied.
6. `make backend-prod` runs the API against Neon. The app connects with the pooled `DATABASE_URL`.

Set `OWNER_PASSWORD` to a strong secret in production. Deploy the two frontends with `VITE_API_URL` set to the backend URL. Never commit `.env`, passwords, keys or tokens.

## Project structure

```
frontend/     customer catalog app (Preact + Vite)
owner/        owner studio app (Preact + Vite)
backend/      FastAPI API, SQLAlchemy models, Alembic migrations, tests
shared/       TypeScript types + localStorage demo store used by both apps
scripts/      serve-demo.mjs (serves both built apps on one origin)
DESIGN.md     colors and fonts
AGENTS.md     working rules for AI helpers
```

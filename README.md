# Original By Kalina

Clothing shop app with **two separate apps** and one shared backend:

| App | Folder | Who uses it | What it does |
| --- | --- | --- | --- |
| **Customer catalog** | `frontend/` | Customers | Sign in with email (demo code), see the studio hero with video wallpaper and contrast colors, browse shirts, t-shirts and shoes, buy a piece (card or cash meet-up), and edit or follow up on their own orders. Read-only: customers can never edit the shop. |
| **Owner studio** | `owner/` | Owner (passcode) | Add / edit / hide / delete products, edit everything customers see on the storefront, and see + manage every customer order (payment, meet-up day/place, delivery date). |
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
2. In the customer catalog, enter your email (or use Gmail / Apple) and press **Send my code**. Demo mode shows the 6-digit code on screen; with the backend running it arrives by email (see **Customer accounts** below). Type it and enter the shop.
3. In the owner studio, open **Storefront** and change the store name, announcement, logo, hero photo, wallpaper (photo or video) or any of the **customer words**. Save.
4. Go back to the customer catalog and press refresh (F5). The new text, hero photo, video wallpaper and contrast colors appear.
5. In the customer catalog, click a product, write your name, choose **Card (BHD bank transfer)** or **Cash (meet in person)**, pick the meet-up date and place, and confirm. Note the order code (`OBK-XXXXXX`).
6. In **My orders**, see your order, the delivery reminder, and use **Edit order** to change the quantity, swap a piece for another one, or delete the order while the status is still **New**.
7. In the owner studio, open **Orders**. The order is there with the customer name, items, payment, meet-up date/place, delivery date and total. Change the status to **Preparing** or **Delivered** (after that, the customer can no longer edit it), or press **Delete order** to remove it.
8. In the owner studio, open **Products** and edit a price or hide a product. Refresh the customer catalog to see the change.
9. Try opening http://localhost:8000/api/owner/orders in the browser: it returns `401 Owner login required`, because only the owner app has the passcode.

## Tests

```powershell
cd backend
uv run pytest
```

Covers: public catalog, owner protection, product create/update/delete reflected in the customer catalog, storefront settings, order creation, stock changes, free shipping, cancel/restock, customer order lookup/edit by email, cash meet-up details, validation, and the email-code account flow (code hashing, 5-minute expiry, single use, attempts, resend cooldown, rate limits).

Build check for both frontends (also type-checks TypeScript):

```powershell
npm run build
```

## API overview

Public (customer app):

- `GET /api/products?category=&q=` — visible products (featured first)
- `GET /api/settings` — storefront settings
- `GET /api/wallpaper`, `GET /api/logo`, `GET /api/hero-image` — the uploaded background, logo and hero photo
- `POST /api/customer/register` — email a 6-digit code to open an account
- `POST /api/customer/resend` — email a new code (60 second cooldown, hourly limits)
- `POST /api/customer/verify` — check the code, get a session token
- `POST /api/orders` — place an order (needs `Authorization: Bearer <token>`; name, payment, cash meet-up date/place, delivery date; validates stock, decreases stock, merges into the open `new` order for the same email)
- `GET /api/orders?email=` — the customer's orders by email (same token, email must match)
- `PATCH /api/orders/{id}` — customer edits items and meet-up details while the order is still `new` (a piece can be swapped for another one)
- `DELETE /api/orders/{id}` — customer deletes their own `new` order; the stock returns
- `GET /api/health`

Owner only (need `X-Owner-Key` header, obtained by logging in with the passcode):

- `POST /api/owner/login`
- `GET /api/owner/products`, `POST /api/owner/products`, `PUT /api/owner/products/{id}`, `DELETE /api/owner/products/{id}`
- `GET /api/owner/settings`, `PUT /api/owner/settings`
- `GET /api/owner/orders`, `PATCH /api/owner/orders/{id}/status`, `DELETE /api/owner/orders/{id}`
- `GET /api/owner/stats`

Order statuses: `new`, `preparing`, `shipped`, `delivered`, `cancelled`. Cancelling returns stock to the catalog; reopening takes it again. Deleting an order also returns stock, except for orders that were shipped/delivered (the pieces left the shop) or already cancelled (stock came back before).

## Environment variables

Names only are in `.env.example` files. Copy to `.env` / `.env.local` and never commit real values.

| File | Variable | Purpose |
| --- | --- | --- |
| `backend/.env.example` | `DATABASE_URL` | SQLite path or Neon Postgres URL. Empty = local SQLite |
| `backend/.env.example` | `DATABASE_URL_UNPOOLED` | Neon direct URL, used only by migrations |
| `backend/.env.example` | `ENVIRONMENT` | `production` switches the app to Neon |
| `backend/.env.example` | `OWNER_PASSWORD` | Owner passcode. Local default `kalina-demo` |
| `backend/.env.example` | `RESEND_API_KEY` | Resend key for customer verification emails |
| `backend/.env.example` | `FROM_EMAIL` | Sender, like `Original By Kalina <codes@yourdomain.com>` |
| `backend/.env.example` | `FRONTEND_ORIGINS` | Extra allowed CORS origins, comma separated |
| `frontend/.env.example` | `VITE_API_URL` | Backend URL (dev default `http://localhost:8000`) |
| `frontend/.env.example` | `VITE_DEMO_MODE` | `true` forces localStorage demo mode |
| `owner/.env.example` | `VITE_API_URL` | Backend URL |
| `owner/.env.example` | `VITE_DEMO_MODE` | `true` forces localStorage demo mode |
| `owner/.env.example` | `VITE_CATALOG_URL` | Link to the customer app shown in the sidebar |

## Customer accounts (email verification)

The customer app is passwordless: the customer writes an email, the backend emails a **6-digit code**, and the code opens a session.

- Codes are random (`secrets`), stored **hashed** (PBKDF2 + salt), expire after **5 minutes**, allow **5 tries**, and work once.
- A new code replaces the old one. Sending is limited to one code per **60 seconds** and a few per hour per email and per connection.
- Sessions last 30 days. Order routes require `Authorization: Bearer <token>` and the email in the request must match the session.
- The owner app is unchanged: it still uses the owner passcode.

To send real emails with Resend:

1. Create a free account at [resend.com](https://resend.com) and verify your account.
2. Add your domain under **Domains** (for example `originalbykalina.com`). Resend shows DNS records (SPF, DKIM, and a DMARC suggestion). Add them in the place where your domain's DNS lives, then press **Verify** in Resend. Without a verified domain, Resend only sends to your own account email.
3. Create an **API key** under **API Keys** (sending permission).
4. Set `RESEND_API_KEY` and `FROM_EMAIL` (for example `Original By Kalina <codes@originalbykalina.com>`) in `backend/.env` for local work, and in the Vercel backend project for production.
5. Redeploy the backend after changing environment variables.

In demo mode (`npm run demo`) the code is still shown on screen and no email is sent.

## Database migrations

```powershell
cd backend
uv run alembic upgrade head
```

`0001_initial` creates `products`, `store_settings`, `orders` and `order_items`. `0005_customer_orders` adds payment and delivery details (`payment`, `meet_at`, `meet_place`, `deliver_at`) to orders. `0006_product_image_text` makes `products.image_url` a `TEXT` column so long image data fits. `0007_customer_accounts` adds `customer_accounts`, `email_codes` and `customer_sessions` for the email-code login. On startup in development the app also calls `create_all` and seeds demo data if the tables are empty, which makes local development easy.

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

## Live deployment (Vercel)

The apps run as three separate Vercel projects from the same GitHub repo, each with its own Root Directory:

| App | URL | Root Directory |
| --- | --- | --- |
| Customer catalog | https://original-by-kalina-customers.vercel.app | `frontend` |
| Owner studio | https://original-by-kalina.vercel.app | `owner` |
| Backend API | https://backend-phi-sable-40.vercel.app | `backend` |

Environment variables (names only, set in the Vercel dashboard):

- Backend: `ENVIRONMENT`, `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `OWNER_PASSWORD`
- Customer: `VITE_API_URL`
- Owner: `VITE_API_URL`, `VITE_CATALOG_URL`

The customer and owner apps are rebuilt from a branch only if their root directory changes. Pushing to `main` deploys all three.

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

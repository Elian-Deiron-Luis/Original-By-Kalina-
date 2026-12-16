# Original By Kalina

A shop app for shirts, t-shirts, and shoes. This version is **frontend-only** and has two apps:

- **Customer catalog** at `/` — customers sign in with their Gmail, email or Apple account address, then browse pieces, filter by category, order a piece and follow their orders. There is no edit button.
- **Owner studio** at `/owner/` — protected by the demo login. The owner can see orders, add, edit or delete pieces and their photos, edit the words and photos on the customer page, upload a customer logo, and set the customer wallpaper as a photo or a short video.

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
3. Open **Orders** to create, edit or delete orders. Stock goes down when you save an order and comes back when you delete one.
4. Open **Catalog**. Click **Edit** on any piece and change its name, category, price, stock, description, photo, or **Show in customer catalog** switch. Use **Upload photo** to pick a JPG, PNG or WebP from your computer, or choose one of the preset photos.
5. Click **Save changes**. The customer tab updates by itself. Hidden pieces disappear from the customer app.
6. In the same **Catalog** page, click **Add a piece** to create a new product. Click **Delete** on a row, then **Delete?** to confirm, to remove a piece.
7. Open **Storefront**. Use **Upload logo** to change the logo in the customer header and footer, and **Upload wallpaper** to change the background behind the customer catalog. You can upload a photo (JPG, PNG or WebP) or a short video (MP4 or WebM up to 40 MB). Videos loop silently in the customer app. Portrait wallpapers show as a centered vertical column; landscape wallpapers fill the page.
8. In **Storefront** you can also change the **Customer photos** (the first two are the hero photos, extra ones show in a row below) and edit every line of **Customer words** that customers read. Check the live preview, then click **Save changes**.
9. Use the sign-out button to leave the owner app.

### Customer app

1. Open the customer app. Pick **Gmail**, **Email** or **Apple**, enter that account's email and click **Send my code**. This demo cannot send real email, so the 6-digit code is shown on the screen: type it and click **Verify and enter**. No password is needed.
2. Click any piece's photo. Write your name, choose how many you want, pick **Card** or **Cash** and read the total, then click **Continue**.
3. If you chose **Cash**, pick the day and the place to meet. If you chose **Card**, you see the BHD account details (account `12096370019`, Stanislav Kalina, `402-2232873-0`).
4. The order is saved: it appears in **My orders** in the customer app and in the owner app's Orders page. Stock goes down.
5. Order another piece and it is added to your open order (same order number) until the owner starts packing it.
6. In **My orders**, click **Edit order** to change quantities, remove a piece, or change the date and place. Stock is adjusted when you save.
7. When the delivery day is 0–2 days away, a reminder bar appears at the top and the order is marked **Arriving soon** in **My orders**.

The checkout is a demo: no real payment is taken online.

Uploaded images are resized in the browser before they are saved, so they fit in `localStorage`. A wallpaper video is saved in the browser's `IndexedDB` instead (a large file would not fit in `localStorage`). Clear the site data to return to the default logo and cream wallpaper.

## Who can do what

- **Customer app:** requires an email sign-in. It loads the published catalog plus the public logo, wallpaper, photos and words, and it can place orders and show your own orders. It has no edit controls.
- **Owner app:** requires sign-in. Orders and editing controls live only in this app. Customer orders appear there too.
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
- `frontend/src/owner/` — owner login, overview, orders, catalog, storefront editor, and edit form
- `frontend/src/shared/` — brand mark, icons, demo data, storage, image resize helper, video storage, shared theme
- `frontend/src/test/` — tests for both apps
- `backend/` — planned (FastAPI + SQLAlchemy + Alembic with uv)
- `AGENTS.md` — how we work on this project
- `DESIGN.md` — colors, fonts, and screen notes

## Demo data

Saved in browser `localStorage`:

- `original-by-kalina:session` — owner sign-in
- `original-by-kalina:customer-account` — customer email sign-in
- `original-by-kalina:owner-catalog` — all pieces, including hidden drafts
- `original-by-kalina:public-catalog` — published pieces only (read by the customer app)
- `original-by-kalina:owner-storefront` — logo, wallpaper, hero photos and words saved by the owner
- `original-by-kalina:public-storefront` — the same customer-facing choices (read by the customer app)
- `original-by-kalina:orders` — orders placed by the customer or the owner

The wallpaper video itself is saved in `IndexedDB` under the database `original-by-kalina-media`.

Clear the site data in your browser to reset the demo.

Demo photos are from [Unsplash](https://unsplash.com).

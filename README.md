# Original By Kalina

A shop app for shirts, t-shirts, and shoes. This first version is a **frontend-only demo**: it has a login screen and one dashboard, with no backend yet.

## What works now

- Sign in with the demo account below.
- See the first dashboard: stock summary, three categories, a low-stock list, and a read-only collection snapshot.
- Stay signed in after a refresh — the session and demo catalog are saved in browser `localStorage`.
- Sign out to return to the login screen.

## Run the frontend

```powershell
cd frontend
npm install
npm run dev
```

Open <http://localhost:5173>.

## Demo account

- **Email:** `kalina@originalbykalina.demo`
- **Password:** `demo1234`

This is demo data only. There is no real account and nothing is sent to a server.

## Test and build

```powershell
cd frontend
npm test
npm run build
```

## Project layout

- `frontend/` — Preact + TypeScript + Vite app
- `backend/` — planned (FastAPI + SQLAlchemy + Alembic with uv)
- `AGENTS.md` — how we work on this project
- `DESIGN.md` — colors and fonts for the interface

## Demo data

The demo session is stored under `original-by-kalina:session` and the six-piece demo catalog under `original-by-kalina:catalog`. Clear the site data in your browser to reset the demo.

Demo photos are from [Unsplash](https://unsplash.com).

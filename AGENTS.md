# Original By Kalina

An app for a shop about a selling clothes. It keeps track of shirts, t-shirts, and shoes.

## Stack
- Frontend: Preact + TypeScript + Vite in frontend/
- Backend: FastAPI + SQLAlchemy + Alembic with uv in backend/
- Demo mode: browser localStorage, no backend
- Development: SQLite
- Production: Neon Postgres, hosted on Vercel

## How to work with me
- I am a student. Use short answers and simple words.
- Build one feature at a time. Tell me how to test it.
- design.pen is the source of truth for how things look.
  Read it with the pencil MCP tools.
- DESIGN.md is the source of truth for colors and fonts.
- Keep README.md up to date.

## Git
- One feature, one branch. English names: feat/sale-form, fix/login-error.
- Conventional Commits, always in English: feat(sales): add sale form
- Subject: starts with a command word, lowercase after the colon,
  no period at the end, under 72 characters.
- After each feature: run the tests, then commit and push for me. Show me the message you used.
- When I say a feature works, merge it into main.

## Safety
- Never commit .env, passwords, keys or tokens.
- Never print a secret in the chat.
- .env.example has names only, never real values.

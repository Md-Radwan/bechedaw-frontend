# Bechedaw.com — web package

This folder contains the Next.js (App Router) frontend and the BetterAuth server (email/password + optional Google, JWT plugin, JWKS at `/api/auth/jwks`).

See the [root README](../README.md) for the full project documentation: architecture, features, environment variables, development seed and credentials, payment flow, assistant, tests and verification status.

## Quick start

```bash
cp .env.example .env     # fill in MongoDB URI, BETTER_AUTH_SECRET, URLs, optional keys
npm install
npm run dev              # http://localhost:3000 (requires the Express API in ../app on port 4000)
npm run seed             # development-only demo data (never run against production data)
```

Scripts:

| Script | Purpose |
|---|---|
| `npm run dev` | Start the Next.js dev server on port 3000 |
| `npm run build` / `npm start` | Production build / serve |
| `npm run lint` | ESLint |
| `npm run seed` | Reset and seed demo marketplace data in the database configured in `.env` |

Environment variables are documented in the root README and in `.env.example`.

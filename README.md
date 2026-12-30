# Bechedaw.com — Community Buy & Sell Marketplace

Bechedaw.com is a full-stack, role-based community marketplace where people in Bangladesh can discover, buy and sell new and pre-owned products. Buyers browse moderated listings, save a wishlist, pay through Stripe Checkout, track orders and review sellers after delivery. Approved sellers manage listings and sales; admins moderate listings, seller applications, users, categories, orders, refunds, reviews and platform analytics.

> **Deployment status:** not deployed yet — no live URL exists. See [Deployment](#deployment) for the steps and environment variables still required. Nothing in this README claims a deployed or browser-tested paid checkout.

---

## Repository structure

```
.
├── app/                      Express.js + MongoDB REST API (ESM)
│   ├── src/
│   │   ├── app.js            Express app (CORS, JSON, rate limits, routers, errors)
│   │   ├── server.js         HTTP listener
│   │   ├── config/           env, MongoDB + indexes, Stripe client, Gemini client
│   │   ├── middleware/       JWT auth/RBAC, rate limits, centralized error handling
│   │   ├── modules/          assistant, auth, categories, contact, dashboard,
│   │   │                     listings, notifications, orders, payments, reviews,
│   │   │                     sellerApplications, users, wishlist
│   │   └── utils/            ApiError, response envelope, validators, helpers
│   ├── test/                 node:test integration suites + shared helpers
│   ├── .env.example
│   └── package.json
├── web/                      Next.js (App Router) frontend + BetterAuth server
│   ├── scripts/seed.mjs      Development-only database seed
│   ├── src/
│   │   ├── app/              Public pages, dashboards, BetterAuth and chat routes
│   │   ├── components/       UI, layout, dashboard, listings, assistant, chatbot
│   │   ├── context/          Auth context
│   │   └── lib/              API client, auth/auth-client, formatting, AI context
│   ├── .env.example
│   └── package.json
└── README.md
```

---

## Architecture

- **`web/` (Next.js)** owns authentication through **BetterAuth** with its MongoDB adapter and the `jwt()` plugin. It exposes BetterAuth at `/api/auth/*` and publishes its JWKS at `/api/auth/jwks`.
- **`app/` (Express)** is a separate REST API. It never creates sessions and never trusts a JWT payload: every protected request verifies the token signature, issuer and audience against the BetterAuth JWKS (`jose`), then loads the user from MongoDB and takes `role`, `sellerStatus` and ban state from the database document.
- Both apps share one MongoDB database (`MONGODB_DB_NAME`, default `bechedaw`).
- `BETTER_AUTH_URL` in **both** `.env` files must be the public URL of the Next.js app (for local development `http://localhost:3000`), because it is the JWT issuer/audience and the JWKS origin.
- The browser talks to Express using `NEXT_PUBLIC_SERVER_URL` with a Bearer JWT fetched from BetterAuth's `/api/auth/token` (cached in memory by `web/src/lib/api.js`; payment failures never clear it).

### Roles and access

| Role | How it is granted | Access |
|---|---|---|
| `user` (Buyer) | Sign up choosing **Buy** | Public pages, wishlist, checkout, own orders, reviews after delivery, buyer dashboard, apply to become a seller |
| `seller` | Sign up choosing **Sell**, or approved seller application | Everything a buyer can do (sellers can also buy) **plus** seller APIs/dashboard once `sellerStatus === "approved"` |
| `admin` | Set in the database / promoted by an existing admin | Admin dashboard and all admin APIs |

- Signing up as a seller creates `role: "seller"`, `sellerStatus: "pending"`. Pending or rejected sellers are blocked by `requireApprovedSeller` on all `/api/seller/*` routes but can still shop.
- Buyer applications (`POST /api/seller-applications`) record `businessName`, `businessDescription` and `nidOrDocument`. An admin approves or rejects them. Approval upgrades the account to `role: "seller"`, `sellerStatus: "approved"`; rejection keeps the account as a buyer with `sellerStatus: "rejected"` and notifies the applicant.
- Password policy: at least 6 characters with at least one uppercase and one lowercase letter. Duplicate emails are rejected by BetterAuth.
- Banned accounts (`isBanned: true`) receive `403` on protected APIs.

---

## Features

### Public site (`web/`)

- Home: hero, dynamic featured approved listings, popular categories, How It Works, Why Choose Bechedaw, real reviews only, selling call-to-action.
- Browse listings with server-side search, category/condition/location/price filters, sorting (`newest`, `price_asc`, `price_desc`, `popular`) and pagination.
- Listing detail: images, description, condition, price, category, location, seller card, rating summary, reviews, related approved listings, wishlist button and Buy Now.
- Categories, About, Contact, Terms, Login, Register, Become a Seller, custom 404 and Unauthorized pages.
- Responsive Navbar with search, profile menu and notification bell; Footer with newsletter signup, X (Twitter) logo, Terms link and social links.
- Payment success/cancel pages that verify the Checkout Session with the backend.
- Dashboards:
  - **Buyer** `/dashboard/user` — overview, orders, order detail (pay/retry/cancel/confirm delivery/review), reviews, wishlist, profile, seller application.
  - **Seller** `/dashboard/seller` — overview, listings CRUD, listing status (including pending/rejected reasons), sales (ship orders), purchases, profile.
  - **Admin** `/dashboard/admin` — overview and analytics, users, sellers, seller applications, listings (approve/reject/feature/remove), categories, orders, order detail with refunds, transactions, reviews.

### Auth & accounts

- Email/password sign-up and sign-in via BetterAuth; optional Google OAuth when `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` are set.
- Sign-up role selection (Buy / Sell) is enforced by a BetterAuth database hook so the client cannot grant itself admin or an approved seller state.
- Session persistence across refreshes; protected layout redirects unauthenticated users to `/login` and wrong roles to `/unauthorized`.

### Marketplace rules (enforced on the server)

- Only `approved` and non-deleted listings are visible to the public or searchable; sold, pending, rejected and removed listings return `404` to guests/other users. Owners and admins can preview non-public listings.
- Seller listing creation always starts as `pending`; views cannot be inflated by editing.
- Editing a listing resets it to `pending` (clearing approval); editing or deleting is blocked while there is an open unpaid checkout on the listing and on sold listings.
- Seller delete is a soft delete (`isDeleted: true`, `status: "removed"`).
- Admin moderation: approve, reject with a reason, feature/unfeature (approved listings only), remove with a reason (soft delete + cancels open unpaid checkouts). Sellers receive in-app notifications for moderation decisions.
- Categories: public list shows active categories with approved-listing counts; admin list includes inactive categories and total counts. Deleting a referenced category requires a `reassignTo` category; listings are moved first.
- Wishlist is stored on the user document and is idempotent.
- Notifications are created for order placed/paid/shipped/delivered/refunded, listing moderation, seller application decisions and new reviews.

### Orders and reviews

- `POST /api/orders/checkout` creates a `pending`/`unpaid` order with a snapshot of listing title, price, condition, location, category, buyer and seller details. Amounts always come from the listing in MongoDB, never from the request body.
- One open unpaid order per buyer/listing; retrying payment reuses the pending order, expires the previous Stripe session and creates a new Checkout Session for it.
- Buyer cancellation is allowed only for the buyer's own `pending`/`unpaid` order; it cancels the order, fails the pending payment with `cancelled_by_buyer` and asks Stripe to expire the session.
- Seller marks a paid `confirmed` order as `shipped`; the buyer marks a `shipped` order as `delivered`.
- Reviews require the buyer's own `delivered` and `paid` order, an integer rating `1–5` and a comment of at least 5 characters. One review per order (unique index). Reviewing notifies the seller.

### Payments — Stripe Checkout without webhooks

Payment logic lives in `app/src/modules/payments/payment.service.js`.

1. `POST /api/orders/checkout` validates the listing (approved, not deleted, not the buyer's own), stores the pending order from DB prices, creates a card-only Stripe Checkout Session (`client_reference_id = orderId`, metadata `orderId`, success/cancel URLs pointing at `WEB_URL/payment/success` and `/payment/cancel`, amount ×100 in the configured currency, default `bdt`) and saves the session id.
2. The browser returns to `/payment/success?orderId=...` (or `/payment/cancel?orderId=...`) and asks the backend to verify: `POST /api/payments/verify { sessionId }`.
3. Verification checks ownership before contacting Stripe, retrieves the session from Stripe, and only marks the order paid when the session is `paid`, `payment_status === "paid"`, the amount and currency match the DB, the metadata/`client_reference_id` match, and the order/payment are still awaiting payment. Paid verification is idempotent: the payment record is claimed atomically and the order is updated once; re-verification returns the already-processed result.
4. `open`/`unpaid` sessions leave the order pending. Expired sessions mark the payment `failed` (`session_expired`) without touching the order. Amount/currency/metadata mismatches mark the payment `failed` and never confirm the order. If Stripe cannot be reached, the payment stays pending and the API returns a retryable error.
5. Oversell protection: the listing is claimed atomically before the order is marked paid, and a unique partial index allows only one paid order per listing. If a second paid session is verified for an already-sold listing, the listing is not double-sold — the payment is automatically refunded through Stripe (idempotency key `bechedaw-oversell-refund-<orderId>`), the order/payment become `refunded`, and the buyer is notified. If an automatic refund cannot be issued the payment is flagged `oversell_refund_pending` for admin follow-up.
6. Admin refunds: `POST /api/admin/orders/:id/refund` only works on paid orders with a completed payment. It calls Stripe refunds with a stable idempotency key (`bechedaw-refund-<orderId>`), falls back to a database-only refund when a paid payment has no Stripe PaymentIntent (e.g. legacy/seeded data), and is idempotent so repeat refunds are blocked.
7. `GET /api/payments/status/:orderId` lets the owning buyer poll live status; the status endpoint can synchronise with Stripe on demand.
8. Cancel/abandon: cancelling never clears the JWT or deletes the order; the order stays available for retry via `POST /api/orders/:id/retry-payment`.

> There is **no webhook endpoint**. A payment is only confirmed when verification is triggered (buyer redirect or status poll), so an abandoned payment tab is reconciled when the buyer returns or checks the order.

### Bechedaw Assistant

There are two assistant implementations in the repository:

1. **Bechedaw Assistant (Express backend, spec-compliant)** — `POST /api/assistant/chat` (`app/src/modules/assistant/assistant.service.js`), surfaced by `web/src/components/assistant/AssistantWidget.jsx`.
   - Parses budget, condition, category, location and keywords from the message, queries **real approved, non-deleted listings** in MongoDB (relaxing filters if nothing matches) and builds listing cards from DB data only.
   - When `GEMINI_API_KEY` is configured in `app/.env`, sends those verified listing cards plus a JSON schema to Gemini (`GEMINI_MODEL`, default `gemini-3.5-flash-lite`) and returns `{ reply, listings, source: "gemini", filters, suggestions }`, filtering any returned listing ids against the verified cards.
   - If Gemini is not configured, errors, times out (15 s) or returns invalid output, a deterministic rule-based reply built from the same real listings is returned with `source: "fallback"`. It never invents products.
   - Validation: message 2–600 characters, optional history of at most 8 `user`/`assistant` messages; rate-limited.
2. **Floating site chatbot (Next.js route)** — `POST /api/chat` (`web/src/app/api/chat/route.js`), rendered by `web/src/components/chatbot.jsx`.
   - Answers general questions about the website from a static context (`web/src/lib/ai/website-context.js`) using the Gemini Interactions API with `GEMINI_API_KEY` in `web/.env` (server-side only). When `CHATBOT_REQUIRE_AUTH=true`, it requires a BetterAuth session.
   - It does **not** search listings or call the backend assistant. `web/src/app/layout.js` currently renders `<Chatbot />` and has `<AssistantWidget />` commented out; swap those two lines to show the backend-powered assistant instead.

### Analytics

Admin dashboard aggregations (MongoDB `$facet`/`$group` pipelines) provide totals, revenue, refunds, monthly revenue, order/listing status counts, pending-work counts, monthly charts, top sellers and top categories. Seller and buyer dashboards use scoped aggregates for their own listings, sales and orders.

---

## Tech stack

| Area | Used in this repo |
|---|---|
| Frontend | Next.js 16 (App Router), React 19, JavaScript/JSX |
| Styling / UI | Tailwind CSS v4 (`@tailwindcss/turbopack`), lucide-react, react-icons, react-hot-toast |
| Auth | BetterAuth (`better-auth`, `@better-auth/mongo-adapter`, JWT plugin) in `web/` |
| Backend | Node.js ≥ 20, Express 5, `jose` (JWKS verification), `express-rate-limit`, `cors`, `dotenv`, `zod` |
| Database | MongoDB (official `mongodb` driver, no ODM) |
| Payments | `stripe` (Checkout Sessions, Refunds; no webhooks) |
| AI | `@google/genai` (Gemini) in `app/` and in `web/` for the floating chatbot |
| Tests | Node built-in `node:test` + `node:assert/strict` |

Exact dependency versions are in `app/package.json`, `web/package.json` and the committed lockfiles.

---

## Getting started

### Prerequisites

- Node.js 20 or newer (developed and verified on Node `v22.20.0`) and npm.
- A MongoDB database (Atlas or a local replica set) shared by both apps.
- Optional: a Stripe **test-mode** secret key (`sk_test_...`) for real Checkout Sessions; without it, checkout returns a clear "payments are not configured" error while browsing, seeding and the rest of the marketplace still work.
- Optional: a Google Gemini API key; without it the backend assistant uses its deterministic fallback and the floating chatbot returns a friendly error.

### 1. Install dependencies

```bash
cd app && npm install
cd ../web && npm install
```

### 2. Configure environment variables

```bash
cp app/.env.example app/.env
cp web/.env.example web/.env
```

Fill in real values in both `.env` files. **Never commit `.env` files** — only the `.example` files are tracked.

**`app/.env`**

| Variable | Required | Description |
|---|---|---|
| `PORT` | no | Express port (default `4000`) |
| `NODE_ENV` | no | `development` / `production` |
| `MONGODB_URI` | yes | MongoDB connection string |
| `MONGODB_DB_NAME` | yes | Shared database name (default `bechedaw`) |
| `WEB_URL` | yes | Public frontend URL (`http://localhost:3000` locally); used for CORS and Stripe redirect URLs |
| `CLIENT_URL` | fallback | Legacy alias for `WEB_URL` |
| `BETTER_AUTH_URL` | yes | Public URL of the Next.js app — must match BetterAuth's issuer/audience (`http://localhost:3000` locally) |
| `CORS_ORIGINS` | no | Comma-separated extra allowed origins |
| `STRIPE_SECRET_KEY` | optional | Stripe test-mode secret key. Placeholder `sk_test_xxx` in `.env.example` must be replaced or emptied |
| `STRIPE_CURRENCY` | no | 3-letter currency, default `bdt` |
| `GEMINI_API_KEY` | optional | Enables Gemini replies in the backend assistant |
| `GEMINI_MODEL` | no | Default `gemini-3.5-flash-lite` |

**`web/.env`**

| Variable | Required | Description |
|---|---|---|
| `MONGODB_URI` | yes | MongoDB connection string (same database as `app`) |
| `MONGODB_DB_NAME` | yes | Same database name as `app` (default `bechedaw`) |
| `BETTER_AUTH_URL` | yes | Public URL of this Next.js app (`http://localhost:3000` locally); also used as BetterAuth trusted origin, JWT issuer and audience |
| `NEXT_PUBLIC_APP_URL` | yes | Public frontend URL |
| `BETTER_AUTH_SECRET` | yes | Long random secret (`openssl rand -base64 32`) |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | optional | Enables Google sign-in |
| `NEXT_PUBLIC_SERVER_URL` | yes | Express API URL (`http://localhost:4000` locally) |
| `GEMINI_API_KEY` | optional | Used only by the floating site chatbot's server route `/api/chat` |
| `GEMINI_MODEL` | no | Default `gemini-3.5-flash-lite` |
| `CHATBOT_REQUIRE_AUTH` | no | `true` requires a signed-in session for `/api/chat` |

> `BETTER_AUTH_URL` must be identical wherever it is used as issuer/audience. Changing it invalidates previously issued JWTs.

### 3. Run both apps

```bash
# terminal 1 — API on http://localhost:4000
cd app && npm run dev        # or: npm start

# terminal 2 — web on http://localhost:3000
cd web && npm run dev        # or: npm run build && npm start
```

Checks:

- `GET http://localhost:4000/api/health` → `{ success: true, data: { status: "ok", database: "connected", stripeConfigured, assistantConfigured, timestamp } }`
- `GET http://localhost:3000/api/auth/jwks` → JWKS JSON

---

## Development seed

The seed script is **development-only**. It refuses to run when `NODE_ENV=production` or `VERCEL_ENV=production`, deletes all marketplace collections in the configured database, removes and recreates the `@bechedaw.test` BetterAuth accounts (passwords hashed by BetterAuth's `signUpEmail`), and then inserts demo data. Never point it at a database whose data you want to keep.

```bash
cd web
npm run seed      # node --env-file=.env scripts/seed.mjs
```

The script is idempotent for the demo accounts and can be run repeatedly.

Seeded totals: **11 users, 11 categories** (10 active + 1 hidden), **26 listings** (15 approved / 5 featured, 8 sold, 2 pending, 1 rejected), **11 orders**, **10 payment records**, **4 reviews**, **5 seller applications**, **20 notifications**, plus contact-message and newsletter fixtures.

### Demo credentials (local seed only)

All seeded accounts use the `@bechedaw.test` domain and exist only in the database you seed.

| Account | Email | Password | Notes |
|---|---|---|---|
| Admin | `admin@bechedaw.test` | `AdminPass123` | Nusrat Jahan — full admin dashboard |
| Buyer | `buyer@bechedaw.test` | `BuyerPass123` | Rafid Hasan — orders, wishlist, reviews |
| Approved seller | `seller@bechedaw.test` | `SellerPass123` | Tanvir Ahmed — Tanvir Tech Bazar |
| Approved seller | `farzana@bechedaw.test` | `SellerPass123` | Farzana Rahman — Farzana's Closet |
| Approved seller | `sabbir@bechedaw.test` | `SellerPass123` | Sabbir Hossain — Sabbir Sports & Music |
| Extra buyers | `ayesha@bechedaw.test`, `karim@bechedaw.test` | `BuyerPass123` | Order/review history |
| Buyer with pending application | `nabila@bechedaw.test` | `BuyerPass123` | Pending seller application to review in admin |
| Rejected applicant | `imran@bechedaw.test` | `BuyerPass123` | `sellerStatus: rejected` |
| Pending seller account | `mim.seller@bechedaw.test` | `SellerPass123` | `role: seller`, `sellerStatus: pending` — blocked from seller APIs until approved |
| Banned buyer | `spam.account@bechedaw.test` | `BuyerPass123` | `isBanned: true` — blocked on protected APIs |

These credentials are for local development and demos only. Create separate demo accounts for any deployed environment.

---

## API overview

All responses use `{ "success": true, "data": ..., "meta"?: ... }` on success and `{ "success": false, "message": "...", "details"?: ... }` on error.

| Area | Base path | Notes |
|---|---|---|
| Health | `GET /api/health` | DB ping, Stripe/assistant configuration flags |
| Public listings | `/api/listings`, `/api/listings/featured`, `/api/listings/:id` | Approved & non-deleted only; search/filter/sort/pagination query params |
| Public categories / stats | `/api/categories`, `/api/stats/summary` | Active categories, platform summary |
| Assistant | `POST /api/assistant/chat` | Gemini + deterministic fallback, rate-limited |
| Contact & newsletter | `POST /api/contact`, `POST /api/newsletter` | Rate-limited |
| Auth | `/api/auth/*` (Next.js) | BetterAuth handlers incl. `/api/auth/jwks`, `/api/auth/token` |
| Profile | `PATCH /api/users/me` | Auth required |
| Seller applications | `/api/seller-applications` | Auth required; submit/view own application |
| Buyer orders | `/api/orders` | Checkout, list, detail, retry payment, cancel, mark delivered |
| Payments | `/api/payments/verify`, `GET /api/payments/status/:orderId` | Verify Stripe session / poll status (owner only) |
| Seller listings | `/api/seller/listings` | Approved sellers only; CRUD with moderation rules |
| Seller sales | `/api/seller/sales`, `PATCH /api/seller/sales/:id/ship` | Paid/refunded orders for the seller |
| Wishlist | `/api/wishlist`, `/api/wishlist/ids`, `POST/DELETE /api/wishlist/:listingId` | Auth required |
| Reviews | `/api/reviews` | Create for delivered order, list own/recent |
| Notifications | `/api/notifications` | List, `PATCH /read-all`, `PATCH /:id/read` |
| Dashboards | `/api/dashboard/buyer`, `/api/dashboard/seller`, `/api/dashboard/admin/overview` | Role-scoped aggregates |
| Admin — users & sellers | `/api/admin/users`, `/api/admin/sellers` | List/detail, ban, promote, seller approval/rejection |
| Admin — listings | `/api/admin/listings` | List, approve/reject (`PATCH /:id/status`), feature (`PATCH /:id/feature`), remove (`DELETE /:id`) |
| Admin — categories | `/api/admin/categories` | Create/update/delete (with reassignment guard) |
| Admin — orders & refunds | `/api/admin/orders`, `POST /api/admin/orders/:id/refund` | Detail + Stripe refund |
| Admin — transactions | `/api/admin/transactions` | Payment ledger |
| Admin — reviews | `/api/admin/reviews` | Summary, filters, delete |
| Admin — seller applications | `/api/admin/seller-applications` | Approve/reject |

---

## Data collections

Marketplace collections: `categories`, `listings`, `orders`, `payments`, `reviews`, `sellerApplications`, `notifications`, `contactMessages`, `newsletterSubscribers`. BetterAuth manages `user`, `session`, `account`, `verification` and its JWKS collection; wishlist entries and address/phone live on the `user` document.

Index setup runs on startup (`app/src/config/db.js`), including:

- unique category name;
- at most one open unpaid order per buyer + listing (`uniq_open_order_per_buyer_listing`, partial on `status: "pending", paymentStatus: "unpaid"`);
- at most one paid order per listing (`uniq_paid_order_per_listing`, partial on `paymentStatus: "paid"`) — the database-level guard against overselling;
- unique Checkout Session id per order/payment, one payment per order (`payments.orderId` unique) and unique transaction ids;
- one review per order (`reviews.orderId` unique);
- at most one `pending` seller application per user (`uniq_pending_application_per_user`);
- unique newsletter email, plus supporting indexes for listing status/search, order participants, reviews, notifications and role lookups.

---

## Security

- JWT verification uses the remote JWKS (`createRemoteJWKSet`) with issuer/audience pinned to `BETTER_AUTH_URL`; roles/status come from the live user document, so a forged `role` claim in the token is ignored.
- Pending/rejected sellers are blocked server-side from seller routes; ownership checks cover listings, sales, orders, payments and wishlist.
- Zod validation on request bodies/queries, centralized error handling, consistent HTTP status codes, JSON body size limit `1mb`, CORS allow-list from `CORS_ORIGINS`/`WEB_URL`.
- Rate limits on checkout, payment verification, assistant and contact endpoints.
- Money values and currency are always taken from database records; no client-supplied amount is trusted.
- Stripe and Gemini secrets are read only by server code (`app/` or Next.js route handlers) and are never exposed via `NEXT_PUBLIC_*`.
- `.env` files, build output, `node_modules` and logs are git-ignored; only `.env.example` placeholders are committed.

---

## Testing and verification

### Automated tests (`app/`)

```bash
cd app
npm test        # node --test test/*.test.js
```

Result on 2026-12-28 (Node v22.20.0, live MongoDB): **35 tests, 35 passed, 0 failed** across 6 files. Each test file creates its own throwaway `bechedaw_test_*` database and drops it afterwards; no test touches the `bechedaw` database.

| File | Tests | Coverage |
|---|---|---|
| `test/payments.test.js` | 13 | Server-side pricing & order reuse, ownership, paid verification + idempotency, open/expired sessions, amount/currency/metadata mismatch, Stripe unreachable, automatic oversell refund, admin refund idempotency & DB fallback, unpaid refund rejection, payment status |
| `test/orders.test.js` | 5 | Checkout eligibility & snapshot, retry reuse, cancel own unpaid order + Stripe expiry, shipping/delivery lifecycle + notifications, buyer/seller/admin list scoping & permissions |
| `test/marketplace.test.js` | 5 | Public search/filter/sort/pagination (approved only), listing detail views/visibility/ratings, seller CRUD + moderation resets + ownership, soft delete/open-order/sold guards, admin remove/cancel, categories & reassignment |
| `test/reviews.test.js` | 2 | Delivered+paid eligibility, rating/comment validation, one per order, notifications, lists/summary/filtering/moderation |
| `test/assistant.test.js` | 3 | Fallback intent parsing (category/condition/budget/location), only approved listings returned, no-match reply, input validation |
| `test/rbac.test.js` | 7 | Real HTTP + local JWKS: invalid/expired/wrong-issuer tokens, DB-backed roles vs forged claim, pending seller blocked, seller buying, banned user, ownership, wishlist endpoints |

Stripe is exercised through an injected mock client (`setStripeClientForTesting`) and Gemini through the deterministic fallback (`GEMINI_API_KEY=""`), because automated tests must not spend API credits or require network access.

### Other checks performed

| Check | Result |
|---|---|
| `cd web && npx eslint` | passes with no warnings/errors |
| `cd web && npm run build` | production build succeeds (all public, dashboard, auth and `/api/chat` routes compiled) |
| `cd web && npm run seed` (run twice back-to-back) | exits 0 both times with identical counts (see [Development seed](#development-seed)) |
| Start API + web (`npm run dev`), `GET /api/health` | `200`, database connected, `stripeConfigured: true`, `assistantConfigured: true` |
| `GET /api/auth/jwks`, BetterAuth sign-in, `/api/auth/token` | `200`; buyer JWT issued |
| Public pages `/`, `/listings`, `/categories`, `/about`, `/contact`, `/login`, `/register`, `/become-seller`, `/terms` | `200`; unknown route `404` |
| Backend assistant with real Gemini key (`POST /api/assistant/chat`) | `200`, `source: "gemini"`, returned the real seeded listing “Sony WH-1000XM4 noise cancelling headphones” (৳21,500) for a matching query; earlier query with no match answered honestly with no listings |
| Floating chatbot `POST /api/chat` | unauthenticated `401` when `CHATBOT_REQUIRE_AUTH=true`; with a BetterAuth session cookie `200` and a Gemini response (model `gemini-3.5-flash-lite`) |
| Stripe test-mode checkout (real Stripe API, `sk_test_...`) | `POST /api/orders/checkout` created an open `cs_test_...` Checkout Session for ৳21,500 → `amount_total: 2150000`, `currency: "bdt"`, `client_reference_id` = order id, `payment_method_types: ["card"]`; verifying before payment returned `pending`/`unpaid`; `POST /api/orders/:id/cancel` expired the session in Stripe and marked the payment `failed`; verifying again returned `expired` |

### Not verified live (be aware)

- **Completed paid checkout against real Stripe** — the session was confirmed `open`/`unpaid` and then cancelled; paying requires completing the hosted Stripe Checkout page in a browser, which was not automated here. The paid branch, idempotent re-verification, oversell refund and admin refunds are covered only by the mocked-Stripe tests above.
- **Live Gemini behaviour is quota-dependent** — `gemini-2.5-flash` (the earlier default) is no longer available to new API users and `gemini-3.8-flash` returned a quota error with the key used during checks; the defaults are now `gemini-3.5-flash-lite`, which worked live. Replace the model in `.env` if your Google project has different quota/access.
- **Production deployment** — not performed; no hosting credentials were available.

---

## Deployment

The project is not deployed. When hosting credentials are available:

1. Create a production MongoDB database and note its URI. Do **not** run the seed script against it; create demo accounts through the UI or a separate one-off admin script.
2. Deploy `app/` to any Node.js ≥ 20 host (e.g. Render/Railway/Fly.io):
   - build/install: `npm install`; start: `npm start`; health check path `/api/health`.
   - set `NODE_ENV=production`, `MONGODB_URI`, `MONGODB_DB_NAME`, `PORT` (if required by host), `WEB_URL=https://<your-web-domain>`, `BETTER_AUTH_URL=https://<your-web-domain>`, `STRIPE_SECRET_KEY`, `STRIPE_CURRENCY=bdt`, optional `GEMINI_API_KEY`/`GEMINI_MODEL`, optional `CORS_ORIGINS`.
3. Deploy `web/` to a Next.js host (e.g. Vercel):
   - set `MONGODB_URI`, `MONGODB_DB_NAME`, `BETTER_AUTH_URL=https://<your-web-domain>`, `NEXT_PUBLIC_APP_URL=https://<your-web-domain>`, `BETTER_AUTH_SECRET`, `NEXT_PUBLIC_SERVER_URL=https://<your-api-domain>`, optional `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET`, optional `GEMINI_API_KEY`/`GEMINI_MODEL`/`CHATBOT_REQUIRE_AUTH`.
4. In the Stripe Dashboard (test mode), no webhook endpoint is required. The Checkout success URL is `${WEB_URL}/payment/success` and cancel URL `${WEB_URL}/payment/cancel`; both must be HTTPS in production.
5. Verify `/api/health` on the API host, `/api/auth/jwks` on the web host and a sign-in + browse flow before sharing URLs.

Checklist before calling a deployment done (all currently unchecked because nothing is deployed):

- [ ] Web and API are reachable over HTTPS and `BETTER_AUTH_URL` matches on both.
- [ ] Sign-in works for admin, buyer and approved seller accounts created in production.
- [ ] A Stripe test-mode payment is completed in a browser and verified by `/api/payments/verify`.
- [ ] Gemini assistant and floating chatbot are tested with the production keys (or intentionally left unconfigured).
- [ ] This README is updated with the live URLs (none are known yet).

---

## Known limitations

- No Stripe webhooks: verification is pull-based (redirect / status poll). Payments completed in a tab the buyer closes are not reconciled until they return.
- Single-item orders (no shopping cart); currency defaults to BDT and Stripe Checkout is card-only.
- Listing images are http(s) URLs; there is no file upload/storage.
- Google OAuth is optional and only enabled when credentials are provided.
- Two assistant frontends exist (see [Bechedaw Assistant](#bechedaw-assistant)); the layout currently shows the general website chatbot, not the listing-aware backend assistant.
- Rate limiting uses in-memory Express stores, which are per-instance and reset on restart.
- Refund of a paid order with no PaymentIntent (legacy/seeded records) is recorded in the database only; no external money movement is possible without a Stripe payment reference.

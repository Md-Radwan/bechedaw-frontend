# Bechedaw.com — Community Buy & Sell Marketplace

A full-stack, role-based marketplace where people can discover, buy, and sell new and pre-owned products in one organized community platform.
<!-- 
> **Live Website:** [Add your deployed website URL]
>
> **Repository:** [Add your GitHub repository URL]

--- -->

## Project Purpose

Bechedaw.com provides a centralized and more organized alternative to informal buy-and-sell groups on social media. Buyers can search for products, compare listings, save favorites, place orders, make online payments, and review sellers. Sellers can apply for approval, publish product listings, and manage their sales. Administrators oversee users, seller applications, listings, orders, categories, reviews, transactions, and platform analytics.

The platform is designed to make second-hand shopping easier to navigate and to support trust through seller verification, listing moderation, payment verification, and buyer reviews.

## Key Features

### Marketplace and Product Discovery

- Browse approved product listings and explore product categories.
- Search listings by title and description.
- Filter by category, price range, product condition, and location.
- Sort by price, newest listings, and popularity.
- Navigate listing results with backend pagination.
- View product images, descriptions, prices, conditions, categories, seller locations, and seller information.
- Save products to a personal wishlist.

### Authentication and Role-Based Access

- Register and log in using Better Auth.
- Choose a Buyer or Seller account during registration.
- Maintain authenticated sessions after refreshing the page.
- Protect private pages and backend APIs with authentication and role checks.
- Prevent pending sellers from accessing seller-only features.
- Support three roles: Admin, Buyer (User), and Seller.

### Seller Verification and Listing Moderation

- New seller applications require administrator review.
- Existing buyers can apply to become sellers.
- Only approved sellers can create product listings.
- New listings remain pending until approved by an administrator.
- Sellers can manage their listings and monitor listing status.

### Buying, Orders, and Payments

- Place orders for available listings.
- Submit shipping information during checkout.
- Complete payment through the configured payment gateway.
- Verify payment results on the backend before updating order status.
- Store transaction records and prevent duplicate successful payments.
- Track order progress, including confirmed, shipped, delivered, cancelled, and refunded states.
- Mark eligible orders as delivered and review the seller after delivery.

### Dashboards

**Buyer Dashboard**

- View order totals, spending, wishlist count, and recent activity.
- View orders and order details.
- Manage wishlist items and submitted reviews.
- Apply to become a seller.
- Update profile information.

**Seller Dashboard**

- View listing, order, sales, and shipment summaries.
- Create, edit, and manage product listings.
- Monitor listing approval status.
- Manage sales and update eligible order statuses.
- View purchases made as a buyer.
- Update personal and business profile information.

**Admin Dashboard**

- View platform-wide statistics and analytics.
- Manage users, sellers, seller applications, and account status.
- Approve or reject product listings.
- Create, update, and manage product categories.
- Monitor orders, payments, transactions, and reviews.
- Feature or remove listings when appropriate.

### Bechedaw Assistant — AI Shopping Assistant

- Chat with the assistant using natural language.
- Ask for product recommendations based on budget, category, condition, and location.
- Get help understanding product conditions and marketplace workflows.
- Ask common questions about buying, selling, payments, orders, and reviews.
- Generate product recommendations from real marketplace listings supplied by the backend.
- Keep AI provider credentials on the backend; do not expose API keys in frontend code.

### User Experience and Reliability

- Responsive layouts for desktop, tablet, and mobile devices.
- Loading indicators and skeleton states while data is fetched.
- Form validation and user-friendly success/error notifications.
- Custom Not Found (404) and Unauthorized pages.
- Protected routes and role-specific dashboard navigation.

---

## User Roles

| Role | Permissions |
|---|---|
| **Admin** | Manage users, sellers, applications, listings, categories, orders, transactions, reviews, and platform analytics. |
| **Buyer (User)** | Browse and search listings, manage a wishlist, place orders, make payments, track purchases, and review sellers after delivery. |
| **Seller** | Use buyer features and, after admin approval, create and manage listings and handle orders received from buyers. |

A seller account must have an **approved** seller status before seller-only features become available.

---

## Test Credentials

Use the following demo accounts to review the three application roles. **These are placeholders, not working credentials.** Replace them with demo accounts created in your deployed database before submitting the project. Do not publish personal or production account credentials.

| Role | Email | Password |
|---|---|---|
| Admin | `admin@gmail.com` | `Admin1122` |
| Buyer | `customer@gmail.com` | `Customer11` |
| Approved Seller | `seller@gmail.com` | `Seller11` |

Before sharing the README:

1. Create a separate demo account for each role in the production environment.
2. Confirm that the seller demo account has `sellerStatus: approved`.
3. Test the accounts from a signed-out browser session.
4. Replace the placeholder emails and passwords above with the actual demo credentials.

---

## Technology Stack

| Area | Technology |
|---|---|
| Frontend | Next.js App Router, React, TypeScript or JavaScript |
| Styling | Tailwind CSS |
| UI | The UI library/components selected for the project (for example, HeroUI, DaisyUI, or shadcn/ui) |
| Animation | Framer Motion / Motion |
| Authentication | Better Auth, MongoDB adapter, JWT plugin |
| Backend | Node.js, Express.js |
| Database | MongoDB |
| Payment | The configured provider: Stripe or SSLCommerz |
| AI | Google Gemini API (or the AI provider configured in the backend) |

## NPM Packages

The lists below are a **package checklist based on the project requirements**, not a verified extraction from your installed dependencies. Keep only packages that are actually present in your frontend and backend `package.json` files, and add any other packages your implementation uses.

### Frontend packages

| Package | Purpose |
|---|---|
| `next` | Next.js application framework and App Router. |
| `react` | Frontend component library. |
| `react-dom` | React DOM rendering. |
| `better-auth` | Authentication client and session integration. |
| `tailwindcss` | Utility-first styling. |
| `framer-motion` | UI animations, if used. |
| `lucide-react` | Icon components, if used. |
| `sonner` or `react-hot-toast` | Toast notifications, if used. |
| `zod` | Frontend/schema validation, if used. |

### Backend packages

| Package | Purpose |
|---|---|
| `express` | HTTP server and API routing. |
| `mongodb` | MongoDB driver and database access. |
| `better-auth` | Authentication integration and JWT plugin. |
| `cors` | Cross-origin request configuration. |
| `dotenv` | Load environment variables in local development. |
| `@google/genai` | Google Gemini SDK, if this is the SDK used by the project. |
| `stripe` | Stripe integration, if Stripe is the selected payment provider. |
| `zod` | Backend request and data validation, if used. |

> **Important:** Stripe and SSLCommerz are alternatives in this project brief. Do not list both as installed dependencies unless both are genuinely integrated. Likewise, `shadcn/ui` is a component-generation approach rather than a single npm package; list the actual component dependencies installed by your project.

To verify the exact packages installed in each application, run these commands from the relevant project directory:

```bash
npm ls --depth=0
```

You can also copy the `dependencies` and `devDependencies` from each `package.json` into this section for an exact record.

---

## Getting Started

### Prerequisites

- Node.js (use a version supported by the installed Next.js and backend dependencies).
- npm.
- A MongoDB database.
- Credentials for the selected payment provider, if payment is enabled.
- A Gemini API key or credentials for the configured AI provider, if AI chat is enabled.

### 1. Clone the repository

```bash
git clone [YOUR_GITHUB_REPOSITORY_URL]
cd [YOUR_PROJECT_FOLDER]
```

### 2. Install dependencies

If the frontend and backend are separate applications, install their dependencies independently:

```bash
# Frontend
cd client
npm install

# Backend (from the repository root)
cd ../server
npm install
```

Adjust the folder names if your repository uses a different structure.

### 3. Configure environment variables

Create the required `.env.local` or `.env` files for your application. Use the variable names expected by your source code. A typical configuration may look like this:

**Frontend — `.env.local`**

```env
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_API_URL=http://localhost:5000
```

**Backend — `.env`**

```env
PORT=4000
CLIENT_URL=http://localhost:3000
MONGODB_URI=your_mongodb_connection_string
BETTER_AUTH_SECRET=your_long_random_secret
BETTER_AUTH_URL=http://localhost:5000
GEMINI_API_KEY=your_gemini_api_key

# Configure only the payment provider used by your application.
STRIPE_SECRET_KEY=your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=your_stripe_webhook_secret

```

The names above are examples. Match them to the variables actually read by your application. Keep database credentials, authentication secrets, payment secrets, and AI API keys on the server. Never expose private secrets through `NEXT_PUBLIC_` variables or commit `.env` files to Git.

### 4. Run the applications

Run each application in its own terminal:

```bash
# Frontend
cd frontend
npm install
npm run dev
```

```bash
# Backend
cd backend
npm install
npm run dev
```

Use the scripts defined in each `package.json`. The local URLs shown above are examples; update them if your application uses different ports.

---

## Main Pages

### Public Pages

- `/` — Home page
- `/listings` — Browse listings
- `/listings/[id]` — Listing details
- `/categories/[categoryId]` — Category listings
- `/about` — About the platform
- `/contact` — Contact page
- `/login` — Login
- `/register` — Registration

### Dashboard Pages

- `/dashboard/user` — Buyer dashboard
- `/dashboard/seller` — Seller dashboard (approved sellers only)
- `/dashboard/admin` — Admin dashboard

The dashboard also contains role-specific pages for orders, purchases, sales, listings, profile settings, applications, categories, transactions, and reviews.

---

## Data Collections

The application uses MongoDB collections to organize marketplace data. The project design includes:

- `users` — User accounts, roles, seller status, and wishlist data.
- `categories` — Product categories and category settings.
- `listings` — Seller product listings and moderation status.
- `orders` — Buyer purchases, seller references, and order status.
- `payments` — Payment transactions and gateway responses.
- `reviews` — Buyer reviews associated with completed orders.
- `sellerApplications` — Seller application and approval records.

The collection list above reflects the entities described in the current project specification. Update it if your final database design adds or removes collections.

---

## Security Notes

- Keep private credentials in environment variables and out of source control.
- Validate incoming data on both the frontend and backend.
- Verify authentication tokens on the backend for protected APIs.
- Enforce role permissions and resource ownership on the server, not only in the UI.
- Do not allow pending sellers to create listings or access seller-only APIs.
- Calculate payable amounts from trusted database records; never trust a price submitted by the browser.
- Verify payment results server-side and make payment processing idempotent.
- Send only public listing information to the AI assistant. Never expose passwords, tokens, private user information, or internal database details.

---

## Project Status

Update this section before submission to reflect what is implemented and tested in the deployed version.

- [ ] Production deployment is accessible.
- [ ] Admin, Buyer, and approved Seller demo accounts have been tested.
- [ ] Authentication persists after refreshing private routes.
- [ ] Role-based frontend routes and backend APIs are protected.
- [ ] Seller approval and listing moderation workflows work correctly.
- [ ] Search, filters, sorting, and pagination use backend queries.
- [ ] Payment success and failure flows have been tested in the deployed environment.
- [ ] Bechedaw Assistant recommends only real marketplace listings.
- [ ] README URLs, credentials, and package lists have been updated.

---

## Author

**Md Radwan**  
**Project:** Bechedaw.com — Community Buy & Sell Marketplace


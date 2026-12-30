# FOODIE HUB — Full-Stack Food Ordering & Delivery Website

A modern, classic, production-ready **Food Ordering and Delivery** web application built with **React + Tailwind CSS**, **Node.js + Express**, and **MySQL**.

Designed in a crisp **white, warm orange (`#EA580C`), and classic charcoal black (`#0D0D0D`)** palette with `Playfair Display` + `Plus Jakarta Sans` typography.

---

## Features Overview

### Customer Storefront
- **Homepage** with 10 curated sections: Navigation Bar, Hero with search, 9 Food Categories with starting prices, Popular Dishes, Special Offers & Copyable Coupons, Best-Selling Classics, Restaurant Kitchen Info, Customer Reviews (+ write a review), and Footer.
- **Food Menu** with live search, category pills, Veg/Non-Veg filters, price/rating filters, sorting, wishlist toggle, and INR pricing (`₹`).
- **Shopping Cart** persisted across refreshes (`localStorage` for guests, automatically synced to MySQL `cart_items` when logged in), free-delivery progress bar, coupon validation, subtotal/delivery/discount/grand total calculation, and empty cart state.
- **Authentication & Account**: Registration, Login, Logout, Forgot/Reset Password (hashed single-use tokens), Profile Management, Change Password, Saved Addresses CRUD, Wishlist, and Order History.
- **Checkout & Payments**: Select saved address or enter a new one, Cash on Delivery, UPI (test mode with masked handle storage), and Online Payment Gateway sandbox dialog (never stores card details).
- **Order Management**: Transactional order placement with server-side price recalculation, unique Order IDs (`FH-YYYYMMDD-XXXXXX`), confirmation screen, live order tracking stepper, and customer order cancellation (`Pending` / `Confirmed`).

### Admin Dashboard (`/admin`)
- Separate privileged admin login backed by the `admins` MySQL table & strict JWT `type: 'admin'` verification.
- Dashboard statistics (total/today revenue, orders, pending, customers, top-selling dishes, recent orders).
- Full CRUD management for **Food Items**, **Categories**, and **Discount Coupons**.
- **Order Status Management** (`Pending` → `Confirmed` → `Preparing` → `Out for Delivery` → `Delivered` / `Cancelled`).
- **Customer Management** (view order count/spend, activate/deactivate accounts).
- **Review Moderation** (approve, feature on homepage, delete).

### Security Standards
- `bcryptjs` password hashing (12 salt rounds)
- Parameterized SQL queries everywhere (`mysql2/promise`) — SQL injection safe
- `express-validator` validation on all auth, address, order, review, and admin endpoints
- XSS/prototype-pollution payload sanitization middleware + React escaping
- `helmet` secure HTTP headers, strict `CORS` allowlist, and rate limiting (`express-rate-limit`)
- Raw card fields (`cardNumber`, `cvv`) explicitly rejected by the API

---

## Project Structure

```text
FOODIE HUB/
├── database/
│   └── foodie_hub.sql          # Full MySQL schema (13 tables) + 9 categories + 36 dishes + coupons + reviews
├── backend/
│   ├── src/
│   │   ├── config/             # env.js, db.js, seed.js
│   │   ├── controllers/        # REST route controllers
│   │   ├── middleware/         # auth, errorHandler, rateLimiter, sanitize, validate
│   │   ├── models/             # Parameterized MySQL query models
│   │   ├── routes/             # Express routers
│   │   ├── services/           # auth, pricing, sandbox payment, transactional order logic
│   │   ├── app.js              # Express app configuration
│   │   └── server.js           # HTTP entry point
│   ├── tests/
│   │   └── services.test.js    # Node built-in unit & API guard tests
│   ├── render.yaml             # Render deployment blueprint
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── assets/             # Curated imagery + fallback helper
│   │   ├── components/         # Navbar, Footer, FoodCard, OrderStatusTracker, Sandbox Modal, AdminLayout
│   │   ├── context/            # Auth, Cart, Wishlist, Toast providers
│   │   ├── pages/              # Customer pages + admin/ pages
│   │   ├── services/           # Axios API layer
│   │   ├── styles/             # Tailwind + classic design tokens
│   │   └── utils/              # INR formatting, status helpers
│   ├── vercel.json             # Vercel SPA routing + security headers
│   ├── .env.example
│   └── package.json
├── .env.example
└── .gitignore
```

---

## Step-by-Step Local Setup Guide (Beginner Friendly)

### Prerequisites
- **Node.js** 18 or higher (`node -v`)
- **MySQL 8.0+** (local MySQL Server, XAMPP, or a free cloud database like Aiven / Railway / TiDB Cloud)

### Step 1: Install Dependencies
Open two terminal windows (or run sequentially):
```bash
cd backend && npm install
cd ../frontend && npm install
```

### Step 2: Set Up the Database (MySQL or Zero-Config Local SQLite)
- **Production / MySQL:** Start your MySQL server (local MySQL Server, XAMPP, or a cloud DB like Aiven / Railway / TiDB Cloud) and run:
  ```bash
  mysql -u root -p < database/foodie_hub.sql
  ```
- **Local Zero-Config Fallback:** If MySQL is not running locally in development mode, the backend automatically initializes a persistent SQLite database at `backend/data/foodie_hub.sqlite` using Node's built-in `node:sqlite`, creating all 13 tables and loading all seed data from `database/foodie_hub.sql` so you can run the full app immediately with zero errors. Set `DB_CLIENT=mysql` (or run in `NODE_ENV=production`) to strictly require MySQL.

### Step 3: Configure Environment Variables
1. Copy `backend/.env.example` to `backend/.env`:
   ```bash
   cp backend/.env.example backend/.env
   ```
   Fill in your MySQL credentials (`DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME=foodie_hub`) and set a strong `JWT_SECRET`.
2. Copy `frontend/.env.example` to `frontend/.env`:
   ```bash
   cp frontend/.env.example frontend/.env
   ```
   Keep `VITE_API_BASE_URL=http://localhost:5000/api` for local development.

### Step 4: Seed Admin & Sample Customer Accounts
```bash
cd backend
npm run seed
```
Default seeded credentials (override anytime via `.env`):
- **Admin Login** (`/admin/login`): `admin@foodiehub.in` / `Admin@FoodieHub2026`
- **Customer Login** (`/login`): `aarav@foodiehub.in` / `Customer@2026`
- **Sample Order ID for Tracking** (`/track-order`): `FH-DEMO-1001`

### Step 5: Run Both Servers Locally
**Terminal 1 (Backend API — port 5000):**
```bash
cd backend
npm run dev
```
Verify at `http://localhost:5000/api/health` → should return `"database": "connected"`.

**Terminal 2 (Frontend — port 5173):**
```bash
cd frontend
npm run dev
```
Open `http://localhost:5173` in your browser!

---

## Testing Instructions

### Automated Backend Tests
```bash
cd backend
npm run test:unit
```
Verifies pricing rules, coupon calculations, sandbox payment masking, bcrypt/JWT auth, order ID generation, XSS sanitization, and protected API route guards.

### Frontend Production Build Check
```bash
cd frontend
npm run build
```

### Manual End-to-End Checklist
1. Homepage loads all 9 categories, popular dishes, best-sellers, coupons, and reviews.
2. Search `"biryani"` or filter `"Pure Veg"` + sort `"Price: Low to High"` on `/menu`.
3. Add dishes to cart, refresh page → cart items persist. Apply coupon `WELCOME50`.
4. Register or sign in → cart syncs to MySQL automatically.
5. Checkout using COD, UPI (`name@okaxis`), or Online Sandbox Gateway.
6. Copy generated Order ID → track it at `/track-order`.
7. Sign in at `/admin/login` → update that order status to `Preparing`, add/edit a food item, verify changes appear live on `/menu`.

---

## Production Deployment

### 1. Database (Hosted MySQL)
Create a free/managed MySQL instance on **Aiven**, **Railway**, or **TiDB Cloud Serverless**. Import `database/foodie_hub.sql` and note the host, port, user, password, database name, and SSL requirement.

### 2. Backend on Render
1. Push your repo to GitHub (`.env` is gitignored — never commit secrets!).
2. On Render, click **New → Blueprint** (uses `backend/render.yaml`) or **New → Web Service** with:
   - Root Directory: `backend`
   - Build Command: `npm install`
   - Start Command: `npm start`
3. Add Environment Variables: `NODE_ENV=production`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME=foodie_hub`, `DB_SSL=true`, `JWT_SECRET` (random 64-char secret), `FRONTEND_URL=https://your-app.vercel.app`, `CORS_ORIGINS=https://your-app.vercel.app`, `EXPOSE_DEV_RESET_TOKEN=false`.
4. Run `npm run seed` once from Render's Shell (or locally pointing at the cloud DB) to create your admin account.

### 3. Frontend on Vercel
1. Import the GitHub repository in Vercel.
2. Set **Root Directory** to `frontend`.
3. Framework preset: **Vite**, Build command: `npm run build`, Output directory: `dist`.
4. Add Environment Variable: `VITE_API_BASE_URL=https://your-render-api.onrender.com/api`.
5. Deploy! `frontend/vercel.json` automatically configures SPA rewrites and security headers.

---

## License
Built as a production-ready full-stack project for **FOODIE HUB**.

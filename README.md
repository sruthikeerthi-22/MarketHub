# MarketHub — Multi-Vendor E-Commerce Marketplace

MarketHub is a full-stack multi-vendor e-commerce platform built with **React + Vite + Tailwind CSS** on the frontend and a modular **Python Flask + SQLAlchemy + SQLite** REST API on the backend.

## Features

- **Customer Experience**: Browse products across verified seller storefronts, search and filter by category, seller, price range, rating, and stock availability, view detailed specifications and customer reviews, manage a multi-seller shopping cart, simulate payment success/failure at checkout, automatically split multi-seller checkouts into independent trackable seller orders, manage saved shipping addresses, and publish product reviews.
- **Seller Experience**: Apply for a merchant storefront (with Admin approval gating), track store revenue analytics and top-selling products, create/edit/archive products, upload product images, manage inventory & pricing, and fulfill customer orders with status updates and tracking numbers.
- **Platform Admin Experience**: View marketplace GMV, 10% platform commission, category sales, and top sellers; approve or reject pending seller applications; activate/suspend user accounts; manage categories and product visibility; monitor all orders; and moderate customer reviews.

---

## Project Structure

```text
├── backend/
│   ├── app.py                  # Flask application factory, upload serving & error handlers
│   ├── auth.py                 # PBKDF2-SHA256 password hashing, HMAC-SHA256 tokens & RBAC
│   ├── config.py               # SQLite & upload configuration
│   ├── extensions.py           # SQLAlchemy & CORS instances
│   ├── models.py               # 11 relational SQLAlchemy models
│   ├── run.py                  # Flask server entry point (port 5000)
│   ├── seed.py                 # Idempotent demo data seed script (24 products, 5 sellers)
│   └── routes/
│       ├── auth_routes.py      # /api/auth/*
│       ├── catalog_routes.py   # /api/products, /api/categories, /api/sellers, reviews
│       ├── cart_routes.py      # /api/cart/* (seller-grouped cart)
│       ├── address_routes.py   # /api/addresses/*
│       ├── order_routes.py     # /api/checkout (multi-seller split), /api/orders/*
│       ├── seller_routes.py    # /api/seller/* (analytics, CRUD, image upload, orders)
│       └── admin_routes.py     # /api/admin/* (approvals, analytics, moderation)
├── public/images/products/     # Local studio SVG product artwork
├── src/                        # React + TypeScript + Vite frontend
│   ├── assets/images/          # Generated studio photography
│   ├── components/             # Navbar, ProductCard, CartDrawer, AuthModal, ProductImage
│   ├── context/                # In-memory Bearer Auth + Cart state
│   ├── lib/api.ts              # Typed REST client
│   └── pages/                  # Home, ProductDetail, SellerStorefront, Checkout, Dashboards
├── requirements.txt            # Python backend dependencies
├── package.json                # Frontend dependencies & Vite scripts
└── vite.config.ts              # Vite dev server (port 3000) + /api proxy to Flask (5000)
```

---

## Demo Credentials

The database is automatically seeded on startup (`backend/seed.py`) with 6 categories, 24 products, 5 sellers (4 approved + 1 pending approval), 3 customers, historical multi-seller orders, and verified reviews.

| Role | Email | Password | Notes |
| --- | --- | --- | --- |
| **Platform Admin** | `admin@markethub.com` | `Admin@MarketHub2026` | Full marketplace console & seller approvals |
| **Approved Seller #1** | `seller1@markethub.com` | `Seller@MarketHub2026` | *Nordic Acoustic Lab* (Audio & Tech) |
| **Approved Seller #2** | `seller2@markethub.com` | `Seller@MarketHub2026` | *Vespera Home Atelier* (Kitchen & Lighting) |
| **Approved Seller #3** | `seller3@markethub.com` | `Seller@MarketHub2026` | *Kestrel Leather & Goods* (Bags & Watches) |
| **Approved Seller #4** | `seller4@markethub.com` | `Seller@MarketHub2026` | *Summit Trail Outfitters* (Outdoor & Craft) |
| **Pending Seller** | `pending.seller@markethub.com` | `Seller@MarketHub2026` | *Solstice Ceramics Studio* (Awaiting Admin approval) |
| **Customer #1** | `alice@example.com` | `Customer@MarketHub2026` | Has saved addresses & multi-seller order history |
| **Customer #2** | `marcus@example.com` | `Customer@MarketHub2026` | Has saved office address & active order |
| **Customer #3** | `elena@example.com` | `Customer@MarketHub2026` | Standard buyer account |

---

## Local Setup & Running Both Servers

1. **Install Python dependencies**:
   ```bash
   pip install -r requirements.txt
   ```
2. **Seed / Reset the SQLite database**:
   ```bash
   python3 -m backend.seed
   ```
3. **Start the Flask REST API** (runs on `http://127.0.0.1:5000`):
   ```bash
   python3 -m backend.run
   ```
4. **Install Node dependencies & start the Vite frontend** (runs on `http://localhost:3000` and proxies `/api` and `/uploads` to Flask on port `5000`):
   ```bash
   npm install
   npm run dev
   ```

---

## REST API Documentation

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Register as `customer` or `seller` (sellers start in `pending` status)
- `POST /api/auth/login` — Authenticate and receive a signed Bearer token
- `GET /api/auth/me` — Fetch current user profile (Bearer required)
- `PUT /api/auth/profile` — Update name, phone, password, or store details

### Public Catalog & Storefronts (`/api`)
- `GET /api/categories` — List categories with active product counts
- `GET /api/products` — Search & filter (`q`, `category`, `seller_id`, `min_price`, `max_price`, `min_rating`, `in_stock`, `sort`, `page`, `per_page`)
- `GET /api/products/:id` — Product details, specs, seller info, reviews, and related items
- `POST /api/products/:id/reviews` — Submit or update a rating & review (Customer auth required)
- `GET /api/sellers` & `GET /api/sellers/:id` — Public approved seller storefronts

### Cart, Addresses & Multi-Seller Checkout (`/api`)
- `GET /api/cart`, `POST /api/cart/items`, `PUT /api/cart/items/:id`, `DELETE /api/cart/items/:id`, `DELETE /api/cart`
- `GET /api/addresses`, `POST /api/addresses`, `PUT /api/addresses/:id`, `DELETE /api/addresses/:id`
- `POST /api/checkout` — Runs simulated payment (`simulate_outcome`: `success` | `failure`, or test declined card ending `0002`), splits cart items into **independent `Order` records per seller** linked by `checkout_group_id`, decrements stock, and clears cart
- `GET /api/orders`, `GET /api/orders/:id`, `POST /api/orders/:id/cancel`

### Seller Workspace (`/api/seller`, Seller Role)
- `GET /api/seller/overview` — Store revenue, order counts, low-stock count, daily revenue series, top products
- `GET /api/seller/products`, `POST /api/seller/products`, `PUT /api/seller/products/:id`, `DELETE /api/seller/products/:id`
- `POST /api/seller/upload` — Multipart product image upload (`png`, `jpg`, `jpeg`, `webp`, `gif`, max 5 MB)
- `GET /api/seller/orders`, `PATCH /api/seller/orders/:id/status`

### Platform Admin Console (`/api/admin`, Admin Role)
- `GET /api/admin/analytics` — Platform GMV, 10% commission, category sales breakdown, top sellers
- `GET /api/admin/sellers`, `PATCH /api/admin/sellers/:id/approve`, `PATCH /api/admin/sellers/:id/reject`
- `GET /api/admin/users`, `PATCH /api/admin/users/:id/toggle-active`
- `GET /api/admin/categories`, `POST /api/admin/categories`, `PUT /api/admin/categories/:id`, `DELETE /api/admin/categories/:id`
- `GET /api/admin/products`, `PATCH /api/admin/products/:id/toggle`, `PATCH /api/admin/products/:id/featured`, `DELETE /api/admin/products/:id`
- `GET /api/admin/orders`, `PATCH /api/admin/orders/:id/status`
- `GET /api/admin/reviews`, `PATCH /api/admin/reviews/:id/toggle`, `DELETE /api/admin/reviews/:id`

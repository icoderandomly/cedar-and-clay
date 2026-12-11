# Cedar & Clay — Full-Stack E-Commerce Platform

**Submitted by:** Harsh Singh  
**Roll Number:** 2501730400  
**Live Deployment:** https://cedar-and-clay.vercel.app  
**GitHub Repository:** https://github.com/icoderandomly/cedar-and-clay

A full-stack MERN e-commerce web application built for **Cedar & Clay**, an independent homeware and ceramic goods store. Customers can browse collections, filter and search the catalogue, inspect product variants and reviews, manage persistent shopping bags and wishlists, check out with saved delivery addresses and a clearly labelled test-payment simulation, and track order status updates. Store administrators manage inventory, categories, stock levels, and order updates through a role-protected Admin Studio.

## Features

- **Authentication & Role-Based Access**: JWT authentication and `bcryptjs` password hashing with separate `customer` and `admin` roles, protected frontend routes, and backend role/ownership middleware. Includes registration, login, logout, profile updates, password changes, and demo forgot/reset password flow.
- **Product Catalogue & Discovery**: Category browsing, keyword/SKU search, price range filtering, in-stock filtering, sorting (`newest`, `price_asc`, `price_desc`, `rating`), and pagination.
- **Product Details & Reviews**: Multi-image gallery, variant option selection (glaze, size, capacity, finish), stock badges, materials & care instructions, and authenticated customer ratings/reviews with duplicate-review protection.
- **Persistent Cart & Wishlist**: Cart items and wishlists persist in MongoDB per user; guest shopping bags automatically synchronize into MongoDB upon sign-in.
- **Checkout & Test Payment Simulation**: Saved delivery address book CRUD, automatic INR (₹) shipping/GST calculations (free shipping at ₹2,000+), live stock checks before order placement, atomic stock deduction, and clearly labelled test-mode payment simulation (including an option to simulate declined payments without losing cart items).
- **Order Management & Tracking**: Unique `CC-YYYY-XXXXX` order references, 4-step fulfillment progress tracker (`Placed`, `Confirmed`, `Shipped`, `Delivered`), activity log, and customer self-cancellation for unshipped orders (automatically restoring stock).
- **Admin Studio Dashboard**: Revenue and order metrics, department revenue breakdown, low-stock alerts (`<= 5` units), product CRUD with image upload (`multer`), category CRUD, customer directory, and order fulfillment status updates.

## Tech Stack

- **Frontend**: React 18, React Router 6, Vite, Axios, Lucide Icons, Custom CSS3
- **Backend**: Node.js, Express.js, Mongoose, JWT (`jsonwebtoken`), `bcryptjs`, `multer`, `cors`, `dotenv`
- **Database**: MongoDB (local MongoDB or MongoDB Atlas)

## Project Structure

```text
cedar-and-clay/
├── client/
│   ├── public/images/
│   └── src/
│       ├── assets/
│       ├── components/
│       ├── context/
│       ├── hooks/
│       ├── pages/
│       └── services/
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── uploads/
│   └── utils/
├── postman_collection.json
├── package.json
└── README.md
```

## Environment Variables

Create `server/.env` (from `server/.env.example`) and optionally `client/.env` (from `client/.env.example`):

**`server/.env.example`**
- `PORT` — API server port (default `5000`)
- `NODE_ENV` — `development` or `production`
- `MONGO_URI` — MongoDB connection string (e.g. `mongodb://127.0.0.1:27017/cedar_and_clay` or MongoDB Atlas URI)
- `JWT_SECRET` — Secret key used to sign JWT access tokens
- `JWT_EXPIRES_IN` — Token expiry duration (e.g. `7d`)
- `CLIENT_URL` — Allowed CORS origin (e.g. `http://localhost:5173`)

**`client/.env.example`**
- `VITE_API_URL` — Backend API base URL for production builds (local Vite dev proxies `/api` automatically)

## Local Setup & Run Guide

1. **Install dependencies** (from project root):
   ```bash
   npm run install:all
   ```
2. **Configure environment files**:
   ```bash
   cp server/.env.example server/.env
   ```
   Update `MONGO_URI` and `JWT_SECRET` in `server/.env` as needed. Ensure MongoDB is running locally or provide a MongoDB Atlas URI.
3. **Seed sample data**:
   ```bash
   npm run seed
   ```
4. **Start backend and frontend together**:
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:5000/api`

## Demo Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| Admin | `admin@cedarandclay.com` | `Admin@123` |
| Customer | `customer@cedarandclay.com` | `Customer@123` |
| Customer 2 | `maya@cedarandclay.com` | `Customer@123` |

## Database Schema Overview

- **User**: `name`, `email` (unique), `passwordHash`, `role` (`customer` | `admin`), `phone`, `resetToken`, `resetTokenExpires`
- **Address**: `userId` (ref `User`), `label`, `fullName`, `phone`, `street`, `city`, `state`, `postalCode`, `country`, `isDefault`
- **Category**: `name` (unique), `slug` (unique), `description`, `image`
- **Product**: `name`, `slug` (unique), `sku` (unique), `description`, `materialsAndCare`, `price`, `compareAtPrice`, `images[]`, `categoryId` (ref `Category`), `stock`, `variants[]`, `featured`, `status`, `averageRating`, `reviewCount`
- **Cart**: `userId` (ref `User`, unique), `items[{ productId, quantity, selectedVariant }]`
- **Wishlist**: `userId` (ref `User`, unique), `productIds[]` (ref `Product`)
- **Order**: `orderRef` (unique), `userId` (ref `User`), `addressSnapshot`, `itemsSnapshot[]`, `totals{ subtotal, shipping, tax, total }`, `paymentMethod`, `paymentStatus`, `paymentNote`, `orderStatus`, `statusHistory[]`
- **Review**: `userId` (ref `User`), `productId` (ref `Product`), `rating` (1–5), `title`, `comment` (unique compound index on `userId + productId`)

## API Endpoints Summary

### Auth & Profile (`/api/auth`)
- `POST /api/auth/register` — Register customer account
- `POST /api/auth/login` — Authenticate and receive JWT
- `POST /api/auth/logout` — Log out session
- `GET /api/auth/me` — Fetch logged-in user (Auth)
- `PUT /api/auth/profile` — Update name/phone (Auth)
- `PUT /api/auth/password` — Change password (Auth)
- `POST /api/auth/forgot-password` — Generate demo reset code
- `POST /api/auth/reset-password` — Reset password with code

### Categories & Products (`/api/categories`, `/api/products`, `/api/reviews`)
- `GET /api/categories` — List categories with active item counts
- `GET /api/categories/:slug` — Get category by slug
- `POST /api/categories` — Create category (Admin)
- `PUT /api/categories/:id` — Update category (Admin)
- `DELETE /api/categories/:id` — Delete unused category (Admin)
- `GET /api/products` — List/filter/sort/paginate products
- `GET /api/products/:slugOrId` — Get single product detail
- `POST /api/products` — Create product (Admin)
- `PUT /api/products/:id` — Update product (Admin)
- `DELETE /api/products/:id` — Delete product (Admin)
- `GET /api/products/:productId/reviews` — List product reviews
- `POST /api/products/:productId/reviews` — Submit product review (Auth)
- `DELETE /api/reviews/:id` — Delete review (Owner or Admin)

### Cart, Wishlist & Addresses (`/api/cart`, `/api/wishlist`, `/api/addresses`)
- `GET /api/cart` — Fetch populated user cart (Auth)
- `POST /api/cart` — Add item to cart with stock check (Auth)
- `POST /api/cart/sync` — Merge guest cart items after login (Auth)
- `PUT /api/cart/item` — Update item quantity (Auth)
- `DELETE /api/cart/item/:itemId` — Remove item (Auth)
- `DELETE /api/cart` — Clear cart (Auth)
- `GET /api/wishlist` — Fetch saved wishlist products (Auth)
- `POST /api/wishlist/toggle` — Toggle wishlist item (Auth)
- `GET /api/addresses` — List user delivery addresses (Auth)
- `POST /api/addresses` — Add delivery address (Auth)
- `PUT /api/addresses/:id` — Update own address (Auth)
- `DELETE /api/addresses/:id` — Delete own address (Auth)

### Orders & Admin (`/api/orders`, `/api/admin`, `/api/upload`)
- `POST /api/orders` — Create order from cart & run mock payment check (Auth)
- `GET /api/orders/mine` — List customer's orders (Auth)
- `GET /api/orders/:id` — View order details & timeline (Owner or Admin)
- `PATCH /api/orders/:id/cancel` — Cancel Placed/Confirmed order & restore stock (Owner)
- `GET /api/orders` — List/filter all orders (Admin)
- `PATCH /api/orders/:id/status` — Update fulfillment status (Admin)
- `GET /api/admin/stats` — Sales metrics, category breakdown, low stock alerts (Admin)
- `GET /api/admin/users` — Registered user directory (Admin)
- `POST /api/upload` — Upload product image (Admin)

## Deployment & GitHub Setup

1. **Live Production Deployment (Vercel + MongoDB Atlas)**:
   - Hosted at **https://cedar-and-clay.vercel.app** using root [vercel.json](./vercel.json) (Vercel Services) so the React Vite frontend (`client/`) and Express.js REST API (`server/`) deploy together under one domain with `/api/*` routed to Express and `/*` served by the React SPA.
   - Connected to a managed **MongoDB Atlas** cluster (`MONGODB_URI`) with encrypted `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL`, and `NODE_ENV=production` environment variables.
2. **Alternative Split Deployment (Render + Vercel / Netlify)**:
   - **Backend**: Deploy `server/` on Render/Railway (`npm install` / `npm start`) with `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`, and `NODE_ENV=production`.
   - **Frontend**: Deploy `client/` on Vercel/Netlify (`npm run build`, output `dist/`, `VITE_API_URL=https://your-backend-url/api`). `client/public/_redirects` handles SPA rewrites on Netlify.

## Attribution

- UI icons provided by [Lucide React](https://lucide.dev/).
- Fonts (`Fraunces`, `Plus Jakarta Sans`, `JetBrains Mono`) served via [Google Fonts](https://fonts.google.com/).
- Product & studio photographs sourced from Unsplash and Wikimedia Commons public-use/CC collections and stored locally under `client/public/images/`.

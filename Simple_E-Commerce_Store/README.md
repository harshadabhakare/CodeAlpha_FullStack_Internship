# LUXORA — Premium E-Commerce Store

A full-stack e-commerce internship project built with React, Vite, Express, MongoDB and JWT authentication.

## Features
- Premium responsive storefront with hero section, categories, product search and sorting
- Product details modal, shopping cart and quantity controls
- User registration and login with hashed passwords and JWT
- Checkout and order creation stored in MongoDB
- Seed script for demo products

## Requirements
- Node.js 20+
- MongoDB Atlas account or local MongoDB

## 1. Backend setup
```bash
cd server
npm install
```
Copy `.env.example` to `.env` and set `MONGO_URI` and `JWT_SECRET`.
```bash
npm run seed
npm run dev
```
Backend runs at `http://localhost:5003`.

## 2. Frontend setup
Open a second terminal:
```bash
cd client
npm install
npm run dev
```
Open the URL printed by Vite (normally `http://localhost:5173`).

## Demo use
Register a new account, add products to cart, then checkout. Orders are saved to MongoDB.
If you only want to preview the storefront, products are also bundled as a frontend fallback.

## Important
Do not publish your `.env` file or commit database credentials to GitHub.

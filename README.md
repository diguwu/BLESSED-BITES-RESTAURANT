# Blessed Bites Restaurant — Reservation & Table Management System

Full-stack restaurant reservation, floor table management, and food ordering application built with **AngularJS 1.8.3 + Vite** (`client/`) and **Node.js + Express + MongoDB / Mongoose** (`server/`).

## Project Structure

- `client/` — AngularJS 1.x frontend (`ngRoute`, reusable components, lifecycle/store hooks, `map`/`filter` data helpers, CSS custom properties, CSS Grid/Flexbox, BEM, CSS Modules, and `ng-class`/`ng-style` dynamic styling)
- `server/` — Express REST API + Mongoose models (`Profile`, `User`, `Table`, `Reservation`, `MenuItem`, `Order`)

## Setup & Running

1. Install dependencies in both folders:
   ```powershell
   npm --prefix server install
   npm --prefix client install
   ```
2. Copy `server/.env.example` to `server/.env` and set your `MONGODB_URI`.
3. Start the backend and frontend from the project root in two terminals:
   ```powershell
   npm run server
   ```
   ```powershell
   npm run client
   ```
4. Open `http://localhost:5173/` in your browser.

## Demo Credentials
- **Customer:** `demo@gmail.com` / `demo123` (or sign in directly with your own email)
- **Restaurant Owner:** `admin@blessedbites.com` / `admin123`

## Tests & Build
```powershell
npm test
npm run build
```

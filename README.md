# 🍽️ BLESSED BITES RESTAURANT — Reservation, Table & Order Management System

A full-stack **Restaurant Reservation, Floor Table Management & Food Ordering System** built with **AngularJS 1.8.3 (Vite)**, **Node.js / Express**, and **MongoDB Atlas**. Guests can sign in, browse restaurant details, reserve available tables in real time, and place takeout/delivery orders from the menu, while the Restaurant Owner manages tables, live customer orders, restaurant profile info, and the menu catalog through a dedicated **Owner Dashboard**.

## ✨ Description & Key Features

- **Split-Screen Dual-Role Access Portal (`#/login`):** Culinary grill showcase on the left (*"Your table is waiting."*) paired with Customer Sign In / Create Account (`POST /api/auth/login`, `POST /api/auth/register`) and a switchable **Restaurant owner login** mode on the right. Customers can sign in using demo credentials or directly with their own email address.
- **Customer Dining Experience (`#/home` & `#/menu`):**
  - Full-bleed dining room hero with top-right floating **ORDER**, **MENU**, and **My bookings** circular controls with live item/booking count badges.
  - **About us** section paired with an interactive contact, address, and opening-hours card.
  - **Choose your table** section using JavaScript `filter()` and `map()` to separate **Available** tables (with capacity, floor, and one-click *Book this table*) from desaturated **Already reserved** tables.
  - **From our kitchen** highlights and a full searchable **Menu & Ordering** view (`#/menu`) filterable across *Starters*, *Main Course*, *Desserts*, and *Beverages*.
- **Real-Time Bookings, Cart & Conflict Validation:**
  - Slide-over **My bookings** drawer to inspect reservations or cancel bookings (`POST /api/reservations/:id/cancel`), immediately freeing the table in MongoDB Atlas.
  - Slide-over **Your order** cart drawer with quantity controls and *Takeout* / *Delivery* placement (`POST /api/orders`).
  - Server- and client-side capacity and double-booking conflict validation per date and time slot.
- **Dedicated Owner Dashboard (`#/dashboard`):**
  - 4 live KPI cards (*Total tables*, *Booked*, *Not booked*, *Active Orders*) and a dynamic `Occupancy` progress bar (`ng-style`).
  - **Customer Orders** section with live status filter tabs (*All Orders*, *New*, *Preparing*, *Out for Delivery*, *Delivered*) and order status progression (`PATCH /api/orders/:id/status`).
  - **Table details** list displaying guest info, `Booked` / `Not booked` pills, one-click *Free*, and table deletion (`DELETE /api/tables/:id`).
  - **Menu & Dishes** catalog with course filter tabs (*All*, *Starters*, *Main Course*, *Desserts*, *Beverages*), edit (`PATCH /api/menu/:id`), and delete (`DELETE /api/menu/:id`).
  - **Floating Bottom Action Dock:** Quick modals for **Edit profile** (`PATCH /api/profile`), **Add food** (`POST /api/menu`), and **Add table** (`POST /api/tables`).
- **Multiple Styling Techniques & Lifecycle Hooks:** Combines CSS Custom Properties (`tokens.css`), responsive CSS Grid & Flexbox (`layout.css`), BEM component classes (`components.css`), scoped CSS Modules (`*.module.css`), AngularJS `ng-class` / `ng-style` dynamic styling, and reusable `$onInit` / `$onDestroy` store subscription hooks (`use-store-hooks.js`).

---

## 🛠️ Tech Stack

![AngularJS](https://img.shields.io/badge/AngularJS_1.8-E23237?style=for-the-badge&logo=angularjs&logoColor=white)
![Vite](https://img.shields.io/badge/Vite_6-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS_Modules_%26_Tokens-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express.js](https://img.shields.io/badge/Express_4-000000?style=for-the-badge&logo=express&logoColor=white)
![MongoDB Atlas](https://img.shields.io/badge/MongoDB_Atlas-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=for-the-badge&logo=vitest&logoColor=white)

- **Frontend:** AngularJS 1.8.3 (`angular`, `angular-route`), Vite 6, CSS Custom Properties, CSS Grid & Flexbox, BEM, CSS Modules, `ng-class` / `ng-style`
- **Backend:** Node.js, Express 4, Mongoose 8, CORS, Dotenv
- **Database:** MongoDB Atlas (with automatic local JSON store fallback if `MONGODB_URI` is not set)
- **Testing:** Vitest, Supertest

---

## 📸 Screenshots

### 1. Pre-Load Dual-Role Portal (User & Owner Login)
| Customer Login | Restaurant Owner Login |
| :---: | :---: |
| ![Customer Login](docs/screenshots/login-user.png) | ![Owner Login](docs/screenshots/login-admin.png) |

### 2. Customer Home & Table Selection
| Restaurant Hero & About Us | Choose Your Table (Available & Reserved) |
| :---: | :---: |
| ![Customer Home](docs/screenshots/customer-home.png) | ![Choose Table](docs/screenshots/choose-table.png) |

### 3. My Bookings Drawer & Full Menu Ordering
| My Bookings Slide-Over Drawer | Full Menu & Course Filtering |
| :---: | :---: |
| ![My Bookings Drawer](docs/screenshots/customer-bookings.png) | ![Full Menu](docs/screenshots/customer-menu.png) |

### 4. Owner Dashboard & Menu Management
| Blessed Bites Owner Dashboard | Menu & Dishes Catalog + Action Dock |
| :---: | :---: |
| ![Owner Dashboard](docs/screenshots/admin-dashboard.png) | ![Admin Menu Management](docs/screenshots/admin-menu.png) |

---

## 🚀 How to Use the App (Frontend & Backend Commands)

### 1. Configure Environment (`server/.env`)
Copy `server/.env.example` to `server/.env` and add your MongoDB Atlas connection string:

```env
PORT=4000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/blessed_bites?retryWrites=true&w=majority
```

### 2. Install Dependencies
Open terminals in `server/` and `client/`:
```powershell
cd server
npm install
```
```powershell
cd client
npm install
```

### 3. Run Backend & Frontend
Open two terminals inside `BLESSED BITES RESTAURANT/`:

- **Start Backend (`server/`):**
  ```powershell
  cd server
  npm run dev
  ```
  > Runs Express with `node --watch` on `http://localhost:4000`, connects to MongoDB Atlas via Mongoose, and seeds initial tables, menu dishes, profile, and demo users if empty.

- **Start Frontend (`client/`):**
  ```powershell
  cd client
  npm run dev
  ```
  > Opens AngularJS + Vite on `http://localhost:5173` and proxies `/api/*` requests to `http://localhost:4000`.

### 4. Demo Credentials
| Role | Email | Password | Notes |
| :--- | :--- | :--- | :--- |
| **Customer** | `demo@gmail.com` | `demo123` | Or sign in directly with any email address |
| **Restaurant Owner** | `admin@blessedbites.com` | `admin123` | Unlocks `#/dashboard` management |

### 5. Additional Commands & Tests
| Folder | Command | Description |
| :--- | :--- | :--- |
| `server/` | `npm start` | Run Express server once with `node src/index.js` |
| `server/` | `npm test` | Run Express backend API test suite (`server/tests/api.test.js`) |
| `client/` | `npm test` | Run AngularJS store & array helper tests (`client/tests/restaurant-system.test.js`) |
| `client/` | `npm run build` | Build production AngularJS bundle into `client/dist/` |

---

## 🗂️ Project Structure

```text
BLESSED BITES RESTAURANT/
├── client/                                 # AngularJS 1.8.3 + Vite frontend
│   ├── public/images/                      # Restaurant & dish photography assets
│   ├── src/
│   │   ├── components/                     # app-root, table-card, dish-card, drawers, modals, toast-banner
│   │   ├── data/seed-data.js               # Fallback seed data, categories & time slots
│   │   ├── directives/iso-date-input.directive.js # YYYY-MM-DD ngModel bridge for date inputs
│   │   ├── filters/restaurant.filters.js   # Custom AngularJS display filters
│   │   ├── hooks/use-store-hooks.js        # $onInit / $onChanges / $onDestroy store hooks
│   │   ├── services/                       # store-core.js, restaurant-state.service.js, modal.service.js
│   │   ├── styles/                         # tokens.css, global.css, layout.css, components.css
│   │   ├── utils/array-helpers.js          # JavaScript map & filter data transformations
│   │   ├── views/                          # login, home, menu, dashboard (HTML + JS + CSS Modules)
│   │   ├── app.module.js                   # AngularJS module & component registration
│   │   ├── app.routes.js                   # ngRoute view routing (#/login, #/home, #/menu, #/dashboard)
│   │   └── main.js                         # Vite entry & angular.bootstrap
│   ├── tests/restaurant-system.test.js     # Client unit tests (7 tests)
│   ├── index.html
│   ├── package.json
│   └── vite.config.js                      # Vite config with /api -> localhost:4000 proxy
├── server/                                 # Node.js + Express + Mongoose backend
│   ├── src/
│   │   ├── data/seed-data.js               # Initial profile, users, tables, reservations & menu
│   │   ├── models/restaurant.models.js     # Mongoose schemas (Profile, User, Table, Reservation, MenuItem, Order)
│   │   ├── routes/                         # auth, tables, reservations, menu & orders REST routers
│   │   ├── store/                          # mongo-db.js (Mongoose) & restaurant-db.js (JSON fallback)
│   │   ├── app.js                          # Express app, CORS & route wiring
│   │   └── index.js                        # Dotenv loader, MongoDB connect & server startup
│   ├── tests/api.test.js                   # Backend Supertest API suite (4 tests)
│   ├── .env.example                        # Environment variable template
│   └── package.json
├── docs/screenshots/                       # Live website screenshots for README
├── .gitignore
├── LICENSE                                 # MIT License
└── README.md
```

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Server health & active database mode (`mongodb` or `json-fallback`) |
| `GET` | `/api/state` | Fetch full snapshot (`profile`, `tables`, `reservations`, `menuItems`, `orders`) |
| `PATCH` | `/api/profile` | Update restaurant profile details (name, address, phone, email, hours, about) |
| `POST` | `/api/reset` | Reset demo tables, reservations, and menu items |
| `POST` | `/api/auth/login` | Customer or Owner login (auto-creates new customer on first email login) |
| `POST` | `/api/auth/register` | Register a new customer account |
| `GET` | `/api/tables` | List floor tables (supports `zone` and `status` query filters) |
| `POST` | `/api/tables` | Add a new table to the restaurant floor |
| `PATCH` | `/api/tables/:id/status` | Update a table's status (`available`, `reserved`, `occupied`, `cleaning`) |
| `DELETE` | `/api/tables/:id` | Remove a table from the floor |
| `GET` | `/api/reservations` | List reservations (supports `status` and `date` query filters) |
| `POST` | `/api/reservations` | Book a table with capacity & conflict validation |
| `PATCH` | `/api/reservations/:id` | Update an existing reservation |
| `POST` | `/api/reservations/:id/seat` | Mark a reservation as `seated` and table as `occupied` |
| `POST` | `/api/reservations/:id/complete` | Mark a reservation as `completed` and free the table |
| `POST` | `/api/reservations/:id/cancel` | Cancel a reservation and free the assigned table |
| `GET` | `/api/menu` | List all menu dishes |
| `POST` | `/api/menu` | Add a new dish to the menu catalog |
| `PATCH` | `/api/menu/:id` | Update a dish's details or price |
| `DELETE` | `/api/menu/:id` | Remove a dish from the menu catalog |
| `GET` | `/api/orders` | List all customer takeout/delivery orders |
| `POST` | `/api/orders` | Place a new customer food order |
| `PATCH` | `/api/orders/:id/status` | Update order status (`New`, `Preparing`, `Out for Delivery`, `Delivered`) |

---

## 👤 Author & License

- **Author:** **diguwu** (`digbijoyat2005@gmail.com`)
- **License:** [MIT License](LICENSE)

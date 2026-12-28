# JatriBD — Bus Ticket Booking System for Bangladesh

Search intercity buses across Bangladesh, pick your exact seat on a live seat
map, apply a coupon, pay with bKash / Nagad / card / cash on delivery, and
travel with a digital ticket and PNR. A separate admin console manages trips,
bookings, operators, routes and coupons with a revenue dashboard.

> **Demo project.** Operator names are familiar Bangladeshi bus brands used as
> clearly-labelled demo data. Payments are simulated and all data lives in
> memory — it resets when the server restarts. No real ticket is booked.

![Stack](https://img.shields.io/badge/stack-Node.js%20%2B%20vanilla%20JS-0e7a3d)
![Tests](https://img.shields.io/badge/tests-31%20passing-brightgreen)
![License](https://img.shields.io/badge/license-MIT-blue)

## Features

### Passenger side
- **Trip search** — from/to city, journey date, coach type (AC / Non-AC /
  Business), operator multi-filter, max fare, sort by departure, fare or rating.
- **60+ daily departures** across 12 cities (Dhaka, Chattogram, Cox's Bazar,
  Sylhet, Khulna, Rajshahi, Barishal, Rangpur, Cumilla, Mymensingh, Bogura,
  Jashore) and 8 operators, with boarding/dropping points and amenities.
- **Interactive seat map** — 2+2 and 2+1 business layouts, available / booked /
  selected states, ladies-seat marking, up to 6 seats per booking.
- **Fare breakdown** — per-seat fare, transparent ৳20/seat service charge,
  coupon discounts (`JATRI10`, `FIRST50`, `EID200`, `STUDENT15`).
- **Booking with PNR** — passenger details with Bangladeshi mobile validation,
  demo payment methods, print-friendly digital ticket.
- **My bookings + guest PNR lookup** (PNR + phone), cancellation with a
  transparent refund policy (48h+: 90%, 24h+: 75%, 12h+: 50%, 6h+: 25%).
- **Accounts** — register/login with scrypt-hashed passwords and session
  tokens; operator reviews and ratings; popular routes and offers.
- Modern responsive UI with dark/light theme — no cartoon styling, inline SVG
  icons only.

### Admin console (`#/admin`)
- Dashboard: revenue, bookings by status, refunds, customers, 7-day revenue
  SVG chart, popular routes, recent bookings.
- Trips CRUD (route, operator, departure, coach type, fare, status).
- Bookings management with status workflow and search.
- Operators, routes and coupon management with conflict guards
  (e.g. an operator with trips cannot be deleted).

## Tech stack

| Layer | Technology |
| --- | --- |
| Backend | Node.js 18+ `node:http` — **zero npm dependencies** |
| Frontend | Vanilla JS SPA (ES modules, hash router), CSS design system |
| Data | In-memory seeded store (swap `backend/src/models/store.js` for a DB) |
| Tests | `node:test` + real HTTP requests against an ephemeral server |

## Folder structure

```text
bus-ticket-booking-bd/
├── package.json              # start / test scripts
├── .env.example
├── backend/
│   ├── server.js             # API + static frontend server
│   ├── package.json
│   ├── src/
│   │   ├── config/           # env, constants (fares, refund policy)
│   │   ├── utils/            # errors, http, security, validate, dates
│   │   ├── middleware/       # auth, cors, error handler
│   │   ├── data/             # seed: cities, operators, routes, trips…
│   │   ├── models/           # in-memory store, serializers
│   │   ├── services/         # auth, trips, bookings, coupons, reviews, stats
│   │   ├── controllers/      # thin HTTP layer
│   │   └── routes/           # tiny :param router + route table
│   └── tests/                # 31 tests (auth, trips, bookings, reviews/stats)
└── frontend/
    ├── index.html
    └── src/
        ├── app.js            # shell + hash router
        ├── components/       # icons, ui cards/ticket, seat map, charts
        ├── pages/            # home, search, trip, bookings, auth, admin
        ├── services/         # api client, session/theme state
        ├── utils/            # dom helpers, formatting
        └── styles/           # base, layout, components, pages, console
```

## How to run

```bash
# No npm install needed — zero dependencies. Node 18+ only.
npm start            # http://127.0.0.1:4100
npm test             # 31 backend tests
PORT=5000 npm start  # custom port
```

### Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Passenger | `demo@jatribd.com` | `demo1234` |
| Admin | `admin@jatribd.com` | `admin1234` |

Try a coupon at checkout: `JATRI10` (10% off up to ৳150, min fare ৳500).

## API overview

Base URL: `http://127.0.0.1:4100`. JSON in/out; errors are
`{ "error": "message" }`. Auth: `Authorization: Bearer <token>`.

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/api/health` | Health check |
| GET | `/api/meta` | Cities, operators, popular routes, offers |
| GET | `/api/cities` | Cities with terminals |
| POST | `/api/auth/register` · `/api/auth/login` · `/api/auth/logout` | Accounts |
| GET/PATCH | `/api/auth/me` · `/api/auth/profile` | Profile |
| GET | `/api/trips/search?from&to&date&coachType&operators&maxFare&sort` | Search trips |
| GET | `/api/trips?page&limit` | All trips (paginated) |
| GET | `/api/trips/:id` · `/api/trips/:id/seats?date` | Trip detail / seat map |
| POST | `/api/trips/:id/quote` | Fare quote with coupon |
| POST/PUT/DELETE | `/api/trips[/:id]` | Trip CRUD (admin) |
| GET/POST/PUT/DELETE | `/api/operators[/:id]` | Operators |
| GET/POST/PUT/DELETE | `/api/routes[/:id]` | Routes |
| POST | `/api/bookings` | Create booking (guest or logged in) |
| GET | `/api/bookings/my` · `/api/bookings/:id` | My bookings / one booking |
| GET | `/api/bookings/lookup?pnr&phone` | Guest ticket lookup |
| POST | `/api/bookings/:id/cancel` | Cancel with refund calculation |
| GET/POST | `/api/coupons` · `/api/coupons/validate` | Offers / validate code |
| PUT/DELETE | `/api/coupons/:id` | Coupon admin |
| GET/POST/DELETE | `/api/reviews[/:id]` | Operator reviews |
| GET | `/api/admin/stats` | Dashboard stats + 7-day revenue |
| GET/PATCH | `/api/admin/bookings` · `/api/admin/bookings/:id/status` | Booking management |

## Screenshots

Run the app and open the home page, a Dhaka → Chattogram search, the seat map,
and `#/admin` with the admin demo account. (No binary assets are committed;
all visuals are CSS/inline SVG.)

## Author

**Md Rabbi Rayhan** — MIT License.

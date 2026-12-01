# HomeEase

A home-service broker marketplace for Bengaluru. Independent professionals offer services at their
own prices, and when a customer books, the platform **automatically assigns** an available
professional. Pages update live: when a professional declines or a customer cancels, the other
side sees it within a second, without refreshing.

Built with MongoDB, Express, React and Node. The full design is in [prd.md](./prd.md).

## Requirements

- Node.js 22.12+ or 24 LTS
- Docker Desktop (for MongoDB), or a local MongoDB install

## Run it (development)

```bash
# 1. Start MongoDB
docker compose up -d

# 2. Backend (http://localhost:5000)
cd backend
npm ci
cp .env.example .env
# Edit .env: set a private random JWT_SECRET and your own ADMIN_PASSWORD.
# Optional: add DEMO_PASSWORD=<8+ characters> to also create 3 approved demo professionals.
npm run seed        # creates the admin account and 6 services (only into an empty catalog)
npm run dev

# 3. Frontend (http://localhost:5173), in a second terminal
cd frontend
npm ci
npm run dev
```

Open http://localhost:5173: the landing page asks for a PIN code and lists the services offered
there. Log in as admin with the `ADMIN_EMAIL` / `ADMIN_PASSWORD` values in `backend/.env`.

`npm run dev` restarts the backend whenever a backend file changes. A request sent during that
second shows "Request failed" in the page; just try again (or use `npm start`, which does not
restart).

## Run the latest build (Docker image)

No Node.js or source code needed, only Docker. Every merge into `main` publishes a new image, and
running the script again updates to it.

```bash
# Needs compose.app.yml, run.sh (or run.ps1) and .env in one folder, e.g. a clone of this repo
cp .env.example .env      # then set JWT_SECRET, ADMIN_PASSWORD and, for demo data, DEMO_PASSWORD
./run.sh                  # Windows PowerShell: .\run.ps1
```

The app opens at http://localhost:8080 (change `APP_PORT` in `.env`). On every start the image
creates whatever is missing: the admin account, the 6 services (only into an empty catalog) and,
when `DEMO_PASSWORD` is set, 3 approved demo professionals (`ravi.kumar@homeease.demo`,
`suresh.babu@homeease.demo`, `meena.iyer@homeease.demo`) covering PIN 560001. Data is kept in the
`homeease-data` Docker volume across updates. To run an older build, set `IMAGE_TAG=sha-<commit>`.

On a server reached over plain `http://` (no HTTPS), set `NODE_ENV=development` in `.env`;
otherwise browsers drop the Secure login cookie and login fails.

## What it does

- **Customers** search by PIN code and category, book a future date and slot, see the assigned
  professional and price, cancel before the booking day (after a confirmation), pay after
  completion, and review once.
- **Professionals** choose services and prices, PIN codes and working days. Once approved, they
  view their jobs, start and complete them, decline before the booking day, and record cash
  received.
- **Admins** approve or reject professionals, create, edit and deactivate services (inactive ones
  stay visible at `GET /api/admin/services`), and view all bookings.

**Auto-assignment.** Booking filters the approved professionals who offer the service, cover the
PIN code, work that weekday and are free in that slot, ranks them by that day's workload, and retries the
next candidate when MongoDB's unique reservation index detects a competing booking. A decline
reuses the same rules and cancels the booking when nobody else is free. Dates and slots use IST.
The backend waits for the reservation index before accepting requests.

**Live updates.** The browser keeps one Server-Sent Events stream open (`GET /api/events`) while
logged in. After every booking change the server sends a short notice (`{ id, status, action,
by }`) to the customer, the professional and all admins; their pages re-fetch through the normal
API and show a toast for changes made by someone else. "Sign out other devices" and an admin's
approval also push a notice, so the affected browser updates its login at once. The stream
reconnects by itself after a server restart.

**Interface.** React Router pages styled with Bootstrap, `react-bootstrap` (mobile menu, toasts,
dialogs, loading skeletons), `motion` (reveal on scroll, page fade) and `bootstrap-icons`, with
flat SVG illustrations in `frontend/public/images`. Animations switch off when the operating
system asks for reduced motion.

To try the whole flow without demo data, seed the admin and catalog, register a professional,
set up their profile and approve them from the admin account. Register a customer in a separate
browser session and book a service for a PIN code and weekday that professional covers.

## Project structure

```
backend/
  server.js              Express app, routes, error handler; serves frontend/dist in the image
  seed.js                admin, starter services, optional demo professionals
  config/db.js           MongoDB connection
  middleware/auth.js     protect, allow(...roles)
  models/                User, Service, Booking
  controllers/           authController, serviceController, bookingController
  routes/                authRoutes, serviceRoutes, bookingRoutes
  utils/assign.js        auto-assignment
  utils/dates.js         IST dates
  utils/live.js          open event streams and notify()
  test/                  API integration tests
frontend/
  index.html, vite.config.js   Vite; /api is proxied to the backend in development
  public/images/         SVG illustrations
  src/main.js            entry point
  src/App.js             navbar + routes
  src/api.js             fetch wrapper
  src/AuthContext.js     logged-in user, live event stream
  src/theme.css          site styles
  src/components/        ui.js (shared helpers), BookingList.js
  src/pages/             one file per page; Services.js is the landing page
.github/workflows/ci.yml   CI/CD pipeline
Dockerfile, .dockerignore  the published image
compose.app.yml, run.sh, run.ps1, .env.example   run the published image
docker-compose.yml         MongoDB for development
```

## Testing and CI/CD

With MongoDB running:

```bash
cd backend
npm test
cd ../frontend
npm run build
```

The 21 API integration tests start the real server in a child process with an isolated, temporary
MongoDB database and delete only that database afterwards. Set `TEST_MONGO_URI` if MongoDB is not
at `mongodb://127.0.0.1:27017`. They cover catalog and profile validation, authorization,
assignment eligibility and fairness, concurrent reservations, cancellation, decline and
reassignment, status changes, payments, one-time reviews, sessions on several devices, seeding,
and which users receive each live event.

[.github/workflows/ci.yml](.github/workflows/ci.yml) runs on every pull request and every push
to `main`:

1. **test**: the backend tests against a MongoDB service container, then the frontend build and
   `npm audit --audit-level=high`.
2. **image**: builds the [Dockerfile](Dockerfile) for `linux/amd64` and `linux/arm64`. Pull
   requests only build it; a push to `main` also pushes `ghcr.io/sumukha-rao/homeease` with the
   tags `latest` and `sha-<commit>`. It logs in with the built-in `GITHUB_TOKEN`, so no secrets
   are needed.

## Who owns what

| Member | Area | Files |
|---|---|---|
| 1 | Auth & users | `models/User.js`, `middleware/auth.js`, `authController.js`, `authRoutes.js`, `AuthContext.js`, `Login.js`, `Register.js`, `AdminPros.js` |
| 2 | Services & profiles | `models/Service.js`, `serviceController.js`, `serviceRoutes.js`, `Services.js`, `ProProfile.js`, `AdminServices.js` |
| 3 | Bookings & auto-assign | `models/Booking.js`, `utils/assign.js`, `bookingController.js`, `bookingRoutes.js`, `BookService.js`, `MyBookings.js`, `ProJobs.js`, `AdminBookings.js` |

Shared: `server.js`, `seed.js`, `App.js`, `api.js`, `components/`, `theme.css`. Phase 2 (live
updates, the new interface and CI/CD, [prd.md](./prd.md) section 17) was built by Member 1.

Use `protect` and `allow("role")` on routes, `req.user` in controllers, and
`const { user } = useAuth();` in pages. Approved professionals have `approvalStatus: "approved"`.
To push a live update after a change, call `notify([userIds], "booking", { id, status })` from
`utils/live.js`, and pass `versions.booking` from `useAuth()` to `useRemote` in the page.

## Code style

- ES modules (`import` / `export`), `async/await`.
- React function components and hooks, no JSX: `const e = React.createElement;`.
- MVC: routes call controllers, controllers use models.
- Errors: `res.status(code).json({ message })`.

## Git workflow

```bash
git checkout main
git pull
git checkout -b feat/my-change
# work and commit
git push -u origin feat/my-change
```

Then open a pull request into `main`; wait for the CI checks to pass, and one teammate reviews
before merging. Never commit `.env` or `node_modules/`.

## Configuration notes

Set `JWT_SECRET` and `ADMIN_PASSWORD` before starting or seeding; the example placeholders are
rejected. Changing `ADMIN_PASSWORD` later does not change an existing admin account. Use
`NODE_ENV=production` behind HTTPS so login cookies are Secure. The development database port is
bound to localhost.

Passwords must be 8 characters to 72 UTF-8 bytes (bcrypt's limit), and email addresses are
normalized. Each login is a separate session that lasts one day; logging in while another
session is active offers to sign out the other devices.

Concurrent admin edits return a conflict instead of overwriting another edit and potentially
invalidating the service price range.

Reviews are stored on bookings, while professional rating totals are updated in a separate
write. With the PRD's standalone MongoDB setup, a database interruption between those writes
can leave totals stale; rebuild them from booking reviews before using aggregate ratings for
production decisions. Normal requests and concurrent duplicate reviews are covered by tests.

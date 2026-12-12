# Showtime: Event Ticket Booking System

A full-stack event ticketing app built test-first for the Incubyte TDD kata.
Users sign up, browse and search upcoming events, book tickets and cancel bookings.
Admins create, edit and delete events and add seats.

| Layer    | Tech |
|----------|------|
| Backend  | Node.js 22, TypeScript, Express 5, SQLite (Node's built-in `node:sqlite`, file-backed, no native build), JWT, `bcryptjs`, `zod` |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS v4, React Router 7 |
| Tests    | Vitest, Supertest (API), Testing Library + jsdom (UI), V8 coverage |

![Events dashboard](docs/screenshots/02-events.png)

## Features

**Users**
- Register and log in (JWT bearer tokens, bcrypt-hashed passwords).
- A dashboard of upcoming events, soonest first.
- Search and filter by name, venue, category, date range and price range.
- Book tickets from any event. The **Book** button is disabled, with the reason shown, when an event is sold out or has already started.
- **My Bookings**: every booking with status and total, plus **Cancel** on the ones that can still be cancelled.

**Admins**
- Create, edit and delete events, and add seats, from an admin dashboard.

### Business rules (enforced by the API, covered by tests)

- **Unique event code** (case-insensitive). Creating or updating with a taken code returns `409` with a clear message.
- **Ticket count** must be a whole number ≥ 1 and ≤ seats available. Otherwise `400`, and seats stay unchanged.
- **No past events**: an event that has started cannot be booked.
- **Booking record**: user, event, tickets, total (price *at booking time* × tickets), booked-at and status (`confirmed` / `cancelled`).
- **Cancellation**: only the person who booked can cancel, only before the event starts, and only once. Cancelling returns the seats.
- Extra rule: admins cannot create an event in the past or move one into the past.

## Architecture

```
backend/src
├── app.ts            composition root: repositories → services → routes, error handler
├── server.ts         reads env, opens the DB, starts Express
├── seed.ts           demo admin/user + sample events (idempotent)
├── clock.ts          injectable "now", so time-based rules are testable
├── errors.ts         domain errors that carry their HTTP status
├── validation.ts     zod → readable ValidationError
├── db/database.ts    SQLite schema (users, events, bookings)
├── auth/             UserRepository, AuthService, requireAuth / requireAdmin
├── events/           Event model, EventRepository, EventService, routes
└── bookings/         BookingRepository, BookingService, routes
frontend/src
├── api/              typed fetch client (one function per endpoint) + types
├── auth/             AuthContext (session, token restore via /api/auth/me)
├── lib/eventRules.ts pure UI rules (can book? can cancel?) + formatting
├── components/       Layout, EventCard, BookingDialog, EventFilters, EventForm, AddSeatsDialog, ui
└── pages/            Login, Register, Events, My Bookings, Admin
```

Design decisions:
- **Layering.** Routes only translate HTTP. Services hold the business rules and get repositories and a `Clock` injected. Repositories are the only code that writes SQL.
- **Money as integers.** Prices are stored in paise, so totals never pick up floating-point drift. The API still speaks rupees.
- **No overselling.** Seats are taken with a guarded `UPDATE … WHERE seats_available >= ?` inside a transaction.
- **Testable time.** Rules like "has the event started?" read the injected clock, so tests move time instead of sleeping.
- **Security.** Users can't register as admin, login errors don't reveal whether an email exists, the role is re-read from the database on every request, and all SQL is parameterised.
- **Deleting an event** also deletes its bookings (cascade). This trade-off is documented here; a real system would soft-delete and refund.

## API

All routes except register, login and health need `Authorization: Bearer <token>`. Errors are returned as `{ "error": "message" }`.

| Method | Path | Who | Notes |
|--------|------|-----|-------|
| POST | `/api/auth/register` | anyone | `{ name, email, password }` → `{ token, user }` |
| POST | `/api/auth/login` | anyone | `{ email, password }` → `{ token, user }` |
| GET | `/api/auth/me` | user | current user |
| GET | `/api/events` | user | upcoming events |
| GET | `/api/events/search` | user | `name, venue, category, from, to, minPrice, maxPrice` |
| GET | `/api/events/:id` | user | one event |
| POST | `/api/events` | admin | create |
| PUT | `/api/events/:id` | admin | partial update |
| DELETE | `/api/events/:id` | admin | delete |
| POST | `/api/events/:id/book` | user | `{ "tickets": 2 }` |
| POST | `/api/events/:id/add-seats` | admin | `{ "seats": 50 }` |
| GET | `/api/bookings/me` | user | my bookings, newest first |
| POST | `/api/bookings/:id/cancel` | owner | cancel |
| GET | `/api/health` | anyone | `{ status: "ok" }` |

## Running locally

Prerequisites: **Node.js 22.13+** (for the built-in `node:sqlite` module) and npm.

```bash
git clone https://github.com/kaushal-o4/event-ticket-booking.git
cd event-ticket-booking

# 1. Backend (http://localhost:4000)
cd backend
npm install
npm run seed                # demo accounts + sample events in ./data/events.db
npm run dev

# 2. Frontend (http://localhost:5173), in a second terminal
cd frontend
npm install
npm run dev                 # Vite proxies /api to localhost:4000 (override with API_PROXY_TARGET)
```

The API is configured through environment variables: `PORT`, `DATABASE_PATH`, `JWT_SECRET`, `CORS_ORIGIN` (examples in `backend/.env.example`) and `WEB_DIST`. Nothing loads `.env` automatically, so export them in your shell or run `node --env-file=.env dist/server.js`. Without `JWT_SECRET` the server warns and uses an insecure development secret.

Demo accounts created by the seed:

| Role  | Email | Password |
|-------|-------|----------|
| Admin | admin@example.com | admin123 |
| User  | user@example.com  | user1234 |

New sign-ups are always regular users. Admins come from the seed (or from setting `role = 'admin'` in the database).

Production build: `npm run build && npm start` in `backend/`, and `npm run build` in `frontend/` (set `VITE_API_URL` if the API lives on another origin).

### Running as a single service

The API can also serve the built React app, so the whole system runs as one process on one port:

```bash
cd frontend && npm run build                    # creates frontend/dist
cd ../backend && npm run build
WEB_DIST=../frontend/dist npm start             # http://localhost:4000
```

When `WEB_DIST` points at a folder containing `index.html`, the server serves it statically and falls back to `index.html` for every non-`/api` path, so client-side routes survive a page refresh.

### Running the tests

```bash
cd backend  && npm test          # API + business rules
cd backend  && npm run coverage  # with coverage report
cd frontend && npm test          # UI rules and components
```

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/01-login.png" alt="Login page"><br><sub>Login, with the demo accounts listed</sub></td>
    <td width="50%"><img src="docs/screenshots/02-events.png" alt="Events dashboard"><br><sub>Events dashboard: upcoming events, soonest first</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/03-booking-dialog.png" alt="Booking dialog"><br><sub>Booking dialog: bounded ticket stepper and live total</sub></td>
    <td><img src="docs/screenshots/04-booked.png" alt="Booking confirmed"><br><sub>Booking confirmed, seat count refreshed</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/05-search.png" alt="Search and filters"><br><sub>Search by name, venue, category, dates and price</sub></td>
    <td><img src="docs/screenshots/06-my-bookings.png" alt="My Bookings"><br><sub>My Bookings: status, totals and Cancel where allowed</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/07-admin.png" alt="Admin dashboard"><br><sub>Admin dashboard: all events, edit, add seats, delete</sub></td>
    <td><img src="docs/screenshots/08-admin-new-event.png" alt="Create event form"><br><sub>Admin: create event form with validation</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/09-mobile.png" alt="Mobile layout"><br><sub>Mobile layout</sub></td>
    <td><img src="docs/screenshots/10-admin-edit.png" alt="Edit event form"><br><sub>Admin: editing an existing event</sub></td>
  </tr>
</table>

## Test report

The full report is in [docs/TEST_REPORT.md](docs/TEST_REPORT.md). Latest local run:

| Suite | Test files | Tests | Result |
|-------|-----------:|------:|--------|
| Backend (`npx vitest run --coverage`) | 8 | 86 | all passing |
| Frontend (`npx vitest run`) | 7 | 31 | all passing |

Backend coverage (V8): **97% statements, 92.72% branches, 97.93% functions, 98.54% lines**.

How the tests were written:
- **Red → green → refactor.** Each feature starts with a `test(...)` commit containing failing specs (marked `red`), followed by a `feat(...)` commit that makes them pass (`green`), with refactors only on a green suite. `git log --oneline` shows the sequence.
- **Injectable clock.** Services read time from a `Clock`; tests fix "now" and move it with `setNow`, so rules such as "cannot book or cancel after the event starts" are tested without sleeping or depending on the real date.
- **Fresh in-memory SQLite per test.** `buildTestApp()` opens `:memory:` and builds the app, so every test starts from an empty, isolated database using the real schema and repositories.
- **Supertest against the real Express app.** API tests go through routing, auth middleware, validation, services, SQL and the error handler, and assert on status codes and response bodies.
- **Testing Library component tests.** Frontend specs render components in jsdom and drive them as a user would (`user-event`): Book disabled when sold out or started, the booking dialog's bounds and total, the filter bar's query, EventForm validation and My Bookings cancellation. The UI rules live in pure functions (`lib/eventRules.ts`) and are unit-tested on their own.

## My AI Usage

**Tool.** I used **Claude Code** (Anthropic's agentic coding CLI) running the **Claude Opus 5.5** model, throughout the whole project: reading the brief, planning the architecture, writing the failing tests first and then the implementations, building the React UI, debugging, and writing documentation, including this README.

**How it was used.**
- I chose to use AI heavily, set the requirements and priorities, and reviewed the results. Claude Code wrote the code and tests under that direction. I am responsible for everything in the repository.
- The backend was built feature by feature in red → green commits: Claude drafted the specs from the brief, I checked them against the business rules, then Claude wrote the implementation to make them pass.
- To speed up the frontend I asked for **parallel Claude Code sub-agents**. One built the auth pages, the events dashboard, EventCard, BookingDialog and the filters. The other built My Bookings, the admin dashboard, EventForm and AddSeatsDialog. Later, sub-agents also took the screenshots, wrote the test report and wrote this README.
- **Every commit** carries a `Co-authored-by: Claude Opus 5.5 <noreply@anthropic.com>` trailer, and the commit bodies say what the AI did.
- The complete, unedited chat history is in the [`prompts/`](prompts/) folder.

**Where it caught or fixed problems** (all visible in `git log`):
- The empty-update test showed that the create-time `description` default would wipe an event's description on a partial update, so the default is applied only on create.
- Adding a red test showed that an admin could move an existing event into the past through `PUT`. Updates now reject past start dates.
- Taking screenshots in a real browser showed that the booking modal was clipped inside the event card, because the card's hover CSS transform makes it the containing block for `position: fixed`. Modals now render through a portal into `document.body`.
- Design choices made up front: money is stored as integer paise to avoid floating-point errors, and seats are deducted with a guarded `UPDATE … WHERE seats_available >= ?` inside a transaction so they can never go negative.

**Reflection.**
- AI let me deliver a complete, well-tested full-stack app much faster than I could have alone.
- TDD kept the AI-generated code honest: every rule was pinned by a test before it was implemented, so I could trust the behaviour without reading every line first.
- The work shifts from typing to reading and verifying. Reviewing tests against the brief became the most important part of my job.
- Tests are not the whole story. Running the real app in a browser found the clipped-modal bug that the unit tests could not see.
- Because I did not write the code by hand, I have to understand it well enough to explain, defend and extend it in the interview. Reading the commit history and the tests is how I make sure of that.

## Possible improvements

- Refresh tokens and token revocation, instead of a single 7-day JWT kept in `localStorage`.
- Pagination (and server-side sorting) for event lists and bookings.
- An admin view of all bookings per event, with attendee lists.
- Soft-delete events and refund or notify affected bookings, instead of cascading deletes.
- End-to-end browser tests (e.g. Playwright) and a CI pipeline running all suites on every push.
- Deployment (single service via `WEB_DIST`) with a managed database and real secrets.
- Rate limiting on login and registration.

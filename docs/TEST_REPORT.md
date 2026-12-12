# Test Report

Event Ticket Booking: backend (Express + SQLite) and frontend (React).

- **Date:** 2026-12-12
- **Runner:** Vitest 5.1.2, Node v22.14.0, Windows 11
- **Coverage provider:** v8 (backend only; `src/server.ts` and `src/seed.ts` are excluded as entry-point scripts)

## Commands

```bash
cd backend  && npx vitest run --coverage   # API tests + coverage
cd frontend && npx vitest run              # UI tests
```

Add `--reporter=verbose` to either command to list every test name.

## Summary

| Package | Test files | Tests |
|---|---|---|
| backend | 8 passed (8) | 86 passed (86) |
| frontend | 7 passed (7) | 31 passed (31) |
| **total** | **15 passed** | **117 passed** |

## Backend coverage

Text reporter output (run with `skipFull: false` so fully covered files are listed too):

```text
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |      97 |    92.72 |   97.93 |   98.54 |                   
 src               |   90.47 |    83.33 |   91.66 |    92.5 |                   
  app.ts           |    92.3 |    66.66 |     100 |    92.3 | 59-60             
  clock.ts         |       0 |      100 |       0 |       0 | 6                 
 src/auth          |      95 |     87.5 |     100 |     100 |                   
  ...Middleware.ts |   92.85 |       90 |     100 |     100 | 37                
  authService.ts   |   92.85 |       80 |     100 |     100 | 71-80             
 src/db            |   93.33 |       50 |     100 |   93.33 |                   
  database.ts      |   93.33 |       50 |     100 |   93.33 | 51                
 src/events        |   99.13 |    96.42 |    97.5 |     100 |                   
  ...Repository.ts |   97.77 |       90 |    92.3 |     100 | 82,99             
-------------------|---------|----------|---------|---------|-------------------
-----------------------|---------|----------|---------|---------|-------------------
File                   | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-----------------------|---------|----------|---------|---------|-------------------
All files              |      97 |    92.72 |   97.93 |   98.54 |                   
 src                   |   90.47 |    83.33 |   91.66 |    92.5 |                   
  app.ts               |    92.3 |    66.66 |     100 |    92.3 | 59-60             
  clock.ts             |       0 |      100 |       0 |       0 | 6                 
  errors.ts            |     100 |      100 |     100 |     100 |                   
  validation.ts        |     100 |      100 |     100 |     100 |                   
 src/auth              |      95 |     87.5 |     100 |     100 |                   
  authMiddleware.ts    |   92.85 |       90 |     100 |     100 | 37                
  authRoutes.ts        |     100 |      100 |     100 |     100 |                   
  authService.ts       |   92.85 |       80 |     100 |     100 | 71-80             
  userRepository.ts    |     100 |      100 |     100 |     100 |                   
 src/bookings          |     100 |      100 |     100 |     100 |                   
  bookingRepository.ts |     100 |      100 |     100 |     100 |                   
  bookingRoutes.ts     |     100 |      100 |     100 |     100 |                   
  bookingService.ts    |     100 |      100 |     100 |     100 |                   
 src/db                |   93.33 |       50 |     100 |   93.33 |                   
  database.ts          |   93.33 |       50 |     100 |   93.33 | 51                
 src/events            |   99.13 |    96.42 |    97.5 |     100 |                   
  event.ts             |     100 |      100 |     100 |     100 |                   
  eventRepository.ts   |   97.77 |       90 |    92.3 |     100 | 82,99             
  eventRoutes.ts       |     100 |      100 |     100 |     100 |                   
  eventService.ts      |     100 |      100 |     100 |     100 |                   
-----------------------|---------|----------|---------|---------|-------------------
```

```text
=============================== Coverage summary ===============================
Statements   : 97% ( 292/301 )
Branches     : 92.72% ( 102/110 )
Functions    : 97.93% ( 95/97 )
Lines        : 98.54% ( 271/275 )
================================================================================
```

## Test cases

### Backend

#### `tests/app.test.ts` (4)

- cross-cutting API behaviour > returns 400 for a malformed JSON body
- cross-cutting API behaviour > returns a JSON 404 for unknown API routes
- cross-cutting API behaviour > exposes a health check
- event date rules on update > does not allow moving an event into the past

#### `tests/events.test.ts` (26)

- POST /api/events (admin only) > lets an admin create an event
- POST /api/events (admin only) > normalises the event code to upper case
- POST /api/events (admin only) > rejects a duplicate event code with 409 and a clear error
- POST /api/events (admin only) > forbids regular users (403)
- POST /api/events (admin only) > requires authentication (401)
- POST /api/events (admin only) > rejects unknown category with 400
- POST /api/events (admin only) > rejects negative price with 400
- POST /api/events (admin only) > rejects fractional seats with 400
- POST /api/events (admin only) > rejects negative seats with 400
- POST /api/events (admin only) > rejects bad date with 400
- POST /api/events (admin only) > rejects date in the past with 400
- POST /api/events (admin only) > rejects missing name with 400
- POST /api/events (admin only) > rejects missing venue with 400
- GET /api/events > lists only upcoming events, soonest first
- GET /api/events > requires authentication
- GET /api/events/:id > returns one event
- GET /api/events/:id > returns 404 for an unknown id
- PUT /api/events/:id (admin only) > updates the given fields and keeps the rest
- PUT /api/events/:id (admin only) > allows an event to keep its own code
- PUT /api/events/:id (admin only) > rejects changing the code to another event's code (409)
- PUT /api/events/:id (admin only) > validates the new values
- PUT /api/events/:id (admin only) > rejects an empty update
- PUT /api/events/:id (admin only) > returns 404 for an unknown event and 403 for non-admins
- DELETE /api/events/:id (admin only) > deletes the event
- DELETE /api/events/:id (admin only) > returns 404 for an unknown event and 403 for non-admins
- DELETE /api/events/:id (admin only) > rejects a malformed id with 400

#### `tests/auth.test.ts` (14)

- POST /api/auth/register > creates a user and returns a token without the password
- POST /api/auth/register > rejects a duplicate email with 409
- POST /api/auth/register > treats emails case-insensitively
- POST /api/auth/register > rejects invalid input 0
- POST /api/auth/register > rejects invalid input 1
- POST /api/auth/register > rejects invalid input 2
- POST /api/auth/register > never lets a user register themselves as admin
- POST /api/auth/login > returns a token for valid credentials
- POST /api/auth/login > rejects a wrong password with 401 and a generic message
- POST /api/auth/login > rejects an unknown email with the same generic message
- POST /api/auth/login > rejects a missing password with 400
- GET /api/auth/me (token check) > returns the current user for a valid bearer token
- GET /api/auth/me (token check) > rejects requests without a token
- GET /api/auth/me (token check) > rejects a tampered token

#### `tests/myBookings.test.ts` (3)

- GET /api/bookings/me > lists only the logged-in user's bookings, newest first, with event details
- GET /api/bookings/me > returns an empty list for a user with no bookings
- GET /api/bookings/me > requires authentication

#### `tests/eventSearch.test.ts` (12)

- GET /api/events/search > returns every upcoming event when no filter is given
- GET /api/events/search > matches name partially and case-insensitively
- GET /api/events/search > matches venue partially
- GET /api/events/search > filters by category
- GET /api/events/search > filters by date range (inclusive)
- GET /api/events/search > filters by price range (inclusive)
- GET /api/events/search > combines filters
- GET /api/events/search > includes past events only when the date range asks for them
- GET /api/events/search > rejects invalid filters 0 with 400
- GET /api/events/search > rejects invalid filters 1 with 400
- GET /api/events/search > rejects invalid filters 2 with 400
- GET /api/events/search > rejects invalid filters 3 with 400

#### `tests/addSeats.test.ts` (8)

- POST /api/events/:id/add-seats (admin only) > adds seats to an event
- POST /api/events/:id/add-seats (admin only) > re-opens a sold-out event for booking
- POST /api/events/:id/add-seats (admin only) > rejects an invalid seat count (0)
- POST /api/events/:id/add-seats (admin only) > rejects an invalid seat count (-5)
- POST /api/events/:id/add-seats (admin only) > rejects an invalid seat count (2.5)
- POST /api/events/:id/add-seats (admin only) > rejects an invalid seat count (many)
- POST /api/events/:id/add-seats (admin only) > forbids regular users
- POST /api/events/:id/add-seats (admin only) > returns 404 for an unknown event

#### `tests/booking.test.ts` (12)

- POST /api/events/:id/book > books tickets, stores the booking and reduces seats available
- POST /api/events/:id/book > allows booking every remaining seat
- POST /api/events/:id/book > rejects a zero ticket count and leaves seats unchanged
- POST /api/events/:id/book > rejects a negative ticket count and leaves seats unchanged
- POST /api/events/:id/book > rejects a fractional ticket count and leaves seats unchanged
- POST /api/events/:id/book > rejects a text ticket count and leaves seats unchanged
- POST /api/events/:id/book > rejects a missing ticket count and leaves seats unchanged
- POST /api/events/:id/book > rejects more tickets than seats available and leaves seats unchanged
- POST /api/events/:id/book > rejects booking a sold-out event
- POST /api/events/:id/book > rejects booking an event that has already started
- POST /api/events/:id/book > keeps the price paid even if the event price changes later
- POST /api/events/:id/book > returns 404 for an unknown event and 401 without a token

#### `tests/cancelBooking.test.ts` (7)

- POST /api/bookings/:id/cancel > cancels the booking and returns its tickets to the event
- POST /api/bookings/:id/cancel > keeps the cancelled booking in the history
- POST /api/bookings/:id/cancel > cannot be cancelled twice, and seats are only returned once
- POST /api/bookings/:id/cancel > only the user who made the booking can cancel it
- POST /api/bookings/:id/cancel > an admin cannot cancel somebody else’s booking either
- POST /api/bookings/:id/cancel > cannot be cancelled once the event has started
- POST /api/bookings/:id/cancel > returns 404 for an unknown booking

### Frontend

#### `src/lib/eventRules.test.ts` (9)

- bookingAvailability > is bookable when the event is upcoming and has seats
- bookingAvailability > is not bookable when sold out
- bookingAvailability > is not bookable once the event has started
- bookingAvailability > reports "started" before "sold out" when both apply
- canCancelBooking > allows cancelling a confirmed booking for an upcoming event
- canCancelBooking > does not allow cancelling twice
- canCancelBooking > does not allow cancelling after the event started
- formatPrice > formats rupees with Indian grouping
- formatPrice > shows free events as Free

#### `src/pages/MyBookingsPage.test.tsx` (4)

- MyBookingsPage > renders the user's bookings
- MyBookingsPage > shows Cancel only on bookings that can still be cancelled
- MyBookingsPage > asks for confirmation, then cancels the booking and refreshes
- MyBookingsPage > shows an empty state with a link to browse events

#### `src/components/ui.test.tsx` (3)

- Modal > renders an accessible dialog into document.body
- Modal > closes when Escape is pressed
- Modal > closes when the backdrop is clicked but not when the dialog is clicked

#### `src/components/EventCard.test.tsx` (4)

- EventCard > renders the event details
- EventCard > enables Book for an upcoming event with seats, and opens the booking dialog
- EventCard > disables Book and shows "Sold out" when no seats are left
- EventCard > disables Book and shows "Event started" for an event in the past

#### `src/components/EventForm.test.tsx` (5)

- EventForm > shows validation errors and does not submit an empty form
- EventForm > rejects a negative price, fractional seats and a past date
- EventForm > submits correctly typed values: numbers as numbers and startsAt as ISO
- EventForm > shows the server error when submitting fails
- EventForm > prefills every field when editing an event (date in local time)

#### `src/components/BookingDialog.test.tsx` (4)

- BookingDialog > starts at one ticket and updates the total when tickets increase
- BookingDialog > cannot go above seatsAvailable or below 1
- BookingDialog > books the chosen number of tickets and reports the booking
- BookingDialog > shows the API error when booking fails

#### `src/components/EventFilters.test.tsx` (2)

- EventFilters > submits only the filled-in filters, with dates as local start/end of day in ISO
- EventFilters > clears every field and searches with no filters on reset

# Sweety – Blood Glucose Tracker

Record up to 4 blood glucose readings a day and see daily, month-to-date and previous-month reports.
Stack: Node.js + Express, PostgreSQL (`pg`), React (Vite). Auth: bcrypt + JWT.

## Install
Requirements: Node 20+, PostgreSQL 14+ (or Docker).
```bash
npm --prefix server install
npm --prefix client install
```

## Database
Option A, Docker: docker compose up -d (creates DB sweety, user postgres, password postgres; exposed on localhost:5433).
Option B, local Postgres: `createdb sweety`.

Then configure the server:
```bash
cp .env.example server/.env     # edit DATABASE_URL / JWT_SECRET if needed
```
For Docker, use the following database URL in `server/.env`:

`DATABASE_URL=postgres://postgres:postgres@localhost:5433/sweety`

Tables are created automatically on server start and by the seed script (`server/schema.sql`, idempotent).

## Run
```bash
npm --prefix server run seed    # demo user: demo@sweety.app / Demo@1234 (+ ~45 days of readings)
npm --prefix server start       # API on http://localhost:4000
npm --prefix client run dev     # UI on http://localhost:5173 (proxies /api to the API)
```

## Tests
```bash
npm --prefix server test        # unit tests for validation, statistics and date ranges (no DB needed)
```

## API
| Method | Path | Notes |
|---|---|---|
| POST | /api/auth/register, /api/auth/login | returns `{ token, user }` |
| GET | /api/readings?date=YYYY-MM-DD | own readings only (date optional) |
| POST / PUT / DELETE | /api/readings[/:id] | validated, errors return `{ error }` with 422 |
| GET | /api/reports?date=YYYY-MM-DD | daily, monthToDate, previousMonth |

## Notes
**Assumptions**
- Dates are plain `YYYY-MM-DD` strings end to end, so there are no timezone shifts when storing or reporting.
- "Future" is checked against the server's UTC date; the browser limits the date picker to its local today.
- "Previous month" is relative to the selected date, as in the assignment example.
- Validation order: value → date → slot → duplicate slot → max 4. Editing a reading ignores that reading itself in the duplicate and max-4 checks.
- Passwords must be 8+ characters. JWTs last 7 days and are kept in localStorage (simple, but not XSS-proof).
- Emails are stored lower-case.
- Rules are enforced twice: in the API (messages above) and by DB constraints (unique slot per day, 40–600 range).

**With more time**
- Integration tests for the API (supertest + a test database) and React Testing Library tests for the form.
- Charts, pagination, httpOnly-cookie auth, rate limiting on login, migrations (e.g. node-pg-migrate).
- Per-user timezone support.

## Demo Video

Watch the application demonstration:

[Watch Sweety Demo Video](https://github.com/Hrithikdoi/sweety-blood-glucose-tracker/blob/main/demo.mp4)

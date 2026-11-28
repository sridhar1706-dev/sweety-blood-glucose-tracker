# Sweety – Blood Glucose Tracker

Sweety is a full-stack blood glucose tracking application with a secure REST API and a responsive React health dashboard. Users can authenticate, manage daily readings, review history, and explore daily, month-to-date, and previous-month reports.

## Frontend status

The React client includes:

- Responsive desktop sidebar and mobile navigation
- Registration, login, logout, route protection, and session restoration
- Daily summary cards and a time-slot glucose chart
- Reading creation, editing, deletion, filtering, and backend pagination
- Daily, month-to-date, and previous-month report views
- Loading, validation, API error, and honest empty states
- Accessible forms, dialogs, controls, and reduced-motion support
- Automated validation, session, and component tests

## AI health companion

The backend now includes a secure, mock-first foundation for future AI health companion features. It provides provider abstraction, deterministic safety precedence, authenticated user-scoped context, optional conversation persistence, AI-only rate limits, durable daily quotas, normalized responses, and a non-calling OpenAI placeholder.

The completed mock-first AI experience includes persistent Health Chat, deterministic Glucose Analyzer statistics, explanations of existing reports, general Nutrition Guide education, and a supportive Lifestyle Coach. The responsive client exposes each feature with explicit simulated-provider and safety notices. No paid AI service or API key is required, and real external-provider calls remain intentionally unavailable.

See [complete AI companion documentation](Sweety-Server/docs/AI_COMPANION.md), [AI foundation architecture](Sweety-Server/docs/AI_FOUNDATION.md), [AI Health Chat documentation](Sweety-Server/docs/AI_HEALTH_CHAT.md), and the [public deployment checklist](Sweety-Server/docs/DEPLOYMENT_CHECKLIST.md).

## Backend status

The backend currently supports:

- User registration and login
- bcrypt password hashing
- Signed JWT access tokens
- Database-backed sessions and real logout revocation
- Authenticated user profiles
- Glucose reading creation, retrieval, filtering, pagination, update, and deletion
- User ownership enforcement for every reading operation
- Daily, month-to-date, and previous-calendar-month reports
- PostgreSQL constraints for critical business rules
- Database migrations and idempotent demo seed data
- A database-aware health endpoint
- Automated integration tests against PostgreSQL

## Technology

- Node.js 20 or newer
- Express 5
- PostgreSQL 16
- `pg` with parameterized SQL
- JSON Web Tokens using HS256
- bcrypt
- Zod request validation
- Helmet and CORS
- Node.js test runner and Supertest

## Architecture

The API uses a small layered architecture suitable for a three-day assignment.

```text
HTTP request
  -> route
  -> authentication and validation middleware
  -> controller
  -> service
  -> parameterized PostgreSQL query
  -> centralized response or error handler
```

Responsibilities are separated as follows:

- **Routes** define endpoint paths and middleware order.
- **Controllers** translate HTTP requests and service results.
- **Services** implement business rules and database operations.
- **Middleware** handles JWT authentication, validation, 404s, and errors.
- **Validation** defines accepted request bodies, parameters, and queries.
- **Database migrations** create constraints, indexes, triggers, and tables.
- **Utilities** provide JWT, error, and calendar-date helpers.
- **Tests** exercise the API through its normal HTTP entry points.

## Folder structure

```text
sweety-blood-glucose-tracker/
├── README.md
├── Sweety-Client/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── routes/
│   │   ├── types/
│   │   └── validation/
│   ├── .env.example
│   └── package.json
└── Sweety-Server/
    ├── .env.example
    ├── package.json
    ├── package-lock.json
    ├── scripts/
    │   ├── migrate.js
    │   └── seed.js
    ├── src/
    │   ├── config/
    │   ├── controllers/
    │   ├── db/migrations/
    │   ├── middleware/
    │   ├── routes/
    │   ├── services/
    │   ├── utils/
    │   ├── validation/
    │   ├── app.js
    │   └── server.js
    └── tests/
```

## Frontend setup

Start the backend first, then open a second terminal:

```bash
cd Sweety-Client
cp .env.example .env
npm install
npm run dev
```

On Windows PowerShell, use `Copy-Item .env.example .env`. The client opens at `http://localhost:5173` and connects to `http://localhost:3000/api` by default. Set `VITE_API_BASE_URL` in the frontend `.env` when the API uses another address.

Frontend verification commands:

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## PostgreSQL schema

### `users`

Stores a user name, normalized unique email, bcrypt password hash, and timestamps. Password hashes are never returned by the API.

### `auth_sessions`

Stores the user, SHA-256 hash of the JWT ID, expiration, creation time, and revocation time. Every protected request checks this table, so logout immediately invalidates the token even if its JWT signature and expiry remain valid.

### `readings`

Stores a user-owned calendar date, supported time slot, glucose value, and timestamps.

The database enforces:

- Primary and foreign keys
- Cascading cleanup of sessions and readings when a user is deleted
- Unique normalized email addresses
- Glucose values from 40 through 600 mg/dL
- Four supported time slots
- One reading per user, date, and time slot
- A maximum of four readings per user and date
- Rejection of future reading dates
- Automatic `updated_at` changes
- Indexes for user/date queries and active sessions

## Local setup

### 1. Create the PostgreSQL database

Using a locally installed PostgreSQL server:

```bash
psql -U postgres -c "CREATE DATABASE sweety;"
```

An equivalent Docker database can be started with:

```bash
docker run --name sweety-postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=sweety \
  -p 5432:5432 \
  -d postgres:16-alpine
```

### 2. Configure environment variables

From `Sweety-Server`, copy the example file.

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

macOS or Linux:

```bash
cp .env.example .env
```

Replace `JWT_SECRET` with a random value containing at least 32 bytes. The `.env` file is ignored by Git.

| Variable | Purpose | Example |
| --- | --- | --- |
| `NODE_ENV` | Runtime mode | `development` |
| `PORT` | HTTP port | `3000` |
| `CORS_ORIGIN` | Comma-separated allowed origins | `http://localhost:5173` |
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://postgres:postgres@localhost:5432/sweety` |
| `DB_SSL` | Enable verified PostgreSQL TLS | `false` |
| `JWT_SECRET` | HS256 signing secret, minimum 32 bytes | Random secret |
| `JWT_EXPIRES_IN` | Token lifetime using `s`, `m`, `h`, or `d` | `1h` |
| `BCRYPT_ROUNDS` | bcrypt work factor from 4 through 15 | `12` |

### 3. Install dependencies

```bash
cd Sweety-Server
npm install
```

### 4. Apply database migrations

```bash
npm run db:migrate
```

The migration runner is transactional, repeatable, and protected by a PostgreSQL advisory lock.

### 5. Start the backend

Development mode with Node.js watch mode:

```bash
npm run dev
```

Standard mode:

```bash
npm start
```

The server verifies PostgreSQL connectivity before listening. The default base URL is `http://localhost:3000/api`.

## Seed data

Run migrations first, then execute:

```bash
npm run db:seed
```

The seed is idempotent. Running it again updates only the known demo account and its sample readings without creating duplicates.

Demo credentials:

```text
Email: demo@sweety.local
Password: SweetyDemo123!
```

These credentials are development-only example data.

## Automated tests

Create a separate PostgreSQL database when possible, set `DATABASE_URL` to it, apply the migration, and run:

```bash
npm run db:migrate
npm test
```

The current backend suite contains 90 passing tests. It covers authentication, revocation, readings, reports, API boundaries, all AI feature APIs, provider failures and timeouts, chat lifecycle and pagination, retry idempotency, deterministic analytics, context relevance and isolation, safety precedence, persistence, and AI usage controls.

Tests use a reduced bcrypt work factor through their test environment setup. Production retains the configured value.

## API response conventions

Successful responses use a top-level `data` property.

```json
{
  "data": {
    "user": {
      "id": 1,
      "name": "Demo User",
      "email": "demo@example.com"
    }
  }
}
```

Errors use a consistent `error` object.

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": [
      {
        "field": "email",
        "message": "Email must be a valid email address"
      }
    ]
  }
}
```

Common status codes include:

- `200` for successful reads and updates
- `201` for created resources
- `204` for logout and deletion
- `400` for invalid input
- `401` for missing, invalid, expired, or revoked authentication
- `404` for missing routes or user-owned resources
- `409` for duplicate email addresses or readings
- `413` for request bodies larger than 100 KB
- `503` when the health check cannot reach PostgreSQL

## Authentication APIs

### Register

`POST /api/auth/register`

```json
{
  "name": "Demo User",
  "email": "demo@example.com",
  "password": "demo-password"
}
```

Successful response:

```json
{
  "data": {
    "user": {
      "id": "1",
      "name": "Demo User",
      "email": "demo@example.com",
      "created_at": "2026-11-28T10:00:00.000Z",
      "updated_at": "2026-11-28T10:00:00.000Z"
    }
  }
}
```

Registration names must contain 2 through 100 characters. Emails are trimmed, lowercased, and limited to 255 characters. Passwords must contain at least 8 characters and no more than bcrypt's 72-byte limit.

### Login

`POST /api/auth/login`

```json
{
  "email": "demo@example.com",
  "password": "demo-password"
}
```

Successful response:

```json
{
  "data": {
    "user": {
      "id": "1",
      "name": "Demo User",
      "email": "demo@example.com"
    },
    "token": "eyJ...",
    "expiresAt": "2026-11-28T11:00:00.000Z"
  }
}
```

Use the token on protected endpoints:

```http
Authorization: Bearer eyJ...
```

### Current user

`GET /api/auth/me`

Requires a Bearer token and returns the authenticated user.

### Logout

`POST /api/auth/logout`

Requires a Bearer token and returns `204 No Content`. The matching session row is marked revoked. Reusing that JWT returns `401 INVALID_TOKEN`.

## Reading APIs

All reading endpoints require authentication and scope queries by the authenticated user.

Supported time slots are:

- `Morning (fasting)`
- `After breakfast`
- `After lunch`
- `After dinner`

### Create a reading

`POST /api/readings`

```json
{
  "readingDate": "2026-11-28",
  "timeSlot": "Morning (fasting)",
  "glucoseValue": 96
}
```

Glucose values must be whole numbers from 40 through 600. Dates use `YYYY-MM-DD` and cannot be in the future.

### List readings

`GET /api/readings`

Optional query parameters:

| Parameter | Default | Rules |
| --- | --- | --- |
| `date` | All dates | Valid `YYYY-MM-DD` date |
| `page` | `1` | Positive integer |
| `limit` | `20` | Integer from 1 through 100 |

Example:

```http
GET /api/readings?date=2026-11-28&page=1&limit=20
```

Readings are sorted by newest date first and then by clinical slot order. The response includes `page`, `limit`, `total`, and `totalPages`.

### Get one reading

`GET /api/readings/:id`

Returns `404 READING_NOT_FOUND` when the reading does not exist or belongs to another user.

### Update a reading

`PUT /api/readings/:id`

PUT performs a complete replacement of the three editable values.

```json
{
  "readingDate": "2026-11-28",
  "timeSlot": "After breakfast",
  "glucoseValue": 128
}
```

The duplicate, date, slot, range, and ownership rules are reapplied.

### Delete a reading

`DELETE /api/readings/:id`

Returns `204 No Content`. A user cannot delete another user's reading.

## Report APIs

All report queries require authentication and include only the authenticated user's readings.

### Daily report

`GET /api/reports/daily?date=YYYY-MM-DD`

Returns summary statistics and readings ordered by time slot.

```json
{
  "data": {
    "date": "2026-11-28",
    "summary": {
      "highest": 140,
      "lowest": 90,
      "average": 116.3,
      "total": 4
    },
    "readings": []
  }
}
```

### Month-to-date report

`GET /api/reports/month-to-date?date=YYYY-MM-DD`

Calculates from the first day of the selected month through the selected date, inclusive.

### Previous-month report

`GET /api/reports/monthly?date=YYYY-MM-DD`

Calculates the complete previous calendar month relative to the provided date. January correctly resolves to December of the previous year.

Monthly report response shape:

```json
{
  "data": {
    "period": {
      "startDate": "2026-10-01",
      "endDate": "2026-10-31"
    },
    "summary": {
      "highest": 151,
      "lowest": 75,
      "average": 108.7,
      "total": 3
    }
  }
}
```

When a report contains no readings, `highest`, `lowest`, and `average` are `null`, while `total` is `0`. Averages are rounded to one decimal place by PostgreSQL.

## Health API

`GET /api/health`

The health endpoint is public and performs a real PostgreSQL query.

```json
{
  "data": {
    "status": "ok",
    "service": "sweety-api",
    "database": "connected",
    "checkedAt": "2026-11-28T10:00:00.000Z",
    "uptimeSeconds": 42
  }
}
```

## Postman or Bruno manual verification

Create an environment with these variables:

```text
baseUrl=http://localhost:3000/api
token=
date=2026-11-28
readingId=
```

Run requests in this order:

1. Send `POST {{baseUrl}}/auth/register` with a unique email.
2. Send `POST {{baseUrl}}/auth/login` and copy `data.token` into `token`.
3. Add `Authorization: Bearer {{token}}` to protected requests.
4. Send `GET {{baseUrl}}/auth/me`.
5. Create readings using `POST {{baseUrl}}/readings` and save a returned ID.
6. Verify list, date filter, pagination, get-by-ID, update, and delete endpoints.
7. Verify all three report endpoints with dates that contain known readings.
8. Send `POST {{baseUrl}}/auth/logout`.
9. Repeat `GET {{baseUrl}}/auth/me` with the revoked token and expect `401`.

Postman test snippet for capturing the login token:

```javascript
const body = pm.response.json();
pm.environment.set('token', body.data.token);
```

The same variables can be created in a Bruno environment. Use a response script to set `token` from `res.body.data.token`, or paste it into the environment after login.

## Security notes

- Passwords are hashed with configurable bcrypt work factors.
- JWT signing requires a secret of at least 32 bytes.
- JWT verification restricts the algorithm, issuer, and audience.
- Bearer tokens include random JWT IDs.
- Only token ID hashes are stored in PostgreSQL.
- Protected requests require an unexpired and unrevoked session.
- SQL values are passed through PostgreSQL parameters.
- Ownership is part of every reading query, update, and delete condition.
- Helmet supplies baseline HTTP security headers.
- CORS origins come from configuration.
- Request bodies are limited to 100 KB.
- Internal errors and password hashes are not exposed.

## Assumptions

- Glucose values are whole-number mg/dL readings.
- A user can record one value for each of four fixed slots per calendar day.
- API dates are timezone-free `YYYY-MM-DD` calendar dates.
- PostgreSQL is the final authority for future-date and uniqueness rules.
- `PUT` requires all editable reading fields.
- PostgreSQL `BIGINT` IDs are represented as strings in JSON.
- Access tokens are checked against PostgreSQL on every protected request to support immediate revocation.

## Future improvements

- Refresh-token rotation and device/session management
- Login rate limiting and account lockout policy
- Email verification and password-reset flow
- OpenAPI generation and hosted API documentation
- Structured production logging and metrics
- Containerized application deployment and CI workflows
- Clinically reviewed AI safety rules and response templates
- Shared multi-instance AI rate limiting
- Reviewed real-provider integration after privacy, security, and vendor assessment

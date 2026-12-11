# pesa-fahamu

**An AI personal finance tracker for Kenyans.** Log what you spend, let Claude sort it into categories, and see where your money goes with charts, budgets, a month-end forecast, AI-written insights and a "Month Wrapped" summary.

**Live app:** https://pesa-fahamu-six.vercel.app
**No account needed:** click **Try Live Demo (Sample Data)** on the login page to explore with sample Kenyan data (stored only in your browser).

---

## Table of contents

1. [Overview](#1-overview)
2. [Tech stack](#2-tech-stack)
3. [Features](#3-features)
4. [API endpoints](#4-api-endpoints)
5. [Project structure](#5-project-structure)
6. [Setup instructions](#6-setup-instructions)
7. [How to test](#7-how-to-test)
8. [Security notes](#8-security-notes)
9. [Known limitations](#9-known-limitations)

---

## 1. Overview

Many Kenyans track spending in notebooks or spreadsheets and never see the bigger picture. pesa-fahamu ("understand money" in Swahili/English) lets a user:

1. Sign up and add an expense in a few seconds (description, amount, date).
2. Have the category (Food, Transport, Rent, Airtime/Data, Bills and so on) chosen automatically by AI, and correct it if it is wrong.
3. See spending by category and by month, set budgets, and get a projected month-end total.
4. Read AI-written patterns, tips and a monthly summary based on their own numbers.

**Design principle:** the code does the math, the AI does the language. Totals, budgets and forecasts are calculated in the API; Claude only picks a category or writes text from aggregated figures.

Companion documents: [PLANNING.md](PLANNING.md) (scope and decisions) and [ARCHITECTURE.md](ARCHITECTURE.md) (system design).

## 2. Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite 8, Tailwind CSS 4, react-router-dom 7, Recharts 3, lucide-react |
| Backend | Node.js (ES modules), Express 5, Zod 4, jsonwebtoken, bcryptjs, helmet, cors, express-rate-limit |
| Database | PostgreSQL (Supabase) with Prisma 6 |
| AI | Anthropic API (Claude Haiku) for categorization, advice and summaries |
| Hosting | Vercel (frontend), Railway (backend), Supabase (database) |

## 3. Features

**Accounts**
- Sign up and log in with email and password (JWT).
- Protected pages; an expired or invalid session sends you back to login.

**Expenses**
- Add an expense from the Expenses page or the dashboard's one-line **Quick add**.
- Leave the category on "Auto" and the AI chooses it (shown with an "AI" badge); pick one yourself to skip the AI.
- Change an expense's category or delete it; filter by category and page through the list.
- If the AI is slow, down, or answers badly, the expense is still saved (as "Other").

**Dashboard**
- Spending by category (donut chart) and the last 6 months (bar chart).
- Projected month-end total based on your daily average so far.
- **Budget Watch** (the five budgets closest to their limit) and **Recent Expenses**.
- A month picker to look back at earlier months.

**Budgets**
- One budget per category per month, with a progress bar and an ok / warning (80% or more) / over status. Status is shown in words and icons as well as colour.

**AI Insights**
- Spending patterns and budgeting tips written from your monthly totals (never your expense descriptions).
- A saved AI-written monthly summary on the Wrapped page, with Regenerate and a notice when your spending has changed since it was written.

**Month Wrapped**
- A short story-style walkthrough of any month: total spent and change versus last month, top category, biggest expense and how many budgets you kept. Navigate with the buttons or the arrow keys.

**Demo mode**
- "Try Live Demo" runs the whole app on sample data without contacting the server. Edits are kept in your browser, and **Reset sample data** restores them.

## 4. API endpoints

All routes are under `/api` and return JSON in one of two shapes:

```json
{ "success": true,  "data": { } }
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "..." } }
```

Error codes: `VALIDATION_ERROR` (400), `UNAUTHORIZED` (401), `NOT_FOUND` (404), `CONFLICT` (409), `RATE_LIMITED` (429), `AI_UNAVAILABLE` (503), `INTERNAL_ERROR` (500).

Routes marked **Auth** need the header `Authorization: Bearer <token>`.

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/health` | no | Liveness check |
| POST | `/auth/signup` | no | Create an account. Body: `name`, `email`, `password` (8 to 72 characters). Returns `token` and `user`. 409 if the email is taken |
| POST | `/auth/login` | no | Log in. Body: `email`, `password`. Returns `token` and `user` |
| GET | `/auth/me` | yes | The logged-in user |
| GET | `/categories` | yes | The 10 fixed categories |
| GET | `/expenses` | yes | List expenses. Query: `categoryId`, `from`, `to` (`YYYY-MM-DD`, inclusive), `page`, `pageSize` (max 100). Newest first |
| POST | `/expenses` | yes | Create. Body: `description`, `amountKes`, `date`, optional `categoryId` (omit it and the AI chooses) |
| GET | `/expenses/:id` | yes | One expense |
| PATCH | `/expenses/:id` | yes | Update one or more fields (changing the category turns off the AI badge) |
| DELETE | `/expenses/:id` | yes | Soft delete |
| GET | `/budgets?month=YYYY-MM` | yes | Budgets for a month with `spentKes`, `remainingKes`, `percentUsed` and `status` |
| PUT | `/budgets` | yes | Set or replace a budget. Body: `categoryId`, `month`, `limitKes` |
| DELETE | `/budgets/:id` | yes | Remove a budget |
| GET | `/analytics/breakdown?month=` | yes | Total and share per category |
| GET | `/analytics/trend?months=6` | yes | Monthly totals (1 to 12 months) |
| GET | `/analytics/forecast?month=` | yes | Spent so far and projected month-end total |
| POST | `/ai/advice` | yes | Body: `month`. Returns `patterns`, `tips` and `metrics` |
| POST | `/ai/summary` | yes | Body: `month`, optional `force`. Returns the saved AI summary, or writes a new one |
| GET | `/ai/summary/:month` | yes | The saved summary (404 if none yet) |

Money is in KES. Dates are `YYYY-MM-DD` and months are `YYYY-MM` (Africa/Nairobi time).

## 5. Project structure

```text
pesa-fahamu/
├── PLANNING.md                 Scope, user stories, decisions
├── ARCHITECTURE.md             System design, schema, API, deployment
├── client/                     React app (Vercel)
│   ├── vercel.json             Sends every route to index.html (refresh-safe routing)
│   └── src/
│       ├── pages/              Login, Signup, Dashboard, Expenses, Budgets, Insights, Wrapped
│       ├── components/
│       │   ├── auth/ layout/ ui/
│       │   ├── dashboard/      QuickAddExpense, BudgetWatch, RecentExpenses
│       │   ├── expenses/ budgets/ charts/ wrapped/
│       ├── services/           api.js (fetch wrapper) + one file per resource, demoApi.js
│       ├── context/            AuthContext
│       ├── hooks/              useFetch
│       ├── data/               demoData.js (sample data)
│       └── utils/              currency, dates, category colours
└── server/                     Express API (Railway)
    ├── prisma/                 schema.prisma, migrations/, seed.js
    └── src/
        ├── config/             env, database (Prisma), ai (Anthropic client)
        ├── middleware/         auth, validate, rateLimit, errorHandler
        ├── routes/             URL definitions
        ├── controllers/        Read the request, call a service, send the response
        ├── services/           Business logic and database queries (aiService is the only file that calls Anthropic)
        ├── prompts/            categorize, advice, summary
        ├── schemas/            Zod validation schemas
        ├── utils/              AppError, apiResponse, serialize, dates
        ├── app.js              Express app
        └── server.js           Starts the server
```

## 6. Setup instructions

**You need:** Node.js 20 or newer, a PostgreSQL database (a free [Supabase](https://supabase.com) project works) and an [Anthropic API key](https://console.anthropic.com).

### 1. Clone and install

```bash
git clone https://github.com/ro550/pesa-fahamu.git
cd pesa-fahamu

cd server && npm install && cd ..
cd client && npm install && cd ..
```

### 2. Configure the backend

```bash
cd server
cp .env.example .env
```

Edit `server/.env`:

| Variable | Required | Notes |
|---|---|---|
| `DATABASE_URL` | yes | PostgreSQL connection string. For Supabase use the **session pooler** (port 5432). Keep `?connection_limit=5` at the end |
| `JWT_SECRET` | yes | A long random string (32+ characters). Generate one with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `ANTHROPIC_API_KEY` | yes | Your Anthropic key. Server only, never sent to the browser |
| `CLIENT_URL` | yes | The frontend's exact origin, used for CORS. Locally `http://localhost:5173` |
| `JWT_EXPIRES_IN` | no | Token lifetime. Use `1d` |
| `AI_MODEL_FAST` | no | Model for all AI calls. Default `claude-haiku-4-5` |
| `AI_RATE_LIMIT_PER_HOUR` | no | AI calls per user per hour. Default `30` |
| `PORT` | no | Default `4000` |

The server refuses to start if a required variable is missing.

### 3. Prepare the database

```bash
cd server
npx prisma generate
npx prisma migrate deploy     # creates the tables
npm run seed                  # adds the 10 categories (safe to run again)
```

### 4. Run the backend

```bash
npm run dev                   # http://localhost:4000
```

Check it: open `http://localhost:4000/api/health`. It should return `{"success":true,"data":{"status":"ok"}}`.

### 5. Configure and run the frontend

```bash
cd client
cp .env.example .env          # VITE_API_URL=http://localhost:4000/api
npm run dev                   # http://localhost:5173
```

`VITE_API_URL` is baked into the app when it is built, and anyone can read it, so never put a secret there. In production, set it to your backend's URL ending in `/api` and **redeploy** after changing it.

### Deploying

| Part | Host | Settings |
|---|---|---|
| Frontend | Vercel | Root directory `client`. Environment variable `VITE_API_URL` = `https://<your-backend>/api` |
| Backend | Railway | Root directory `server`. Build `npm run build` (runs `prisma generate`), start `npm start`. Set all the variables above, with `CLIENT_URL` = your Vercel URL (no trailing slash) |
| Database | Supabase | Run the migration and seed once from your machine against the production `DATABASE_URL` |

## 7. How to test

There is no automated test suite yet (see [Known limitations](#9-known-limitations)). The app is checked by hand using the steps below.

### Quickest check: demo mode

Open the app, click **Try Live Demo**, then: add an expense with the category on "Auto", set and remove a budget, open Insights and Wrapped, press **Generate AI Summary**, and finally **Reset sample data**. This tests the whole interface without a server.

### Test the API with curl

With the backend running (use your deployed URL instead of `localhost:4000` to test production):

```bash
BASE=http://localhost:4000/api

# 1. Health
curl -s $BASE/health

# 2. Sign up (the response contains a token)
curl -s -X POST $BASE/auth/signup -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@example.com","password":"password123"}'

# 3. Put the token in a variable
TOKEN="paste-the-token-here"

# 4. Add an expense WITHOUT a category (the AI categorizes it)
curl -s -X POST $BASE/expenses -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"description":"Lunch at Java","amountKes":350,"date":"2026-12-10"}'

# 5. List, then set a budget and read the numbers
curl -s "$BASE/expenses?page=1&pageSize=10" -H "Authorization: Bearer $TOKEN"
curl -s -X PUT $BASE/budgets -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"categoryId":1,"month":"2026-12","limitKes":8000}'
curl -s "$BASE/budgets?month=2026-12" -H "Authorization: Bearer $TOKEN"
curl -s "$BASE/analytics/breakdown?month=2026-12" -H "Authorization: Bearer $TOKEN"
curl -s "$BASE/analytics/forecast?month=2026-12" -H "Authorization: Bearer $TOKEN"

# 6. AI advice and summary
curl -s -X POST $BASE/ai/advice -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"month":"2026-12"}'
curl -s -X POST $BASE/ai/summary -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"month":"2026-12"}'
```

(A tool such as Thunder Client or Postman works the same way: add the header `Authorization: Bearer <token>`.)

### What to check

| Test | Expected result |
|---|---|
| Sign up with an email that already exists | 409 `CONFLICT` |
| Sign up with a short password, or a negative or zero amount | 400 `VALIDATION_ERROR` |
| Any protected route without a token | 401 `UNAUTHORIZED` |
| Sign up a second user and request the first user's `/expenses/:id` or `DELETE /budgets/:id` | 404 (data is never shared between users) |
| Delete an expense, then list expenses | It no longer appears (soft delete) |
| Change an AI-categorized expense's category | `aiCategorized` becomes `false` |
| Set the same budget twice | One budget, with the new limit |
| Temporarily set a wrong `ANTHROPIC_API_KEY`, then add an expense without a category | Still saved, category "Other", `aiCategorized: false` |
| 11 wrong logins from one IP within 15 minutes | 429 `RATE_LIMITED` |
| Request analytics or AI insights for a future month | 400 |

### Frontend checks

```bash
cd client
npm run build     # must finish without errors
npm run lint      # ESLint
```

## 8. Security notes

**Authentication and passwords**
- Passwords are hashed with bcrypt (cost 10) and are never returned by any endpoint.
- Login compares against a dummy hash when the email is unknown, so response time and error messages do not reveal which emails are registered.
- A JWT is signed with `JWT_SECRET`, expires after one day (`JWT_EXPIRES_IN`) and holds only the user's id, with no email, name or other personal data.
- The token is sent in the `Authorization: Bearer` header (the frontend and API are on different domains). It is stored in `localStorage`, so the app avoids `dangerouslySetInnerHTML` and relies on React's default escaping to reduce XSS risk. On a 401 the app clears the token and returns to login.

**Data isolation**
- Every query is scoped to the user id from the token. A resource that belongs to someone else returns 404, not 403, so its existence is not revealed.
- Expenses are soft-deleted, and every expense query filters out deleted rows.

**Input and abuse protection**
- All request bodies, query strings and route parameters are validated with Zod. Bad input returns 400.
- JSON bodies are limited to 10 KB.
- Rate limits: failed login or signup attempts per IP (10 per 15 minutes), AI-categorized expenses per user per hour, and AI advice and summary generation per user per hour (default 30, set by `AI_RATE_LIMIT_PER_HOUR`).
- `helmet` sets secure HTTP headers. CORS allows only `CLIENT_URL`. `trust proxy` is enabled so rate limits see the real client IP behind the host's proxy.
- A central error handler returns a consistent error format and no stack traces.

**AI safety**
- The Anthropic key lives only on the server.
- Expense descriptions are treated as untrusted text. They are passed to the model as data, the answer must exactly match one of the ten categories, and anything else becomes "Other". Model output can never do anything other than choose a category.
- Advice and summaries are built from aggregated totals and category names only. Individual expense descriptions are never sent for them.
- AI calls have a timeout and one retry, and saving an expense never depends on the AI.
- The AI is informational and not professional financial advice.

**Secrets and data**
- `.env` files are git-ignored; only `.env.example` files with placeholder values are committed.
- Money is stored as `Decimal(12,2)`, not floating point.
- Demo mode keeps its sample data in the browser and never contacts the server.
- Set a monthly spend limit for your Anthropic key in the Anthropic console.

## 9. Known limitations

- No automated tests yet.
- The session token is kept in `localStorage`, and there is no refresh token or server-side logout.
- No password reset and no account deletion yet.
- AI advice is generated on every visit to the Insights page (it is rate limited per user, but not saved).
- Expenses are categorized one at a time. Free-text entry ("lunch 350 at Java") and M-Pesa statement import are not built.
- Demo mode uses simple keywords and templates instead of the AI.
- Month Wrapped's "biggest expense" looks at the month's first 100 expenses.
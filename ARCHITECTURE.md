# ARCHITECTURE.md: pesa-fahamu (AI Personal Finance Tracker)

Companion to PLANNING.md. This document is the source of truth for the system design, schema, API, file structure, environment variables and deployment. It describes what is **built**; features that are not built yet are marked *planned*.

---

## 1. System Architecture

```text
                         +----------------------+
                         |        Vercel        |
                         |   (React + Vite SPA) |
                         |  Recharts, Tailwind  |
                         +----------+-----------+
                                    |
                      HTTPS, JSON, Authorization: Bearer <JWT>
                                    |
                         +----------v-----------+
                         |       Railway        |
                         |    (Express API)     |
                         |                      |
                         |  /api/auth/*         |
                         |  /api/expenses/*     |
                         |  /api/categories     |
                         |  /api/budgets/*      |
                         |  /api/analytics/*    |
                         |  /api/ai/*           |
                         |  /api/health         |
                         +-----+----------+-----+
                               |          |
                  Prisma (TCP) |          | HTTPS (server-side only)
                               |          |
                +--------------v--+   +---v-----------------+
                |    Supabase     |   |    Anthropic API    |
                |  (PostgreSQL)   |   |  (Claude Haiku)     |
                |                 |   |                     |
                | User, Expense,  |   | - Categorize        |
                | Category,       |   |   expenses          |
                | Budget,         |   | - Advice & monthly  |
                | MonthlySummary  |   |   summaries         |
                +-----------------+   +---------------------+
```

| Question | Answer |
|---|---|
| Components | React SPA, Express API, PostgreSQL, Anthropic API |
| Communication | Browser to API over HTTPS/JSON; API to database via Prisma; API to Anthropic over HTTPS |
| Hosting | Vercel (frontend), Railway (backend), Supabase (database, session pooler, port 5432) |
| Data flow | The frontend only ever talks to the Express API. The API talks to the database and Anthropic. The browser never sees the Anthropic key or the database. |
| Demo mode | "Try Live Demo" bypasses the API entirely: `services/demoApi.js` answers the same requests from sample data kept in the browser. |

### Key design decisions

1. **Auth uses a JWT sent in the `Authorization: Bearer` header** (not cookies). The frontend and API are on different domains, so cross-site cookies are unreliable. Trade-off: a token in `localStorage` is exposed if the site has an XSS bug, so: 1 day expiry, React's default escaping, no `dangerouslySetInnerHTML`. The token holds only `{ userId }`.
2. **The math happens in code, the AI only interprets.** Totals, budgets and forecasts are computed in the API. The AI only classifies expenses (and, later, narrates aggregated numbers).
3. **AI never blocks core features.** Adding an expense works even if Anthropic is down (saved as "Other", `aiCategorized = false`).
4. **Every query is scoped to the user from the token.** Another user's resource returns 404.
5. **Money and dates.** Money is `Decimal(12,2)` in the database and a number in JSON. An expense `date` is a calendar day stored at midnight UTC and returned as `"YYYY-MM-DD"`. Months are `"YYYY-MM"`, computed in Africa/Nairobi.
6. **One database URL.** Only `DATABASE_URL` (the Supabase session pooler) is used, for both the app and migrations. No `directUrl`.

### Example flow: add an expense (quick add or Expenses page)

```text
1. User types "Lunch at Java", 350 (category left on "Auto")
2. React  -> POST /api/expenses { description, amountKes, date }
3. API    -> validates with Zod; aiLimiter checks the per-user hourly limit
4. API    -> Anthropic (Claude Haiku): description + amount + category list -> one category name
5. API    -> validates the answer against the list; invalid or failed -> "Other", aiCategorized = false
6. API    -> saves with Prisma (scoped to req.user.id) -> returns { expense }
7. React  shows "Saved under Food (chosen by AI)" and refreshes the dashboard cards

If the user picks a category, step 4 is skipped and the AI rate limit is not used.
```

---

## 2. Database Schema (Prisma)

```prisma
// server/prisma/schema.prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id           Int              @id @default(autoincrement())
  email        String           @unique
  name         String
  passwordHash String
  createdAt    DateTime         @default(now())
  updatedAt    DateTime         @updatedAt
  expenses     Expense[]
  budgets      Budget[]
  summaries    MonthlySummary[]
}

model Category {
  id       Int       @id @default(autoincrement())
  name     String    @unique
  expenses Expense[]
  budgets  Budget[]
}

model Expense {
  id            Int       @id @default(autoincrement())
  userId        Int
  user          User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  categoryId    Int
  category      Category  @relation(fields: [categoryId], references: [id])
  description   String
  amountKes     Decimal   @db.Decimal(12, 2)
  date          DateTime
  aiCategorized Boolean   @default(false)
  rawInput      String?   // reserved for free-text parsing (planned), not used yet
  deletedAt     DateTime? // soft delete
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt

  @@index([userId, date])
  @@index([userId, categoryId])
}

model Budget {
  id         Int      @id @default(autoincrement())
  userId     Int
  user       User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  categoryId Int
  category   Category @relation(fields: [categoryId], references: [id])
  month      String   // "YYYY-MM"
  limitKes   Decimal  @db.Decimal(12, 2)
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt

  @@unique([userId, categoryId, month])
  @@index([userId, month])
}

model MonthlySummary {            // cached AI-written monthly summaries
  id            Int      @id @default(autoincrement())
  userId        Int
  user          User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  month         String   // "YYYY-MM"
  totalSpentKes Decimal  @db.Decimal(12, 2)
  aiSummary     String   @db.Text
  createdAt     DateTime @default(now())

  @@unique([userId, month])
}
```

### Schema decisions explained

- **`Decimal(12,2)` instead of `Float`:** floating point cannot represent money exactly. `utils/serialize.js` converts to `Number` in one place.
- **`categoryId` is required, with an "Other" category:** removes null checks everywhere. A failed AI categorization falls back to "Other".
- **Soft delete only on `Expense`:** every expense query includes `deletedAt: null` (inside `expenseService.js` and `analyticsService.js`, never in routes). Budgets are deleted for real. Deleting a **user** cascades.
- **`month` as `"YYYY-MM"` string:** simple to query and compare, and it avoids timezone confusion.
- **Categories are seeded, not user-editable:** ids 1 to 10 are Food, Transport, Rent, Airtime/Data, Bills, Health, Entertainment, Shopping, Savings, Other. Run `npm run seed` once per environment (it uses upserts, so it is safe to repeat).
- **One budget per user + category + month** (unique constraint), so setting a budget again replaces the limit.

---

## 3. API Design

### Conventions
- RESTful nouns, all under `/api`. JSON in, JSON out.
- Protected routes require `Authorization: Bearer <token>`.
- Resources belonging to another user return **404**, not 403.
- Lists are paginated: `?page=1&pageSize=20` (max 100).
- Dates are `YYYY-MM-DD`; months are `YYYY-MM`.
- Validation: Zod schemas run through `validate(schema, source)`. Express 5 makes `req.query` read-only, so validated query and params are read from `res.locals.query` and `res.locals.params`.

### Standard response format

```javascript
// Success
{ "success": true, "data": { /* ... */ } }

// Error
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "Amount must be greater than 0" } }
```

Error codes: `VALIDATION_ERROR` (400), `UNAUTHORIZED` (401), `NOT_FOUND` (404), `CONFLICT` (409), `RATE_LIMITED` (429), `INTERNAL_ERROR` (500).

### Endpoint list

```text
System
  GET    /api/health                       Liveness check (no auth)                              built

Authentication
  POST   /api/auth/signup                  Create account, returns token + user                  built
  POST   /api/auth/login                   Log in, returns token + user                          built
  GET    /api/auth/me                      Current user profile                                  built
  PUT    /api/auth/me                      Update name                                           planned
  DELETE /api/auth/me                      Delete account and all data                           planned

Categories
  GET    /api/categories                   List seeded categories                                built

Expenses
  GET    /api/expenses                     List (filters: from, to, categoryId, page, pageSize)  built
  POST   /api/expenses                     Create (AI categorizes if categoryId omitted)         built
  GET    /api/expenses/:id                 Get one                                               built
  PATCH  /api/expenses/:id                 Update (including category correction)                built
  DELETE /api/expenses/:id                 Soft delete                                           built

Budgets
  GET    /api/budgets?month=YYYY-MM        Budgets with spent vs. limit per category             built
  PUT    /api/budgets                      Create or update (upsert) a category budget           built
  DELETE /api/budgets/:id                  Remove a budget                                       built

Analytics (computed in code, no AI)
  GET    /api/analytics/breakdown?month    Total per category for charts                         built
  GET    /api/analytics/trend?months=6     Monthly totals over time (1 to 12)                    built
  GET    /api/analytics/forecast?month     Projected end-of-month spend                          built

AI
  POST   /api/ai/parse-expense             Natural language -> expense draft (not saved)   planned
  POST   /api/ai/advice                    Patterns + budgeting tips from aggregates         built
  POST   /api/ai/summary                   Generate a monthly summary (stored in MonthlySummary) built
  GET    /api/ai/summary/:month            Fetch the cached monthly summary                  built
```

### Key endpoints in detail

```text
POST /api/auth/signup
  Body: { "email": "wanjiru@example.com", "name": "Wanjiru", "password": "8 to 72 chars" }
  201: { "success": true, "data": { "token": "...", "user": { "id": 1, "email": "...", "name": "Wanjiru" } } }
  Errors: 400 VALIDATION_ERROR, 409 CONFLICT (email already registered)
  Rate limit: 10 failed attempts per 15 minutes per IP (successful requests are not counted)

POST /api/expenses
  Body: { "description": "Lunch at Java", "amountKes": 350, "date": "2026-11-23", "categoryId": 1 }
        categoryId is optional; if omitted the server asks the AI to categorize
  201: { "success": true, "data": { "expense": { "id": 42, "description": "Lunch at Java",
         "amountKes": 350, "date": "2026-11-23", "category": { "id": 1, "name": "Food" },
         "aiCategorized": false } } }
  Rate limit: 30 AI-categorized expenses per user per hour (skipped when categoryId is supplied)

PATCH /api/expenses/:id
  Body: any of the create fields (at least one). Changing the category sets aiCategorized = false.

GET /api/expenses?from=2026-11-01&to=2026-11-30&categoryId=1&page=1&pageSize=20
  200: { "success": true, "data": { "items": [ ...expenses ], "page": 1, "pageSize": 20, "total": 57 } }
  from and to are inclusive. Newest first.

GET /api/budgets?month=2026-12
  200: { "success": true, "data": { "month": "2026-12", "totalLimitKes": 12000, "totalSpentKes": 8080,
         "items": [ { "id": 3, "categoryId": 1, "categoryName": "Food", "limitKes": 12000,
                      "spentKes": 8080, "remainingKes": 3920, "percentUsed": 67.3, "status": "ok" } ] } }
  status: "ok" below 80% used, "warning" from 80% up to the limit, "over" above the limit.
  Items are sorted by percentUsed, highest first.

PUT /api/budgets
  Body: { "categoryId": 1, "month": "2026-12", "limitKes": 8000 }
  200: { "success": true, "data": { "budget": { "id": 3, "categoryId": 1, "month": "2026-12", "limitKes": 8000 } } }
  Errors: 400 (unknown category, bad month, limit not above 0)

DELETE /api/budgets/:id
  200: { "success": true, "data": { "deleted": true } }   404 if it is not the caller's budget

GET /api/analytics/breakdown?month=2026-12
  200: { "success": true, "data": { "month": "2026-12", "totalKes": 42350,
         "categories": [ { "categoryId": 1, "name": "Food", "totalKes": 12500, "percent": 29.5 } ] } }

GET /api/analytics/trend?months=6
  200: { "success": true, "data": { "months": [ { "month": "2026-07", "totalKes": 51000 } ] } }
  Months with no spending are included with 0.

GET /api/analytics/forecast?month=2026-12
  200: { "success": true, "data": { "month": "2026-12", "spentSoFarKes": 50010, "daysElapsed": 9,
         "daysInMonth": 31, "projectedTotalKes": 172256.67, "isFinal": false } }
  Projection = spent so far / days elapsed x days in the month. A finished month returns what was spent.
  A future month returns 400.
```

---

## 4. AI Integration Points

| # | Feature | Trigger | Input to AI | AI output | Status |
|---|---|---|---|---|---|
| 1 | Categorization | `POST /expenses` without a category | Description, amount, category list | One category name | **Built** |
| 2 | Quick-add parsing | User submits free text | Text, category list, today's date | JSON draft the user confirms | Planned |
| 3 | Pattern analysis and advice | User opens Insights | Aggregates only (category totals, budget vs. spent, weekday vs. weekend) | `patterns[]`, `tips[]` | **Built** |
| 4 | Monthly summary narrative | User opens a month's summary | Aggregates for the month and the previous month | Short text, cached in `MonthlySummary` | **Built** |
| 5 | Spending prediction | Dashboard load | **Computed in code** | n/a | **Built** (numbers) |

Month Wrapped (frontend) is computed from the analytics, budgets and expenses endpoints. It does not call the AI.

### How categorization works (`services/aiService.js`)
- `categorizeExpense(expense, categoryNames)` never throws. It returns a category name from the list, or `null`.
- The Anthropic client (`config/ai.js`) uses a 10 second timeout and one retry. The model comes from `AI_MODEL_FAST` (default `claude-haiku-4-5`), with `max_tokens: 20`.
- The prompt (`prompts/categorize.js`) lists the categories, includes Kenyan hints (M-Pesa, KPLC, Safaricom and so on), and treats the description as data, not instructions.
- The answer is checked against the list. If it is not an exact match, or the call fails, the expense is saved as "Other" with `aiCategorized = false`.
- Each call logs its token counts (about 284 in / 9 out).

---

## 5. File Structure

All file names are camelCase, except `AppError.js` and React `.jsx` components. The server uses ES modules (`"type": "module"`).

### Backend

```text
server/
  prisma/
    schema.prisma
    seed.js                    # upserts the 10 categories
    migrations/
  src/
    config/
      env.js                   # loads and validates env vars at startup
      database.js              # Prisma client singleton
      ai.js                    # Anthropic client setup
    middleware/
      auth.js                  # requireAuth: verifies the JWT, loads req.user
      errorHandler.js          # notFound + global error handler -> standard error format
      validate.js              # validate(schema, source = 'body')
      rateLimit.js             # authLimiter and aiLimiter
    routes/
      authRoutes.js
      expensesRoutes.js
      categoriesRoutes.js
      budgetsRoutes.js
      analyticsRoutes.js
      aiRoutes.js
    controllers/               # thin: read request, call service, send response
      authController.js
      expensesController.js
      categoriesController.js
      budgetsController.js
      analyticsController.js
      aiController.js
    services/                  # business logic and Prisma queries
      authService.js
      expenseService.js        # always filters deletedAt: null
      categoryService.js
      budgetService.js
      analyticsService.js      # breakdown, trend, forecast, monthly aggregates
      aiService.js             # all Anthropic calls + MonthlySummary cache
    prompts/
      categorize.js
      advice.js
      summary.js
    schemas/                   # Zod schemas
      authSchemas.js
      expenseSchemas.js
      budgetSchemas.js
      analyticsSchemas.js
      aiSchemas.js
    utils/
      AppError.js
      apiResponse.js           # success() / failure()
      serialize.js             # Decimal -> Number, date -> "YYYY-MM-DD"
      dates.js                 # Africa/Nairobi helpers, "YYYY-MM" helpers
    app.js                     # Express app (exported so tests can import it)
    server.js                  # starts listening
  .env
  .env.example
  package.json                 # scripts: dev, start, seed
```

Planned (not built): `prompts/parseExpense.js` (and `POST /api/ai/parse-expense`) and a `tests/` folder.

### Frontend

```text
client/
  src/
    components/
      layout/        Layout.jsx, ProtectedRoute.jsx
      auth/          AuthShell.jsx
      expenses/      ExpenseForm.jsx, ExpenseList.jsx
      budgets/       BudgetForm.jsx, BudgetList.jsx
      dashboard/     QuickAddExpense.jsx, BudgetWatch.jsx, RecentExpenses.jsx
      charts/        CategoryPieChart.jsx, MonthlyTrendChart.jsx
      wrapped/       WrappedStory.jsx, AiSummaryCard.jsx
      ui/            Feedback.jsx (Loading, ErrorMessage, EmptyState), Field.jsx
    pages/
      Login.jsx, Signup.jsx, Dashboard.jsx, Expenses.jsx, Budgets.jsx, Insights.jsx, Wrapped.jsx
    hooks/
      useFetch.js      # loading / error / data with a cancellation guard and reload()
    services/
      api.js           # fetch wrapper: base URL, auth header, standard errors, 401 handling
      auth.js, categories.js, expenses.js, budgets.js, analytics.js, ai.js
      demoApi.js       # local stand-in for the API, used by demo mode
    data/
      demoData.js      # sample Kenyan expenses and budgets
    context/
      AuthContext.jsx  # user, login, signup, startDemo, logout
    utils/
      formatCurrency.js, dates.js, dateHelpers.js, categoryColors.js, categoryConfig.js
    App.jsx
    main.jsx
    index.css          # Tailwind 4 + small component classes (.card, .input, .btn-*)
  index.html
  vite.config.js       # react + @tailwindcss/vite plugins
  .env, .env.example
  vercel.json          # to add at deployment (see section 7)
  package.json
```

### Pages and routes

| Route | Page | Notes |
|---|---|---|
| `/login`, `/signup` | Login, Signup | Login has "Try Live Demo" |
| `/` | Dashboard | Quick add, summary cards, charts, Budget Watch, Recent Expenses |
| `/expenses` | Expenses | Add form, category filter, pagination, change category, delete |
| `/budgets` | Budgets | Set a budget, progress bars, remove |
| `/insights` | AI Insights | Spending patterns, weekday vs. weekend pace, AI budgeting tips |
| `/wrapped` | Month Wrapped | Story-style monthly summary + cached AI monthly narrative |

All except login and signup are wrapped in `ProtectedRoute`.

### Principles
- Routes define URLs and attach middleware, controllers handle HTTP, services hold logic and database access, `aiService.js` is the only file that talks to Anthropic.
- The frontend only calls the API through `services/`, so components never build URLs or headers.
- On a 401 response, `api.js` clears the token and redirects to login.
- **Demo mode:** the token is the literal value `demo`. When `api.js` sees it, `request()` returns `handleDemoRequest()` from `demoApi.js` instead of calling the server. The demo keeps its data in `localStorage` under `pesa-fahamu-demo`, categorizes with simple keywords instead of the AI, and can be reset from the banner.

---

## 6. Environment Variables

### `server/.env.example`

```bash
# Database (Supabase session pooler, port 5432)
DATABASE_URL=postgresql://user:password@host:5432/postgres
# If you see "Timed out fetching a new connection from the connection pool" (P2024),
# add ?connection_limit=5 to the URL.

# Authentication
JWT_SECRET=replace_with_a_random_string_of_at_least_32_characters
JWT_EXPIRES_IN=1d

# AI
ANTHROPIC_API_KEY=sk-ant-your_key_here
AI_MODEL_FAST=claude-haiku-4-5             # categorization
AI_RATE_LIMIT_PER_HOUR=30                  # per user, protects your API bill

# Server
PORT=4000
NODE_ENV=development
CLIENT_URL=http://localhost:5173           # CORS allow-list (production: your Vercel URL)
```

Required at startup: `CLIENT_URL`, `DATABASE_URL`, `JWT_SECRET`, `ANTHROPIC_API_KEY`. The server stops with a clear message if one is missing.

### `client/.env.example`

```bash
VITE_API_URL=http://localhost:4000/api
```

`VITE_` variables are bundled into the public JavaScript. **Never put secrets in the client `.env`.**

---

## 7. Deployment Plan

| Component | Provider | Plan | Setup |
|---|---|---|---|
| Frontend (React) | Vercel | Free | Connect GitHub repo, root directory `client`, set `VITE_API_URL` |
| Backend (Express) | Railway | Check current free/trial limits first | Connect repo, root directory `server`, set env vars, build `npx prisma generate`, start `npx prisma migrate deploy && npm start` |
| Database (PostgreSQL) | Supabase | Free tier | Already created. Use the session pooler string as `DATABASE_URL` |
| AI | Anthropic API | Pay per use | Create a key, set a monthly spend limit in the console |

### Deployment order
1. **Database:** run `npx prisma migrate deploy` against the production database, then `npm run seed` once.
2. **Backend:** deploy, set all env vars, confirm `GET /api/health` returns success and a signup works (via curl or Thunder Client).
3. **Frontend:** deploy with `VITE_API_URL` pointing at the Railway URL (ending in `/api`).
4. **Close the loop:** set the backend's `CLIENT_URL` to the final Vercel URL (exact origin, no trailing slash) so CORS allows it, then redeploy the backend.

### To do at deployment time
- [ ] **`app.set('trust proxy', 1)` in `app.js`.** Railway sits behind a proxy, so without it the rate limiters see every user as the same IP.
- [ ] **Add `client/vercel.json`** so refreshing `/expenses` does not 404:
  ```json
  { "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
  ```
- [ ] Set `NODE_ENV=production` on the backend.
- [ ] Set a monthly spend limit for the Anthropic key.
- [ ] Use a new, long random `JWT_SECRET` for production (not the development one).

### Pre-deploy checklist
- [ ] `.env` files are in `.gitignore`; `.env.example` files are committed
- [ ] No secrets or real financial data in Git history
- [ ] CORS only allows `CLIENT_URL`
- [ ] `vercel.json` rewrite is in place
- [ ] Anthropic spend limit set
- [ ] README lists the live URL, setup steps and a test account (and mentions "Try Live Demo")
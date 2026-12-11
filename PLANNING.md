# PLANNING.md

## 1. Project

**Name:** pesa-fahamu (AI Personal Finance Tracker)

**One-sentence description:** A web app where Kenyans log their expenses, and AI automatically categorizes spending while the app shows visual breakdowns, trends, budgets, a month-end forecast and a "Month Wrapped" summary.

**Problem:** Many Kenyans track expenses in notebooks or spreadsheets and get no insight into where their money actually goes.

---

## 2. User Stories

Status: **Done** = built and working, **Planned** = not built yet.

| # | Story | Status |
|---|---|---|
| 1 | As a user, I want to log an expense quickly (a short description and an amount) so that I can record spending in seconds. The dashboard has a one-line quick-add form. Free-text parsing ("lunch 350 at Java") is planned. | Done (quick add), Planned (free-text parsing) |
| 2 | As a user, I want AI to automatically categorize each expense (Food, Transport, Airtime/Data, Rent, Bills, etc.) so that I do not have to sort them myself. | Done |
| 3 | As a user, I want to correct a wrong category so that my data stays accurate. | Done (remembering corrections for similar future expenses is Planned) |
| 4 | As a user, I want to see my spending broken down by category in charts so that I can understand where my money goes. | Done |
| 5 | As a user, I want to set a monthly budget per category so that I know when I am overspending. | Done |
| 6 | As a user, I want AI-generated advice based on my own spending so that I get practical, personalized tips to save money. | Done |
| 7 | As a user, I want a monthly financial summary so that I can review my month at a glance. | Done ("Month Wrapped" + AI-written narrative in `MonthlySummary`) |
| 8 | As a user, I want a prediction of my end-of-month spending so that I can adjust before I overspend. | Done (computed in code) |
| 9 | As a user, I want to sign up and log in securely so that my financial data stays private. | Done |
| 10 | As a visitor (or a mentor reviewing the project), I want to try the app with sample data without creating an account. | Done (demo mode) |

---

## 3. Feature List

### Must-Have (MVP)
- [x] User authentication (signup/login with JWT)
- [x] Manual expense entry (amount, description, date) with edit (category) and delete
- [x] AI expense categorization (Anthropic API)
- [x] Expense list with category filter and pagination (the API also supports a date range)
- [x] Spending breakdown charts (donut by category, bar by month)
- [x] Monthly budget per category with over/under indicator
- [x] End-of-month spending forecast (calculated in code)

### Added during the build
- [x] Dashboard: quick-add expense, summary cards, Budget Watch (top 5 budgets) and Recent Expenses
- [x] Month Wrapped: a simple story-style monthly summary (spent, vs. last month, top category, biggest expense, budgets kept) plus AI-written monthly narrative stored in `MonthlySummary`
- [x] AI Insights: spending pattern analysis (including weekday vs. weekend pace) and personalized budgeting tips from aggregated metrics
- [x] Demo mode ("Try Live Demo"): sample Kenyan data kept in the browser, no server needed

### Nice-to-Have (not built yet)
- Free-text expense parsing ("lunch 350 at Java yesterday") as a draft the user confirms
- Manual category correction that is remembered for similar future transactions

### Stretch Goals (future improvements)
- M-Pesa statement import (PDF). The first version of this plan dropped it. See notes below.
- Income tracking and savings goals
- Recurring expense detection (rent, subscriptions)
- Export summary as PDF
- Swahili language support
- Budget alerts via email or SMS

**M-Pesa statement import, if it is picked up later:** statements are password-protected PDFs, so it needs upload and unlock, a row parser, de-duplication by receipt number (a new column on `Expense`), a decision on income and transfers, batched categorization (rules first, then one AI call for unknown merchants) and a review screen before saving. Estimated 3 to 5 days.

### Privacy note
Financial data is sensitive. Only send what the AI needs (description and amount), and never commit real financial data to Git. Demo mode keeps its sample data in the browser only and never contacts the server.

---

## 4. Tech Stack

| Layer | Technology | Why |
|---|---|---|
| Frontend | React 19 (Vite 8) + Tailwind CSS 4 | Familiar, fast to build |
| Routing | react-router-dom 7 | Standard for React SPAs |
| Charts | Recharts 3 | React-friendly, simple API for pie and bar charts |
| Icons | lucide-react | Consistent icon set, imported per icon |
| Backend | Node.js (ES modules) + Express 5 | Familiar, flexible; Express 5 forwards async errors automatically |
| Validation | Zod 4 | One schema per request, clear error messages |
| Database | PostgreSQL on Supabase | Free tier, managed hosting |
| ORM | Prisma 6 | Type-safe queries and easy migrations |
| AI | Anthropic API (Claude Haiku for categorization) | Fast, cheap, strong at classification |
| Auth | JWT + bcryptjs | Simple and works with Express + Prisma |
| Security | helmet, cors, express-rate-limit | Headers, origin allow-list, abuse limits |
| Deployment | Vercel (frontend) + Railway (backend) | Free tiers, easy to set up |

---

## 5. Database Schema Sketch

```text
User
  - id (Int, PK)
  - email (String, unique)
  - name (String)
  - passwordHash (String)
  - createdAt, updatedAt (DateTime)

Category
  - id (Int, PK)
  - name (String, unique)       fixed seeded list (ids 1-10): Food, Transport, Rent, Airtime/Data, Bills,
                                Health, Entertainment, Shopping, Savings, Other
                                (user-defined categories are a stretch goal)

Expense
  - id (Int, PK)
  - userId (Int, FK -> User)
  - categoryId (Int, FK -> Category)     required; the AI falls back to "Other"
  - description (String)
  - amountKes (Decimal(12,2))
  - date (DateTime)                      a calendar day, stored at midnight UTC
  - aiCategorized (Boolean)
  - rawInput (String, optional)          reserved for free-text parsing, not used yet
  - deletedAt (DateTime, optional)       soft delete
  - createdAt, updatedAt (DateTime)
  - @@index([userId, date]), @@index([userId, categoryId])

Budget
  - id (Int, PK)
  - userId (Int, FK -> User)
  - categoryId (Int, FK -> Category)
  - month (String, e.g. "2026-12")
  - limitKes (Decimal(12,2))
  - @@unique([userId, categoryId, month])   one budget per category per month

MonthlySummary                              (stores cached AI-written monthly narratives)
  - id, userId, month, totalSpentKes, aiSummary, createdAt
  - @@unique([userId, month])
```

**Relationships:** a User has many Expenses, Budgets, and MonthlySummaries. A Category has many Expenses and Budgets. Each Expense belongs to one User and one Category.

---

## 6. AI Integration Plan

| Feature | Approach | Status |
|---|---|---|
| Categorization | Send description + amount, ask Claude to return one category from a fixed list. Validated against the list; anything else becomes "Other". | Done |
| Pattern analysis | Compute totals and trends in code, then send the aggregated numbers (not raw rows) to Claude to explain. | Done |
| Budget advice | Send category totals vs. budgets and ask for 3 to 5 specific, actionable tips. | Done |
| Monthly summary | Month Wrapped is computed in code, with an AI-written narrative cached in `MonthlySummary`. | Done |
| Prediction | Simple projection (average per day so far x days in the month), calculated in code. A plain-language explanation from Claude is planned. | Done (numbers) |

Rule of thumb: do the math in code, use the AI for language and judgment.

---

## 7. API Endpoints

The full endpoint list, request/response formats, database schema, file structure, environment variables and deployment plan live in **ARCHITECTURE.md**. That file is the source of truth; keep this plan and the architecture in sync if either changes.

---

## 8. Engineering Standards

**Security**
- Passwords hashed with bcrypt (cost 10); never returned in any response. Login compares against a dummy hash for unknown emails so response time does not reveal which emails exist.
- Auth: JWT (payload is only `{ userId }`) sent in the `Authorization: Bearer` header (frontend and API are on different domains, so cookies are unreliable). Expiry is 1 day.
- Every database query is scoped to the logged-in user. Another user's resource returns 404, never 403.
- Validate all request bodies, query strings and route params with Zod; reject bad input with 400.
- helmet, a CORS allow-list (frontend origin only), and rate limiting: failed auth attempts per IP, and AI-categorized expenses per user (they cost money).
- Secrets only in `.env`; `.env.example` is committed; `.env` is in `.gitignore`. The Anthropic key is never exposed to the frontend.

**Data**
- Money is `Decimal`, never Float, and is converted to a number in one serializer.
- An expense date is a calendar day ("YYYY-MM-DD"); months are "YYYY-MM" computed in Africa/Nairobi time.
- Expenses are soft-deleted (`deletedAt`), and every expense query filters it out. Deleting a user cascades to their data.
- List endpoints are paginated.

**AI**
- All AI calls run on the server, with a 10 second timeout and one retry.
- The categorization prompt includes the fixed category list; the answer is validated against it, and anything invalid becomes "Other".
- Saving an expense must succeed even if the AI call fails (saved as "Other", `aiCategorized = false`).
- Expense descriptions are untrusted input (prompt injection); model output only ever chooses a category.
- Do the math in code; send aggregated figures to the AI, not raw history.
- The model name lives in an env var (`AI_MODEL_FAST`).
- Each AI call logs its token counts (about 284 in / 9 out per categorization).

**Code quality and process**
- Consistent response shape: `{ success: true, data }` or `{ success: false, error: { code, message } }`, with a central Express error handler.
- Layers: routes, controllers, services (database and logic), and an isolated AI service.
- File names are camelCase (except `AppError.js` and React `.jsx` components).
- Git: small commits with clear messages (e.g. `feat(budgets): ...`).
- ESLint + Prettier, automated tests and the README are still to do (see section 10).

**Frontend**
- Mobile-first and responsive.
- Every data view has loading, empty, and error states.
- Forms have labels and keyboard support; status is never shown by colour alone (words and icons are used too).

---

## 9. Definition of Done (MVP)

The MVP is done when a new user can:
1. Sign up and log in. **Done**
2. Add an expense by hand and see it automatically categorized. **Done**
3. View a chart of spending by category for the current month. **Done**
4. Set a budget for at least one category and see whether they are over or under it. **Done**
5. Use the app on the deployed URL (frontend and backend live), with no secrets in the repo and a README explaining how to run it. **Remaining**
6. Core logic (auth, expense authorization, categorization fallback, budget math) has automated tests that pass. **Remaining**

Anything beyond this list is Nice-to-Have and gets built only if the MVP is stable.

---

## 10. Progress and Next Steps

| Stage | Focus | Status |
|---|---|---|
| 1 | Setup: repo, Prisma schema, Express server, auth | Done |
| 2 | Expense CRUD + AI categorization, rate limiting | Done |
| 3 | Analytics (breakdown, trend, forecast) and budgets | Done |
| 4 | React frontend: auth, dashboard, expenses, budgets, Month Wrapped, demo mode | Done |
| 5 | Deployment (database, backend, frontend) | Next |
| 6 | README, automated tests, ESLint + Prettier | After deployment |
| 7 | AI extras: advice, pattern analysis, AI-written summary (done); free-text parsing (optional) | Advice & summary done |
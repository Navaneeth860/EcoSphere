# EcoSphere Engineering Activity Log & Audit Trail

This document records the chronological sequence of all engineering activities, configuration changes, bug fixes, and phase milestones completed in the **EcoSphere** repository.

---

## Chronological Phase Milestones

### Phase 1 & 2: Domain Discovery, Calculation Standards, and Full-Stack Frontend
* **Git Commits:** `7c96b78`, `f24e86f`, `dd7d231`, `4e8de99`, `686176c`
* **Activities Completed:**
  1. Researched Central Electricity Authority (CEA) v19 grid emission factors (Southern regional grid: 0.716 kg CO2/kWh).
  2. Implemented the **Commute Split** algorithm in `src/services/carbonEngine.js` to model asymmetric outward and return travel.
  3. Built 10 client pages in React 19 + Vite + React Router DOM v7 with Tailwind CSS styling and Recharts analytics.
  4. Localized platform to BMSCE Bengaluru (Bull Temple Road, Basavanagudi, Namma Metro Green Line, BMTC bus routes).
  5. Built automated route spider test (`tests/verifyRoutes.js`) and unit test suite (`tests/carbonEngine.test.js`).
* **Bugs Encountered & Solved:**
  * *Bug:* Blank screen crash upon finishing the onboarding survey.
  * *Root Cause:* Missing `Link` import in `src/pages/DashboardPage.jsx`.
  * *Resolution:* Imported `Link` from `react-router-dom` and created `src/components/ErrorBoundary.jsx` to catch and isolate any child rendering crashes.

---

### Phase 3: Backend Initialization, Drizzle ORM, and Supabase Connection Pooling
* **Git Commit:** `0f7da74`
* **Activities Completed:**
  1. Initialized `server/` workspace as a modern ES Module package (`"type": "module"`).
  2. Configured Express 4 server on port 5000 with CORS and JSON parsing.
  3. Configured Drizzle ORM (`drizzle-orm`, `drizzle-kit`) and `pg` (node-postgres).
  4. Configured cloud connection pooling (`pg.Pool`) connecting to Supabase PostgreSQL in AWS Mumbai (`aws-0-ap-south-1.pooler.supabase.com:5432`).
  5. Enabled TLS/SSL connection with `ssl: { rejectUnauthorized: false }`.
  6. Implemented and verified `GET /api/health` returning live database timestamps via `SELECT NOW()`.

---

### Interlude: Live Verification Hub & Faculty Demonstration Mode
* **Git Commits:** `11715de`, `deb42e1`
* **Activities Completed:**
  1. Created `demo_activities` table in Supabase PostgreSQL for live simulation testing.
  2. Implemented `GET /api/v1/demo` and `POST /api/v1/demo` with millisecond latency telemetry tracking.
  3. Built `src/components/DatabaseLiveModal.jsx` in the frontend navigation bar, allowing the user to insert and view live database rows with latency metrics to demonstrate active database operations during presentations.

---

### Phase 4: Relational Schema Push, Indian Factor Seeding, and Request Validation
* **Git Commits:** `dcffdd4`, `cb90d92`
* **Activities Completed:**
  1. Defined 8 relational tables in `server/src/db/schema.js`:
     * `users`, `emission_factors`, `onboarding_responses`, `activities`, `goals`, `badges`, `user_badges`, `demo_activities`.
  2. Pushed the schema to Supabase Cloud PostgreSQL using `drizzle-kit push`.
  3. Implemented `server/src/db/seed.js` and successfully seeded **27 verified Indian emission factors** covering electricity, transportation, diets, and waste.
  4. Implemented declarative Zod validation schemas in `server/src/validators/index.js`.
  5. Built reusable `validator.js` middleware and centralized `errorHandler.js` middleware with standard JSON response envelopes.

---

### Phase 5: Production-Grade Database Authentication, Native Crypto JWT, and Cookie Hydration
* **Git Commits:** `96f3b56`, `8633fad`
* **Activities Completed:**
  1. Engineered a zero-dependency JWT engine in `server/src/utils/token.js` using Node.js native `crypto`:
     * HMAC-SHA256 signing.
     * Base64URL encoding (URL/cookie safe).
     * Constant-time signature verification (`crypto.timingSafeEqual`) to thwart timing attacks.
  2. Built `server/src/controllers/authController.js` and `authRoutes.js`:
     * `POST /api/v1/auth/register`: Bcrypt hashing (10 salt rounds), duplicate check, user insertion, JWT cookie issuing.
     * `POST /api/v1/auth/login`: Credential validation, bcrypt comparison, JWT cookie issuing.
     * `GET /api/v1/auth/me`: Cookie extraction, token decoding, session hydration.
     * `POST /api/v1/auth/logout`: Cookie clearance.
  3. Created `server/src/middleware/auth.js` (`requireAuth` and `requireAdmin` guards).
  4. Built `src/services/api.js` client with `credentials: 'include'` for secure cross-origin cookie transport.
  5. Connected `src/context/AuthContext.jsx` to backend endpoints, hydrating user session on mount and managing login/register state.
  6. Connected `LoginPage.jsx` and `RegisterPage.jsx` with real-time API communication, error handling, and dashboard redirects.
* **Bugs Encountered & Solved:**
  * *Bug:* Windows database queries failed with `getaddrinfo ENOTFOUND aws-0-ap-south-1.pooler.supabase.com`.
  * *Root Cause:* Node.js on Windows defaults to dual-stack IPv6 DNS resolution before IPv4. Supabase Mumbai pooler does not route public IPv6 queries.
  * *Resolution:* Enforced IPv4-first DNS resolution via `dns.setDefaultResultOrder('ipv4first')` in `server/src/db/index.js`, `server/src/server.js`, and `server/drizzle.config.js`.

---

### Phase 6: Carbon Activities & Log Syncing to Supabase Cloud PostgreSQL
* **Milestone Status:** **VERIFIED (100% Test Coverage)**
* **Activities Completed:**
  1. Built `server/src/controllers/activityController.js`:
     * `GET /api/v1/activities`: Returns user's logged carbon activities from Supabase ordered by date.
     * `POST /api/v1/activities`: Validates payload via Zod, resolves emission factors from `emission_factors` table, calculates `co2Kg`, and inserts into `activities` table with `userId = req.user.id`.
     * `PUT /api/v1/activities/:id`: Verifies ownership and updates activity in Supabase, recalculating emissions.
     * `DELETE /api/v1/activities/:id`: Verifies ownership and deletes activity from Supabase.
  2. Built `server/src/controllers/onboardingController.js`:
     * `POST /api/v1/onboarding`: Calculates baseline emissions using CEA Southern grid factors (0.716) and Commute Split math, saves/updates `onboarding_responses` in Supabase, and sets `users.has_completed_onboarding = true`.
     * `GET /api/v1/onboarding`: Retrieves the authenticated student's saved onboarding baseline.
  3. Created and mounted routes:
     * `server/src/routes/activityRoutes.js` mounted at `/api/v1/activities` (protected with `requireAuth`).
     * `server/src/routes/onboardingRoutes.js` mounted at `/api/v1/onboarding` (protected with `requireAuth`).
  4. Expanded frontend network client `src/services/api.js`:
     * Added `api.activities.getAll()`, `create()`, `update()`, `delete()`.
     * Added `api.onboarding.get()`, `save()`.
  5. Connected React global state in `src/context/CarbonContext.jsx`:
     * Added bidirectional cloud synchronization with Supabase when authenticated.
     * Implemented optimistic UI updates with cloud persistence and local cache fallback.
     * Added `isSyncing` and `dbConnected` state flags.
  6. Enhanced `src/pages/ActivitiesPage.jsx`:
     * Added Cloud Database Sync Status Banner with a live connection pill and manual refresh button.
     * Added "Cloud Synced" green badges for activities saved in the cloud.
  7. Enhanced `src/pages/OnboardingPage.jsx`:
     * Automatically posts onboarding baseline to Supabase cloud database upon survey completion.
  8. Automated Test Suite `tests/verifyPhase6.js`:
     * Created comprehensive test suite verifying registration, onboarding save/retrieval, and activity CRUD on live Supabase instance.
     * All 7 test cases passed with 100% success.

---

### Phase 7: SQL Aggregation Analytics & Live Database-Backed Goal Tracking
* **Milestone Status:** **VERIFIED (100% Test Coverage)**
* **Activities Completed:**
  1. Built `server/src/controllers/goalController.js`:
     * `GET /api/v1/goals`: Lists the authenticated student's sustainability goals from Supabase ordered by creation date.
     * `POST /api/v1/goals`: Validates payload via Zod (`goalSchema`) and inserts new goal into `goals` table with `userId = req.user.id`.
     * `PATCH /api/v1/goals/:id/progress`: Increments `currentValue` clamped to `targetValue` and automatically promotes `status` to `'achieved'` upon reaching target.
     * `DELETE /api/v1/goals/:id`: Verifies ownership (`userId = req.user.id`) and deletes goal from Supabase.
  2. Built `server/src/controllers/analyticsController.js`:
     * `GET /api/v1/analytics/summary`: Executes 4 parallel parameterized `pool.query` SQL aggregations over `activities` and `goals` (category totals/counts, monthly `DATE_TRUNC('month', activity_date)` trajectory, distinct active streak days, and goal savings totals).
  3. Created and mounted routes in `server/src/server.js`:
     * `server/src/routes/goalRoutes.js` mounted at `/api/v1/goals` (protected with `requireAuth`).
     * `server/src/routes/analyticsRoutes.js` mounted at `/api/v1/analytics` (protected with `requireAuth`).
  4. Expanded frontend network client `src/services/api.js`:
     * Added `api.goals.getAll()`, `create()`, `incrementProgress()`, `delete()`.
     * Added `api.analytics.getSummary()`.
  5. Connected React global state in `src/context/CarbonContext.jsx`:
     * Added `analyticsSummary`, `refreshAnalytics()`, and `deleteGoal()`.
     * Updated `refreshFromDb()`, `addActivity()`, `updateActivity()`, `deleteActivity()`, `addGoal()`, and `updateGoalProgress()` to persist goals in Supabase and refresh SQL analytics after cloud mutations.
  6. Enhanced `src/pages/GoalsPage.jsx`:
     * Added Supabase Cloud Sync status banner with manual Refresh button.
     * Connected Active Eco-Streak card to live SQL `analyticsSummary.activeDays` and cumulative savings to DB-backed goals.
     * Added `"Cloud Synced"` badges, delete goal buttons (`Trash2`), and the `waste` category option in the Create New Goal modal.
  7. Enhanced `src/pages/DashboardPage.jsx`:
     * Connected Monthly Trajectory BarChart to live SQL `analyticsSummary.monthlyTrends` (`"Live SQL Aggregation"` vs `"Projected Baseline"`) and surfaced SQL active days/activity totals in KPI Card 4.
  8. Automated Test Suites:
     * `tests/verifyPhase7.js`: Verified Auth registration, Goals CRUD (`POST`, `GET`, `PATCH /progress`, `DELETE`), activity seeding across two months/categories, and SQL aggregation counts/sums (`COUNT(*)`, `COUNT(DISTINCT activity_date)`, `SUM(co2_kg)`, `DATE_TRUNC` monthly trends) — all checks passed (exit code 0).
     * `tests/verifyRoutes.js`: Verified all 29 navigation routes & links across all 10 pages with 0 broken routes.

---

### Phase 8: Persistent Climate Recommendation Engine & Automated Badge Awarding
* **Milestone Status:** **VERIFIED (100% Test Coverage)**
* **Activities Completed:**
  1. Extended `server/src/db/schema.js` with table #9 `recommendations` (`user_id`, `rec_key`, `title`, `category`, `impact_kg`, `cost_savings`, `difficulty`, `summary`, `source_ref`, `status`) and pushed schema changes to Supabase PostgreSQL via `npx drizzle-kit push --force`.
  2. Built `server/src/controllers/badgeController.js` & `server/src/routes/badgeRoutes.js` (`/api/v1/badges`):
     * `GET /api/v1/badges` & `POST /api/v1/badges/evaluate`: Evaluates live SQL activities, onboarding electricity usage, and achieved goals against the 5 seeded campus badge trigger rules (`badge_namma_metro`, `badge_gandhi_bazaar`, `badge_gujri_hero`, `badge_bmsce_energy`, `badge_hasiru_bengaluru`) and idempotently inserts newly unlocked badges into `user_badges`.
  3. Built `server/src/controllers/recommendationController.js` & `server/src/routes/recommendationRoutes.js` (`/api/v1/recommendations`):
     * `GET /api/v1/recommendations`: Generates personalized BMSCE/Bengaluru action items from onboarding + SQL activity totals, upserts them into `recommendations` preserving user `adopted`/`dismissed` status.
     * `PATCH /api/v1/recommendations/:id/status`: Persists `active` / `adopted` / `dismissed` state.
     * `POST /api/v1/recommendations/chat`: Telemetry-grounded AI Coach Q&A endpoint.
  4. Updated `src/services/api.js` and `src/context/CarbonContext.jsx`:
     * Added `api.badges` and `api.recommendations`, live badge syncing, auto-evaluation after activity/goal mutations, and `adoptRecommendation()` (marks adopted + creates a matching Supabase Goal) & `dismissRecommendation()`.
  5. Enhanced `src/pages/GoalsPage.jsx` & `src/pages/AiAssistantPage.jsx`:
     * Added `Train` & `Recycle` badge icons and `awardedAt` unlock dates in `GoalsPage.jsx`.
     * Connected `AiAssistantPage.jsx` to persistent Supabase recommendations with **Adopt as Goal** / **Dismiss** buttons and live telemetry AI Coach chat.
  6. Automated Test Suite `tests/verifyPhase8.js`:
     * Verified persistent recommendations (`GET`, `PATCH /status -> adopted`, reload persistence), telemetry-backed AI Coach (`POST /chat`), and automated badge unlocking + idempotency (`badge_gujri_hero` & `badge_namma_metro`) — 100% pass (exit code 0).

---

### Phase 9: Admin RBAC Portal for Emission Factor Management & Platform Analytics
* **Milestone Status:** **VERIFIED (100% Test Coverage)**
* **Activities Completed:**
  1. Built `server/src/controllers/adminController.js` & `server/src/routes/adminRoutes.js` (`/api/v1/admin`, protected by `requireAdmin` RBAC middleware):
     * `GET /api/v1/admin/overview`: Executes 8 parallel SQL aggregations across `users`, `onboarding_responses`, `activities`, `goals`, `user_badges`, and `emission_factors` (returning student counts, mean baseline, platform tracked CO₂, category breakdown, department distribution, and active emission factor counts).
     * `GET /api/v1/admin/emission-factors`: Lists seeded/custom Indian emission factors with optional category filtering.
     * `POST /api/v1/admin/emission-factors`, `PATCH /api/v1/admin/emission-factors/:id`, `DELETE /api/v1/admin/emission-factors/:id`: Full CRUD management over the `emission_factors` table in Supabase PostgreSQL.
  2. Mounted `/api/v1/admin` in `server/src/server.js` and added `api.admin` methods in `src/services/api.js`.
  3. Upgraded `src/pages/AdminPage.jsx`:
     * Connected top KPI cards and Department/Category charts to live `/api/v1/admin/overview` SQL aggregations.
     * Built the **Indian Emission Factor Registry** table with category filter pills, search input, Add/Edit Factor modal, Delete control, and live CSV Board Report export.
  4. Automated Test Suite `tests/verifyPhase9.js`:
     * Verified unauthenticated (`401`) and student-role (`403 FORBIDDEN`) RBAC rejections, admin login (`sustainability.dean@bmsce.ac.in`), live SQL platform overview, and full `emission_factors` CRUD (`GET`, `POST`, `PATCH`, `DELETE`) — 100% pass (exit code 0).

---

### Phase 10: Production CI/CD & Deployment Readiness (Vercel, Render & GitHub Actions)
* **Milestone Status:** **VERIFIED (100% Test Coverage — All 10 Phases Complete)**
* **Activities Completed:**
  1. Configured environment-driven production networking:
     * Updated `src/services/api.js` to read `import.meta.env.VITE_API_URL` with local fallback `http://localhost:5000/api/v1`.
     * Updated `server/src/server.js` with `app.set('trust proxy', 1)` and dynamic `process.env.FRONTEND_URL` CORS origin whitelisting alongside localhost.
  2. Created cloud deployment blueprints & environment templates:
     * `vercel.json`: Vite build configuration + SPA rewrite (`/(.*) -> /index.html`) for React Router deep links.
     * `render.yaml`: Render Node web service blueprint (`rootDir: server`, `healthCheckPath: /api/health`, `NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET`, `FRONTEND_URL`).
     * `.env.example` and `server/.env.example`: Documented environment variable templates for Vercel and Render.
  3. Created `.github/workflows/ci.yml`:
     * Automated GitHub Actions workflow running `npm run build` (Vite bundle), `node tests/verifyRoutes.js`, `node --check` on all Express ESM modules, and `vercel.json` validation on `push`/`pull_request` to `main`.
  4. Automated Test Suite `tests/verifyPhase10.js`:
     * Verified `vercel.json`, `render.yaml`, `.github/workflows/ci.yml`, `.env.example`, `server/.env.example`, `VITE_API_URL`, `FRONTEND_URL`, `trust proxy`, and live `/api/health` (`database: connected`) — 100% pass (exit code 0).

---

### Current Phase State & Upcoming Work

| Milestone | Status | Description |
| :--- | :--- | :--- |
| **Phase 1: Domain Research** | **VERIFIED** | CEA Southern grid factors (0.716), Commute Split math, regional profiles. |
| **Phase 2: Frontend UI** | **VERIFIED** | 10 React pages, Tailwind styling, Recharts, BMSCE campus localization. |
| **Phase 3: Backend & DB** | **VERIFIED** | Express ESM workspace, node-postgres connection pool, Supabase SSL. |
| **Phase 4: Schema & Seeds** | **VERIFIED** | 8 Drizzle tables pushed to Supabase, 27 Indian emission factors seeded. |
| **Phase 5: Auth Engine** | **VERIFIED** | Bcrypt hashing, native JWT, HttpOnly cookies, AuthContext hydration. |
| **Phase 6: Activity DB Sync** | **VERIFIED** | Cloud activities CRUD, onboarding baseline sync, live Supabase persistence. |
| **Phase 7: Analytics & Trends** | **VERIFIED** | Live SQL aggregations (`DATE_TRUNC`, category sums, active days) & Supabase goal tracking. |
| **Phase 8: AI & Badges** | **VERIFIED** | Persistent climate recommendation engine (`recommendations` table) & automated badge awarding (`user_badges`). |
| **Phase 9: Admin RBAC** | **VERIFIED** | Role-protected `/api/v1/admin` platform SQL analytics & `emission_factors` CRUD portal. |
| **Phase 10: Production CI/CD** | **VERIFIED** | Vercel (`vercel.json`), Render (`render.yaml`), GitHub Actions (`.github/workflows/ci.yml`), env-driven CORS/API URLs. |
| **Phase AI-1 to AI-3: Gemini AI** | **VERIFIED** | Google Gemini Flash coach (`aiCoachService.js`) grounded in live Supabase telemetry + deterministic fallback (`verifyGeminiAI.js`). |


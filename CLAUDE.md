# devotionalsApp

Spring Boot backend for a daily-devotionals product: each user gets an
AI-generated daily "lesson" (theme, scripture reference, summary, reflection
questions, prayer, action step) and a set of scheduled reminders throughout
the day that deliver that lesson's content via email (push/SMS planned).

A React frontend lives in `frontend/` and real Firebase-based authentication
is wired up end to end — see Auth below.

## Stack

- Backend: Java 17, Spring Boot 3.3.2 (web, validation, data-jpa, mail)
- PostgreSQL + Flyway migrations (`src/main/resources/db/migration`)
- Lombok
- Scheduled jobs via `@EnableScheduling` (no queue/worker system)
- Build: Maven (`./mvnw`)
- Frontend: `frontend/` — React + Vite + TypeScript + Tailwind v4, Firebase
  Auth (email/password + Google), react-router. See `frontend/README.md`
  for setup.

## Domain model (see `V1__init.sql`)

- `users` — just id + email
- `preferences` — per-user: timezone, Bible translation, topics (JSON list),
  reminder window (start/end time), reminders-per-day count, delivery
  channels (JSON list, e.g. `["EMAIL"]`)
- `daily_lessons` — one per user per date: theme, primary scripture
  reference, summary, bullets (JSON), reflection questions (JSON), prayer,
  action step, supporting references (JSON)
- `users.firebase_uid` / `users.display_name` (added in `V2`) — link a
  local `users` row to its Firebase Auth identity
- `reminders` — one per (lesson × time-slot × channel): scheduled_at,
  channel enum (PUSH/EMAIL/SMS), title, message, status enum
  (PENDING/SENT/FAILED)
- `device_tokens` — push token registration (platform + token), not yet
  wired to an actual push sender

## Request flow

1. `DailyLessonJob` (cron `app.jobs.dailyLessonCron`, default every 15 min)
   scans all users; for each whose *local* time is 5am–10am, it calls
   `LessonService.getOrGenerate()` for today, then
   `ReminderService.scheduleRemindersForLesson()`.
   - **Known gap**: reminder scheduling has no idempotency guard — the
     comment in the code admits duplicates are possible if the job runs
     more than once inside that 5–10am local window for a user before a
     lesson exists yet, or if scheduling logic is invoked twice for the
     same lesson.
2. `LessonService.generate()` calls `AiLessonGenerator` (interface) —
   currently only `StubAiLessonGenerator`, which returns a **hardcoded**
   lesson ("Trust God with direction", Proverbs 3:5-6) regardless of input.
   **No real LLM integration exists yet.**
3. `ScriptureValidator` (`SimpleScriptureValidator`) filters supporting
   references with a naive regex (`Book 1:2` or `Book 1:2-3` shape) — no
   actual verse/book validation against a real reference list.
4. `ReminderService.scheduleRemindersForLesson()` spaces N reminders evenly
   across the user's preferred window (`TimeUtil.evenlySpacedTimes`), with
   random jitter, one row per channel per slot.
5. `ReminderDispatchJob` (cron `app.jobs.reminderDispatchCron`, default
   every minute) finds due PENDING reminders and dispatches:
   - `EMAIL` → `EmailNotificationService`, which **only logs to stdout** —
     no real SMTP send is wired despite `spring-boot-starter-mail` being a
     dependency.
   - `PUSH`/`SMS` → throws `UnsupportedOperationException`, caught and
     recorded as `FAILED`.

## API surface (`/api/...`)

- `GET /api/lessons/today`, `GET /api/lessons?from=&to=`,
  `POST /api/lessons/today/regenerate`
- `GET /api/reminders/today`
- `GET /api/preferences`, `PUT /api/preferences`
- `POST /api/device-tokens`, `DELETE /api/device-tokens/{id}`

## Auth (Firebase)

Real authentication, end to end:

- **Frontend** (`frontend/`) signs users in via the Firebase Auth JS SDK
  (email/password or Google popup — see `src/lib/AuthContext.tsx`) and
  attaches the resulting Firebase ID token as `Authorization: Bearer <token>`
  on every API call (`src/lib/api.ts`).
- **Backend** verifies that token on every `/api/**` request via
  `FirebaseTokenFilter` (a servlet filter using the Firebase Admin SDK,
  `FirebaseAuth.verifyIdToken`). Requests without a valid token get a 401
  before reaching any controller.
- `RequestUserArgumentResolver` now resolves a `RequestUser` controller
  param from the verified token's Firebase UID (not a header anyone can
  spoof). On first sighting of a UID it auto-creates the local `users` row,
  populating `firebase_uid`, `email`, and `display_name` from the token.
- `FirebaseConfig` initializes the Admin SDK from a service-account JSON
  file (`app.firebase.credentials-path` / `FIREBASE_CREDENTIALS_PATH` env
  var), falling back to Application Default Credentials
  (`GOOGLE_APPLICATION_CREDENTIALS`) if unset. **Without valid credentials,
  every request is rejected** — check the startup logs.
- CORS is opened for the frontend origin via `app.cors.allowed-origins` /
  `CORS_ALLOWED_ORIGINS` (defaults to `http://localhost:5173`).

To run this locally you need a real Firebase project (see
`frontend/README.md`) with Email/Password and Google providers enabled, a
downloaded service-account JSON for the backend, and the frontend's
`.env.local` populated with that project's web app config.

## Known gaps / stubs (worth knowing before extending)

- `AiLessonGenerator` — stub only, ignores date/translation/topics/avoid list
- `EmailNotificationService` — logs instead of sending
- Push/SMS — not implemented, fails loudly
- Reminder scheduling — not idempotent against repeated job runs
- No tests beyond a context-load smoke test
  (`DevotionalsApplicationTests`) — no frontend tests either
- `AppConfig` is an empty placeholder class
- Frontend has no device-token/push registration UI yet (backend endpoint
  exists but push delivery itself is unimplemented)

## Local dev

Backend:

```
FIREBASE_CREDENTIALS_PATH=/path/to/service-account.json ./mvnw spring-boot:run
```

Needs Postgres reachable at `jdbc:postgresql://localhost:5432/devotionals`
(user/pass `postgres`/`postgres`, see `application.yml`). Flyway runs
migrations on startup. Mail is configured against `localhost:1025`
(e.g. MailHog) but isn't actually used yet.

Frontend:

```
cd frontend
cp .env.example .env.local   # fill in Firebase web config
npm install
npm run dev
```

See `frontend/README.md` for full setup (Firebase console steps, env vars).

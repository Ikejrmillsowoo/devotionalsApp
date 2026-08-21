# devotionalsApp

Spring Boot backend for a daily-devotionals product: each user gets an
AI-generated daily "lesson" (theme, scripture reference, summary, reflection
questions, prayer, action step) and a set of scheduled reminders throughout
the day that deliver that lesson's content via email (push/SMS planned).

There is currently **no frontend** — this is API-only. There is currently
**no real authentication** — see Auth below.

## Stack

- Java 17, Spring Boot 3.3.2 (web, validation, data-jpa, mail)
- PostgreSQL + Flyway migrations (`src/main/resources/db/migration`)
- Lombok
- Scheduled jobs via `@EnableScheduling` (no queue/worker system)
- Build: Maven (`./mvnw`)

## Domain model (see `V1__init.sql`)

- `users` — just id + email
- `preferences` — per-user: timezone, Bible translation, topics (JSON list),
  reminder window (start/end time), reminders-per-day count, delivery
  channels (JSON list, e.g. `["EMAIL"]`)
- `daily_lessons` — one per user per date: theme, primary scripture
  reference, summary, bullets (JSON), reflection questions (JSON), prayer,
  action step, supporting references (JSON)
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

## Auth (dev-only stub)

`RequestUserArgumentResolver` resolves a `RequestUser` controller param from
an `X-User-Id` header (must be a UUID). If the user doesn't exist yet, it is
**silently auto-created**. There is no password/session/token auth at all —
anyone who sends a UUID can act as that user. This is fine for local dev,
**not for anything real**.

## Known gaps / stubs (worth knowing before extending)

- `AiLessonGenerator` — stub only, ignores date/translation/topics/avoid list
- `EmailNotificationService` — logs instead of sending
- Push/SMS — not implemented, fails loudly
- Reminder scheduling — not idempotent against repeated job runs
- Auth — header-based dev stub, auto-creates users
- No tests beyond a context-load smoke test
  (`DevotionalsApplicationTests`)
- No frontend/mobile client in this repo
- `AppConfig` is an empty placeholder class

## Local dev

```
./mvnw spring-boot:run
```

Needs Postgres reachable at `jdbc:postgresql://localhost:5432/devotionals`
(user/pass `postgres`/`postgres`, see `application.yml`). Flyway runs
migrations on startup. Mail is configured against `localhost:1025`
(e.g. MailHog) but isn't actually used yet.

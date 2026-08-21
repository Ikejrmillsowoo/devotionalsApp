# Daily Focus — frontend

React + Vite + TypeScript client for the devotionals API, using Firebase Auth
for real user accounts (email/password + Google).

## Setup

1. Create a Firebase project at https://console.firebase.google.com, enable
   the **Email/Password** and **Google** sign-in providers under
   Authentication → Sign-in method.
2. Register a web app in the project (Project settings → General → Your
   apps) and copy its config values.
3. Copy `.env.example` to `.env.local` and fill in the Firebase values, plus
   `VITE_API_BASE_URL` if the backend isn't at `http://localhost:8080`.
4. `npm install`
5. `npm run dev` — served at http://localhost:5173

The backend also needs Firebase Admin credentials to verify tokens — see the
root `CLAUDE.md` and `application.yml` (`app.firebase.credentials-path`).

## Structure

- `src/lib/firebase.ts` — Firebase app/auth client initialization
- `src/lib/AuthContext.tsx` — auth state + sign-in/up/out helpers
- `src/lib/api.ts` — fetch wrapper that attaches the Firebase ID token as a
  Bearer token to every backend request
- `src/pages/` — Login, Signup, Dashboard (today's lesson + reminders),
  Preferences
- `src/components/` — shared layout, auth shell, Google button

# SessionVault — Phase 1 UI + Phase 2 Supabase Auth (Next.js + Tailwind)

Mobile-first UI for the SessionVault class & meeting memory app, built from the
approved demo design. Demo data and `localStorage` for notes only. Phase 2
wires real Supabase Auth into the login screen (see below); with no Supabase
keys set, the app still runs in demo mode. No real models yet — Whisper/Qwen
integration is the Flutter phase.

## Run it locally

```bash
cd ~/workspace/sessionvault-nextjs
npm install   # only needed once (already installed)
npm run dev   # then open http://localhost:3000
```

Production build check:

```bash
npm run build
npm run start  # serves the production build on http://localhost:3000
```

## What is in here

- `src/app/page.tsx` — the whole app: Login gate, AI Setup popup, Recorder,
  Sessions, Merge for AI, Paper/Night themes.
- `src/app/data.ts` — the 4 sample sessions + Markdown (YAML frontmatter) builder.
- `src/app/globals.css` — Paper / Night theme tokens (warm cream vs near-black,
  orange-red accent).
- `src/app/layout.tsx` — metadata (title: SessionVault).

## Flow (as approved)

1. App starts on **Login**. In demo mode any email + password works; with
   Supabase connected, use **Sign in** or **Create account** on the same
   screen (email + password, stored in Supabase Auth).
2. First launch after login: **AI Setup popup** over the Recorder — Whisper
   Small ~290 MB, Qwen3.5-4B ~2.7 GB, Download models with per-model progress.
   Continue closes the popup for good; only a small **"AI ready"** chip stays.
3. Later launches (saved session in `localStorage`) go straight to the
   Recorder — no login, no popup.
4. Bottom nav is exactly **Recorder / Sessions (4) / Merge for AI (2)**.
   There is no Login tab/button on the main page and no Admin anywhere.
5. Theme toggle is icon-only and tiny: sun icon, thin divider, moon icon —
   no text label.

## Demo notes

- Recording is simulated (timer + "Simulate AI summary"); real Whisper/Qwen
  integration is Phase 2 (Flutter).
- Sessions and Merge use the 4 sample sessions; Merge defaults to the first
  two selected (2,340 + 1,760 = ~4,100 tokens).
- Reset the demo: clear `localStorage` keys `sessionvault_session`,
  `sessionvault_models_ready`, `sessionvault_theme` in the browser.

## Phase 2 — Real Supabase Auth

The login screen now uses real Supabase Auth when it is connected, and falls
back to demo mode when it is not. The design and flow did not change: Login
is the first screen only, there is no Login tab/button on the main page, the
logout button is the small icon in the top bar, the AI Setup popup appears
once after login and never again, and there is no Admin anywhere.

### 1. Create a Supabase project

1. Go to https://supabase.com/dashboard → **New project**.
2. Pick a name (e.g. `sessionvault`), a database password (save it somewhere
   safe), and the nearest region. Wait for the project to finish provisioning.
3. In the project, go to **Authentication → Providers → Email** and make sure
   Email is enabled. For the simplest first run, turn **Confirm email OFF**
   (Authentication → Providers → Email → Confirm email): new accounts can
   then sign in straight after registering. If you leave it ON, a new user
   must click the confirmation link in their inbox before signing in — the
   app tells them that on the register screen.

### 2. Create the login_logs table

1. In the Supabase dashboard, open **SQL Editor → New query**.
2. Open `supabase/login_logs.sql` in this repo, replace
   `'owner@example.com'` in the "Owner can read login logs" policy with YOUR
   OWN email address (the account you sign in with), then paste the whole
   file into the SQL editor and press **Run**.
3. Every successful sign-in then inserts one row (user_id, email,
   logged_in_at, user_agent). The app never blocks login if this table is
   missing — it just skips logging.

### 3. Turn real auth on

1. In Supabase, go to **Project Settings → API** and copy the **Project URL**
   and the **anon / public key**. (Use the anon key only — never the
   `service_role` key, and never paste keys into chat or git.)
2. Locally: copy `.env.example` to `.env.local` and fill in the two values,
   then restart `npm run dev`.
3. On Vercel: **Project → Settings → Environment Variables** → add
   `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (both
   environments: Production + Preview), then **Deployments → Redeploy**.
   These vars are inlined at build time, so the deploy must happen AFTER
   the vars are set.
4. The user pushes this folder to GitHub himself (Antigravity); Vercel
   auto-deploys from GitHub.

### Demo mode vs real mode

| | Demo mode (no env vars) | Real mode (env vars set) |
|---|---|---|
| Login screen note | "Demo mode — any email and password works. Real auth is not connected yet." | "Real auth is connected — accounts are stored in Supabase." |
| Sign in | Any email/password works locally | Supabase checks the password; wrong password shows the error under the form |
| Register | Same as sign in (demo) | "Create account" creates a real Supabase user; if email confirmation is on, the user must confirm by email first |
| Logout | Clears the local session flag | Signs out of Supabase AND clears the local flag |
| Login tracking | None | One `login_logs` row per successful sign-in |

### Password reset (Forgot password?)

The login screen has a **Forgot password?** link (sign-in mode, real auth
only). It needs no old password: Supabase emails the user a secure link, the
link opens this app, and the app shows a **Set a new password** screen that
saves the new password with `supabase.auth.updateUser()`. Two Supabase
settings matter:

- **Authentication → URL Configuration → Redirect URLs** must allowlist the
  app's URL (e.g. `https://sessionvault-nextjs.vercel.app/**`), otherwise the
  reset link falls back to the Site URL instead of the live site.
- **Site URL** should be the live site URL too, for the same reason.

There is no Admin screen in the app on purpose — an in-app admin login
invites repeated wrong-password attempts. Supervise from the Supabase
dashboard instead:

- **Authentication → Users** — who registered, when, and their last sign-in.
- **Table Editor → login_logs** — every sign-in (email, time, device/browser).
  Only the owner email you put in `login_logs.sql` can read this table.

### Files added in Phase 2

- `src/lib/supabase/config.ts` — env vars + `isSupabaseConfigured()`.
- `src/lib/supabase/client.ts` — browser client (singleton, null in demo mode).
- `src/lib/supabase/server.ts` — server client (async `cookies()`, Next.js 16).
- `src/lib/supabase/middleware.ts` — session refresh helper.
- `src/lib/supabase/login-log.ts` — best-effort `login_logs` insert.
- `src/proxy.ts` — Next.js 16 session-refresh proxy (`middleware.ts` is
  deprecated in Next.js 16; see `node_modules/next/dist/docs/01-app/
  01-getting-started/16-proxy.md`).
- `supabase/login_logs.sql` — table + RLS policies (run in the SQL editor).
- `.env.example` — the two env vars, empty placeholders only.
- `src/app/page.tsx` — real sign-in / register / sign-out; same UI and flow.

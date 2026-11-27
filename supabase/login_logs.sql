-- SessionVault — login_logs table (Phase 2)
--
-- HOW TO RUN:
--   1. In the Supabase dashboard, open your project → SQL Editor → New query.
--   2. Paste this whole file and press Run.
--   3. BEFORE running, replace 'owner@example.com' below (in the
--      "Owner can read login logs" policy) with YOUR OWN email address —
--      the account you sign in with. Only that email can read the logs.
--   4. No service_role key is needed for this. The app inserts rows with the
--      signed-in user's own session (anon key + their JWT).
--
-- WHAT IT DOES:
--   Every successful sign-in inserts one row (user_id, email, logged_in_at,
--   user_agent). The owner supervises users from the Supabase dashboard
--   (Auth > Users, plus this table) — there is no Admin screen in the app.

create table if not exists public.login_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  email text not null,
  logged_in_at timestamptz not null default now(),
  user_agent text
);

alter table public.login_logs enable row level security;

-- Any signed-in user may insert ONLY their own row (user_id must match
-- their own auth id). If someone tries to log a row for another user, the
-- insert is rejected. No update/delete policy is created on purpose, so
-- nobody can edit or delete log rows.
create policy "Users can log their own sign-ins"
  on public.login_logs
  for insert
  to authenticated
  with check (auth.uid() = user_id);

-- Only the owner can read the logs.
-- >>> REPLACE 'owner@example.com' WITH YOUR OWN EMAIL BEFORE RUNNING <<<
create policy "Owner can read login logs"
  on public.login_logs
  for select
  to authenticated
  using ((select auth.jwt() ->> 'email') = 'owner@example.com');

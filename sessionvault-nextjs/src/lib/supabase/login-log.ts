// Login tracking for the owner's supervision (no in-app Admin).
//
// On every successful sign-in the app inserts one row into the public
// `login_logs` table (see supabase/login_logs.sql — the owner must run that
// file in the Supabase SQL editor first). The owner then supervises users
// from the Supabase dashboard (Auth > Users, plus the login_logs table).
//
// Logging must never block login: if the table does not exist yet, or the
// insert is rejected, this silently does nothing and login still succeeds.

import type { SupabaseClient } from "@supabase/supabase-js";

export async function logSignIn(
  supabase: SupabaseClient,
  userId: string,
  email: string,
): Promise<void> {
  try {
    await supabase.from("login_logs").insert({
      user_id: userId,
      email,
      logged_in_at: new Date().toISOString(),
      user_agent:
        typeof navigator !== "undefined" ? navigator.userAgent : null,
    });
  } catch {
    // Ignore — login tracking is best-effort only.
  }
}

// Supabase connection settings for SessionVault (Phase 2).
//
// Only the two NEXT_PUBLIC_ vars are used — they are safe to ship to the
// browser (the anon key is a public, publishable key). Never put a
// service_role key in this app, in .env.local, or in Vercel env vars.
//
// If either var is missing or still a placeholder, the app runs in demo
// mode (any email/password works locally) and never crashes.

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

function looksLikePlaceholder(value: string): boolean {
  const v = value.trim().toLowerCase();
  return (
    v === "" ||
    v.includes("placeholder") ||
    v.includes("your_") ||
    v.includes("your-") ||
    v === "your_supabase_url" ||
    v === "your_supabase_anon_key"
  );
}

/** True only when real Supabase Auth can be used. */
export function isSupabaseConfigured(): boolean {
  return (
    !looksLikePlaceholder(SUPABASE_URL) &&
    !looksLikePlaceholder(SUPABASE_ANON_KEY)
  );
}

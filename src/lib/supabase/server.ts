// Server-side Supabase client (Server Components / Route Handlers).
//
// Next.js 16 made cookies() async, so this is an async function — always
// `await createSupabaseServer()`. Creates a fresh client per call; never
// share one across requests.

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { SUPABASE_ANON_KEY, SUPABASE_URL, isSupabaseConfigured } from "./config";

export async function createSupabaseServer() {
  if (!isSupabaseConfigured()) return null;
  const cookieStore = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // setAll was called from a Server Component, where cookies are
          // read-only. The proxy (src/proxy.ts) handles session refresh.
        }
      },
    },
  });
}

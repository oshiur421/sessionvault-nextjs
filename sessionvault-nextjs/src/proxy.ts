// Next.js 16 renamed `middleware.ts` to `proxy.ts` (same job, Node.js
// runtime — the edge runtime is NOT supported here). See
// node_modules/next/dist/docs/01-app/01-getting-started/16-proxy.md
//
// This proxy only refreshes the Supabase session cookies. It does not
// redirect or gate any page: the login screen in src/app/page.tsx is the
// auth gate, so the app still works (in demo mode) with no Supabase at all.

import { updateSession } from "@/lib/supabase/middleware";
import type { NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    // Skip Next.js internals and static files.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};

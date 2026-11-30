import { createClient } from "@supabase/supabase-js";

/**
 * Service-role client, bypasses RLS and GRANTs entirely. Only two legitimate
 * call sites: cron routes (no user session exists at all) and the admin
 * panel (src/lib/admin/*), which must call requireAdmin() first on every
 * single entry point before touching this. Never import it anywhere else.
 */
export function createAdminClient() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return createClient<any>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
}

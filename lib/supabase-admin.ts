import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Secret-key Supabase client for server code only (SEC-06). It bypasses RLS, so use it only for
 * tables that have no client policies on purpose, such as login_attempts (FF-28). Never import
 * it from a Client Component.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase URL or service role key is not set.");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

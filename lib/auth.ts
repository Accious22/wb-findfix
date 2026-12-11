import "server-only";
import { cache } from "react";
import { io } from "next/cache";
import { createClient } from "@/lib/supabase-server";
import type { Role, UserWithRole } from "@/types";

/**
 * The signed-in user with their role, or null (FF-15: session and role available to the UI).
 *
 * Reads cookies, so with Cache Components the caller must sit behind a <Suspense> boundary.
 * cache() runs it once per request even when several components call it.
 * Authorization still happens in the database (RLS); this is for routing and display.
 */
export const getCurrentUser = cache(async (): Promise<UserWithRole | null> => {
  // The Supabase client reads the clock (token expiry). io() keeps that out of the static shell.
  await io();
  const supabase = await createClient();

  // getUser() checks the session with Supabase Auth instead of trusting the cookie alone.
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user) return null;

  const [{ data: profile }, { data: roleRow }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, email, phone, area_id, is_active, created_at")
      .eq("id", auth.user.id)
      .maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", auth.user.id).maybeSingle(),
  ]);

  // A deactivated account is treated as signed out (REQ-ADM-01).
  if (!profile || !roleRow || !profile.is_active) return null;

  return { ...profile, role: roleRow.role as Role };
});

export { DASHBOARD_BY_ROLE } from "@/lib/roles";

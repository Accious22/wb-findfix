import "server-only";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase-server";

/** Result of an Admin form action, shown next to the form. */
export type AdminActionResult = { status: "idle" | "done" | "error"; message?: string };

export const IDLE: AdminActionResult = { status: "idle" };
export const done = (message: string): AdminActionResult => ({ status: "done", message });
export const failed = (message: string): AdminActionResult => ({ status: "error", message });

/**
 * The signed-in user's Supabase client if they are an active Admin, else null. Every Admin
 * action calls this first (SEC-05); RLS (is_admin()) checks the same thing again in the database.
 */
export async function adminClient() {
  const user = await getCurrentUser();
  if (user?.role !== "admin") return null;
  return createClient();
}

export const NOT_ADMIN = failed("Only an active Admin can make this change.");

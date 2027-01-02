import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Sign-in backoff (FF-28, SRS v1.1 SEC-03). Failed sign-ins are counted per email + IP address
 * pair in login_attempts (migration 0007), so failures from one address never lock the user
 * out on another address.
 *
 * Rule: the first FREE_FAILURES failures in the last 24 hours cost nothing. From then on, each
 * failure locks the pair for 1, 2, 4, 8, 16, 32 minutes after it, then 60 minutes at most. A
 * successful sign-in clears the pair.
 *
 * Order matters for parallel requests: each sign-in first records its attempt (recordAttempt),
 * then checks only the attempts recorded before it (checkLock with beforeId). A burst of
 * simultaneous requests therefore sees each other, and at most FREE_FAILURES get through. An
 * attempt that turns out not to be a wrong password (locked, success, Auth outage) is removed.
 *
 * The client passed in must use the secret key (lib/supabase-admin.ts): login_attempts has no
 * client policies. This file has no path aliases or "server-only" import so that
 * scripts/supabase/test-login-lockout.mjs can load it directly.
 */

export const FREE_FAILURES = 5;
export const MAX_LOCK_MINUTES = 60;
export const WINDOW_MS = 24 * 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;

export type LockState = { locked: false } | { locked: true; retryAfterSeconds: number };

/** Lock length after `failures` failures: 0 below FREE_FAILURES, then doubling, capped. */
export function lockMinutes(failures: number): number {
  if (failures < FREE_FAILURES) return 0;
  return Math.min(2 ** (failures - FREE_FAILURES), MAX_LOCK_MINUTES);
}

/** The lock state for one pair, from its failure times. Failures older than 24 hours are ignored. */
export function lockState(failureTimes: readonly Date[], now: Date = new Date()): LockState {
  const recent = failureTimes.filter((t) => now.getTime() - t.getTime() < WINDOW_MS);
  const minutes = lockMinutes(recent.length);
  if (minutes === 0) return { locked: false };
  const last = Math.max(...recent.map((t) => t.getTime()));
  const until = last + minutes * MINUTE_MS;
  if (until <= now.getTime()) return { locked: false };
  return { locked: true, retryAfterSeconds: Math.ceil((until - now.getTime()) / 1000) };
}

/** Lowercased, trimmed email: the key used in login_attempts. */
export const lockoutEmail = (email: string) => email.trim().toLowerCase();

/**
 * Reads the pair's recent failures and returns its lock state. With beforeId, only attempts
 * recorded before that one count (the caller's own attempt and later ones are ignored).
 */
export async function checkLock(
  admin: SupabaseClient,
  email: string,
  ip: string,
  options: { beforeId?: number; now?: Date } = {},
): Promise<LockState> {
  const now = options.now ?? new Date();
  const since = new Date(now.getTime() - WINDOW_MS).toISOString();
  let query = admin
    .from("login_attempts")
    .select("attempted_at")
    .eq("email", lockoutEmail(email))
    .eq("ip_address", ip)
    .gte("attempted_at", since);
  if (options.beforeId !== undefined) query = query.lt("id", options.beforeId);
  const { data, error } = await query.order("attempted_at", { ascending: false }).limit(FREE_FAILURES + 10);
  if (error) throw new Error(`login_attempts check failed: ${error.code ?? error.message}`);
  return lockState((data ?? []).map((row) => new Date(row.attempted_at)), now);
}

/** Records one attempt for the pair and returns its id. It stays as a failure unless removed. */
export async function recordAttempt(admin: SupabaseClient, email: string, ip: string): Promise<number> {
  const { data, error } = await admin
    .from("login_attempts")
    .insert({ email: lockoutEmail(email), ip_address: ip })
    .select("id")
    .single();
  if (error || !data) throw new Error(`login_attempts insert failed: ${error?.code ?? error?.message ?? "no row"}`);
  return data.id as number;
}

/** Removes one attempt that did not turn out to be a wrong password. */
export async function removeAttempt(admin: SupabaseClient, id: number): Promise<void> {
  const { error } = await admin.from("login_attempts").delete().eq("id", id);
  if (error) throw new Error(`login_attempts remove failed: ${error.code ?? error.message}`);
}

/** Clears the pair after a successful sign-in. */
export async function clearFailures(admin: SupabaseClient, email: string, ip: string): Promise<void> {
  const { error } = await admin.from("login_attempts").delete().eq("email", lockoutEmail(email)).eq("ip_address", ip);
  if (error) throw new Error(`login_attempts clear failed: ${error.code ?? error.message}`);
}

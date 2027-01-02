#!/usr/bin/env node
/**
 * FF-28: tests for the sign-in backoff (SEC-03) and the API rate limit (SEC-04).
 * - The backoff rule and rate limiter run without a database.
 * - login_attempts (migration 0007) is checked on the live project: no client access, and
 *   repeated failures lock only the same email + IP pair.
 * Test rows use @example.test emails and documentation IP addresses, and are deleted at the end.
 * Keys come from .env.local and are never printed.
 *
 * Needs Node 22.18 or later: it loads lib/login-lockout.ts and lib/rate-limit.ts directly.
 * Usage: node scripts/supabase/test-login-lockout.mjs
 * Apply supabase/migrations/0007_login_attempts.sql first.
 */
import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const [major, minor] = process.versions.node.split(".").map(Number);
if (major < 22 || (major === 22 && minor < 18)) {
  console.error(`Node ${process.versions.node} cannot load .ts files. Use Node 22.18 or later.`);
  process.exit(1);
}
const { checkLock, clearFailures, lockMinutes, lockState, recordAttempt, removeAttempt } = await import("../../lib/login-lockout.ts");
const { LIMITS, resetRateLimits, takeRequest } = await import("../../lib/rate-limit.ts");

try {
  process.loadEnvFile(".env.local");
} catch {
  // Variables may already be set in the environment.
}
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const secretKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !anonKey || !secretKey) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY in .env.local.");
  process.exit(1);
}
const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const service = createClient(url, secretKey, opts);
const anon = createClient(url, anonKey, opts);

let passes = 0;
let failures = 0;
const check = (ok, label) => {
  if (ok) passes += 1;
  else failures += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}`);
};
const section = (title) => console.log(`\n${title}`);
const refused = (res) => Boolean(res.error) || (Array.isArray(res.data) && res.data.length === 0);

const tag = randomBytes(4).toString("hex");
const email = `lockout-${tag}@example.test`;
const otherEmail = `lockout-${tag}-b@example.test`;
const IP_A = "192.0.2.10"; // documentation addresses (RFC 5737)
const IP_B = "198.51.100.20";

try {
  section("backoff rule (SEC-03)");
  check([0, 1, 4].every((n) => lockMinutes(n) === 0), "the first 4 failures cost nothing");
  check([5, 6, 7, 10, 11, 30].map(lockMinutes).join() === "1,2,4,32,60,60", "then 1, 2, 4 ... minutes, capped at 60");
  const now = new Date();
  check(!lockState([new Date(now.getTime() - 25 * 3600e3)], now).locked, "failures older than 24 hours are ignored");

  section("rate limit (SEC-04)");
  resetRateLimits();
  let last;
  for (let i = 0; i <= LIMITS.ai; i += 1) last = takeRequest(IP_A, "ai", 0);
  check(!last.allowed && last.retryAfterSeconds === 60, `AI route: request ${LIMITS.ai + 1} in a minute gets 429`);
  check(takeRequest(IP_B, "ai", 0).allowed, "another IP address is not limited");
  resetRateLimits();

  section("login_attempts access (SRS Section 6)");
  const anonRead = await anon.from("login_attempts").select("id");
  check(refused(anonRead), "anon reads nothing");
  const anonWrite = await anon.from("login_attempts").insert({ email, ip_address: IP_A }).select();
  check(refused(anonWrite), "anon cannot insert a failure (cannot lock someone out)");
  const anonClear = await anon.from("login_attempts").delete().eq("email", email).select();
  check(refused(anonClear), "anon cannot delete (cannot clear a lock)");

  section("repeated failed sign-ins (SEC-03)");
  for (let i = 1; i <= 4; i += 1) await recordAttempt(service, email, IP_A);
  check(!(await checkLock(service, email, IP_A)).locked, "4 failures: still allowed");
  await recordAttempt(service, email.toUpperCase(), IP_A);
  const locked = await checkLock(service, email, IP_A);
  check(locked.locked && locked.retryAfterSeconds > 0 && locked.retryAfterSeconds <= 60, "5th failure locks the pair for up to 1 minute (email case ignored)");
  check(!(await checkLock(service, email, IP_B)).locked, "the same email from another IP address is not locked");
  check(!(await checkLock(service, otherEmail, IP_A)).locked, "another email from the same IP address is not locked");
  const sixth = await recordAttempt(service, email, IP_A);
  check((await checkLock(service, email, IP_A, { beforeId: sixth })).locked, "an attempt sees only the attempts before it and is locked");
  const longer = await checkLock(service, email, IP_A);
  check(longer.locked && longer.retryAfterSeconds > 60, "6th failure: the lock grows to 2 minutes");
  await removeAttempt(service, sixth);
  const back = await checkLock(service, email, IP_A);
  check(back.locked && back.retryAfterSeconds <= 60, "a removed attempt (locked, not a failure) does not grow the lock");

  section("simultaneous sign-ins (burst)");
  const burstEmail = `lockout-${tag}-burst@example.test`;
  const ids = await Promise.all(Array.from({ length: 12 }, () => recordAttempt(service, burstEmail, IP_B)));
  const states = await Promise.all(ids.map((id) => checkLock(service, burstEmail, IP_B, { beforeId: id })));
  const through = states.filter((s) => !s.locked).length;
  check(through === 5, `12 simultaneous attempts: only 5 get through to Supabase Auth (got ${through})`);
  await clearFailures(service, email, IP_A);
  check(!(await checkLock(service, email, IP_A)).locked, "a successful sign-in clears the pair");
} catch (error) {
  check(false, `unexpected error: ${error.message}`);
} finally {
  const cleanup = await service.from("login_attempts").delete().like("email", `lockout-${tag}%`);
  check(!cleanup.error, "cleanup: test rows deleted");
}

console.log(`\n${passes} passed, ${failures} failed.`);
process.exit(failures ? 1 : 0);

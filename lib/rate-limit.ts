/**
 * API rate limit (FF-28, SRS v1.1 SEC-04), used by proxy.ts for /api/* requests. A fixed
 * one-minute window per client IP and route group; the AI route has the tighter limit because
 * every call costs money (SEC-04 "especially the AI route").
 *
 * Best effort by design (PM decision 7, 2027-01-01): counts live in this server instance's
 * memory, so on Vercel each instance counts separately and a restart resets them. The Next.js
 * proxy docs also warn against relying on shared globals. Sign-in protection does not depend on
 * this: it uses login_attempts in the database (SEC-03). No path aliases here, so a Node script
 * can load this file directly.
 */

export const WINDOW_MS = 60 * 1000;
export const LIMITS = { ai: 10, api: 60 } as const;
const MAX_KEYS = 10_000;

type Bucket = { windowStart: number; count: number };
const buckets = new Map<string, Bucket>();

export type RateResult = { allowed: true; remaining: number } | { allowed: false; retryAfterSeconds: number };

/** The route group for an /api path: the AI route or everything else. */
export const rateGroup = (pathname: string): keyof typeof LIMITS => (pathname.startsWith("/api/ai/") ? "ai" : "api");

/** Counts one request for the IP and group, and says whether it is allowed. */
export function takeRequest(ip: string, group: keyof typeof LIMITS, now: number = Date.now()): RateResult {
  if (buckets.size > MAX_KEYS) {
    for (const [key, b] of buckets) if (now - b.windowStart >= WINDOW_MS) buckets.delete(key);
    if (buckets.size > MAX_KEYS) buckets.clear();
  }
  const key = `${group}:${ip}`;
  const limit = LIMITS[group];
  let bucket = buckets.get(key);
  if (!bucket || now - bucket.windowStart >= WINDOW_MS) {
    bucket = { windowStart: now, count: 0 };
    buckets.set(key, bucket);
  }
  bucket.count += 1;
  if (bucket.count > limit) {
    return { allowed: false, retryAfterSeconds: Math.ceil((bucket.windowStart + WINDOW_MS - now) / 1000) };
  }
  return { allowed: true, remaining: limit - bucket.count };
}

/** Clears all counts. For tests only. */
export function resetRateLimits(): void {
  buckets.clear();
}

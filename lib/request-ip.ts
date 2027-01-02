import { isIP } from "node:net";

/**
 * Used when a request has no usable address, so all such requests share one bucket and can
 * lock each other out. On Vercel the address is always present; this is for local or other hosts.
 */
export const UNKNOWN_IP = "0.0.0.0";

/**
 * The client's IP address (FF-28: SEC-03 login backoff and SEC-04 rate limit). On Vercel,
 * x-forwarded-for is overwritten with the visitor's public address and cannot be spoofed; the
 * first entry is the client. Anything that is not a valid IP falls back to UNKNOWN_IP.
 */
export function clientIp(headers: Headers): string {
  const candidate = (headers.get("x-forwarded-for") ?? headers.get("x-real-ip") ?? "").split(",")[0].trim();
  return isIP(candidate) ? candidate : UNKNOWN_IP;
}

import type { Role } from "@/types";

/**
 * Role routing rules (REQ-AUTH-02). No server-only import, so proxy.ts can use it.
 * Routing is a convenience; authorization is enforced by RLS in the database.
 */

/** The dashboard path for each role. */
export const DASHBOARD_BY_ROLE: Record<Role, string> = {
  customer: "/customer",
  technician: "/technician",
  coordinator: "/coordinator",
  admin: "/admin",
};

/** Pages any signed-in user may open, whatever their role. */
export const SIGNED_IN_PATHS = ["/profile"];

/** Pages for signed-out users; a signed-in user is sent to their dashboard instead. */
export const SIGNED_OUT_PATHS = ["/login", "/register"];

const matches = (pathname: string, base: string) =>
  pathname === base || pathname.startsWith(`${base}/`);

/** The role that owns a module path, or null when the path belongs to no role. */
export function roleForPath(pathname: string): Role | null {
  for (const [role, base] of Object.entries(DASHBOARD_BY_ROLE) as [Role, string][]) {
    if (matches(pathname, base)) return role;
  }
  return null;
}

export const isSignedInPath = (pathname: string) => SIGNED_IN_PATHS.some((p) => matches(pathname, p));
export const isSignedOutPath = (pathname: string) => SIGNED_OUT_PATHS.some((p) => matches(pathname, p));

/**
 * A safe "next" target after login: a same-site path only, never another origin
 * ("//evil.com" and "/\evil.com" are rejected).
 */
export function safeNextPath(next: string | null | undefined): string | null {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return null;
  return next;
}

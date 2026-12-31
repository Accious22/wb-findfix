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
 * Where a user goes after signing in: their ?next= page when their role may open it,
 * otherwise their own dashboard.
 */
export function destinationAfterLogin(role: Role, next: string | null | undefined): string {
  const path = safeNextPath(next);
  if (!path) return DASHBOARD_BY_ROLE[role];
  const pathname = path.split(/[?#]/)[0];
  const owner = roleForPath(pathname);
  const allowed = !isSignedOutPath(pathname) && (owner === null || owner === role);
  return allowed ? path : DASHBOARD_BY_ROLE[role];
}

const LOCAL_ORIGIN = "http://local.invalid";

/**
 * A safe "next" target after login: a same-site path only, never another origin
 * (rejects "//evil.com", "/\evil.com", and control-character bypasses like "/\t/evil.com").
 */
export function safeNextPath(next: string | null | undefined): string | null {
  if (!next || !next.startsWith("/") || /[\u0000-\u001f\u007f]/.test(next)) return null;
  let url: URL;
  try {
    url = new URL(next, LOCAL_ORIGIN);
  } catch {
    return null;
  }
  if (url.origin !== LOCAL_ORIGIN) return null;
  const path = `${url.pathname}${url.search}${url.hash}`;
  if (!path.startsWith("/") || path.startsWith("//") || path.startsWith("/\\")) return null;
  return path;
}

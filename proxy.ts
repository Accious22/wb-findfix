import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import type { Role } from "@/types";
import { rateGroup, takeRequest } from "@/lib/rate-limit";
import { clientIp } from "@/lib/request-ip";
import {
  DASHBOARD_BY_ROLE,
  isSignedInPath,
  isSignedOutPath,
  roleForPath,
  safeNextPath,
} from "@/lib/roles";

/**
 * Refreshes the Supabase session (FF-15) and routes each user by role (FF-13, REQ-AUTH-02):
 * - Signed out on a module page or /profile: go to /login?next=<path>.
 * - Signed in on another role's module page: go to their own dashboard.
 * - Signed in on /login or /register: go to their dashboard (or a safe ?next= path).
 * - A deactivated account (REQ-ADM-01) or one with no role is treated as signed out.
 *
 * - /api/* requests are rate-limited per IP address (FF-28, SEC-04) and get a 429 when over.
 *
 * This is routing only. RLS in the database still decides what data each user can read or
 * change, and every Server Action re-checks the session itself.
 */
export async function proxy(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith("/api/")) return limitApi(request);

  let response = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return response;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  // Refreshes an expired access token and writes the new cookies to the response.
  // getUser() validates the token with Supabase Auth instead of trusting the cookie.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname, search } = request.nextUrl;
  const moduleRole = roleForPath(pathname);
  const needsSession = moduleRole !== null || isSignedInPath(pathname);
  const signedOutPage = isSignedOutPath(pathname);

  // Public pages need no role lookup.
  if (!needsSession && !signedOutPage) return response;

  const role = user ? await activeRole(supabase, user.id) : null;

  // Redirects must carry the refreshed session cookies, or the user is signed out next request.
  const redirectTo = (path: string) => {
    const target = NextResponse.redirect(new URL(path, request.url));
    response.cookies.getAll().forEach((cookie) => target.cookies.set(cookie));
    return target;
  };

  if (!role) {
    if (needsSession) {
      const login = new URLSearchParams({ next: `${pathname}${search}` });
      return redirectTo(`/login?${login}`);
    }
    return response;
  }

  if (signedOutPage) {
    const next = safeNextPath(request.nextUrl.searchParams.get("next"));
    const nextRole = next ? roleForPath(next.split("?")[0]) : null;
    // Honour ?next= only when this user may open it.
    const allowed = next && (nextRole === null || nextRole === role);
    return redirectTo(allowed ? next : DASHBOARD_BY_ROLE[role]);
  }

  if (moduleRole && moduleRole !== role) return redirectTo(DASHBOARD_BY_ROLE[role]);

  return response;
}

/** The user's role if their profile is active, otherwise null. RLS lets users read their own rows. */
async function activeRole(
  supabase: ReturnType<typeof createServerClient>,
  userId: string,
): Promise<Role | null> {
  const [{ data: profile }, { data: roleRow }] = await Promise.all([
    supabase.from("profiles").select("is_active").eq("id", userId).maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", userId).maybeSingle(),
  ]);
  if (!profile?.is_active || !roleRow) return null;
  return roleRow.role as Role;
}

// SEC-04: API routes get only the rate limit here. They check the session themselves.
function limitApi(request: NextRequest) {
  const result = takeRequest(clientIp(request.headers), rateGroup(request.nextUrl.pathname));
  if (result.allowed) return NextResponse.next();
  return NextResponse.json(
    { error: "Too many requests. Please wait a moment and try again." },
    { status: 429, headers: { "Retry-After": String(result.retryAfterSeconds) } },
  );
}

export const config = {
  // Skip static files and images. API routes are included for the rate limit (SEC-04).
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};

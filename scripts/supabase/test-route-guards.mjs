#!/usr/bin/env node
/**
 * FF-13: tests role-based route guards (proxy.ts) and the profile page against a running app.
 *
 * Creates four temporary users (customer, technician, coordinator, admin), signs in as each to
 * get real @supabase/ssr session cookies, requests every module page, /profile, and /login
 * without following redirects, then checks where each one is sent. Also saves a profile edit
 * through RLS. Deletes the users at the end. Keys come from .env.local and are never printed.
 *
 * Usage: start the app (npm run dev), then
 *   node scripts/supabase/test-route-guards.mjs [baseUrl]   (default http://localhost:3000)
 */
import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";

try {
  process.loadEnvFile(".env.local");
} catch {
  console.error("FAIL  .env.local not found.");
  process.exit(1);
}

const base = process.argv[2] ?? "http://localhost:3000";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const secretKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !publishableKey || !secretKey) {
  console.error("FAIL  Supabase variables missing in .env.local.");
  process.exit(1);
}

const admin = createClient(url, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });
const ROLES = ["customer", "technician", "coordinator", "admin"];
const DASHBOARD = { customer: "/customer", technician: "/technician", coordinator: "/coordinator", admin: "/admin" };

let failures = 0;
const check = (ok, msg) => {
  if (ok) console.log(`PASS  ${msg}`);
  else {
    failures++;
    console.log(`FAIL  ${msg}`);
  }
};

const stamp = Date.now();
const created = [];
let tempAreaId = null;

/** Creates a user with a role and returns the session cookies the app would set. */
async function sessionFor(role) {
  const email = `ff13-${role}-${stamp}@example.com`;
  const password = randomBytes(24).toString("base64url");
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: `Test ${role}` },
  });
  if (error) throw new Error(`create ${role}: ${error.message}`);
  created.push(data.user.id);
  if (role !== "customer") {
    const up = await admin.from("user_roles").update({ role }).eq("user_id", data.user.id);
    if (up.error) throw new Error(`set role ${role}: ${up.error.message}`);
  }

  const jar = new Map();
  const ssr = createServerClient(url, publishableKey, {
    cookies: {
      getAll: () => [...jar].map(([name, value]) => ({ name, value })),
      setAll: (list) => list.forEach(({ name, value }) => (value ? jar.set(name, value) : jar.delete(name))),
    },
  });
  const signIn = await ssr.auth.signInWithPassword({ email, password });
  if (signIn.error) throw new Error(`sign in ${role}: ${signIn.error.message}`);
  const cookie = [...jar].map(([n, v]) => `${n}=${v}`).join("; ");
  return { id: data.user.id, cookie, ssr };
}

const baseOrigin = new URL(base).origin;

/** Requests a path without following redirects; returns the status and redirect path (or full URL if off-site). */
async function visit(path, cookie) {
  const res = await fetch(new URL(path, base), { redirect: "manual", headers: cookie ? { cookie } : {} });
  const loc = res.headers.get("location");
  if (!loc) return { status: res.status, location: null };
  const resolved = new URL(loc, base);
  const location = resolved.origin === baseOrigin ? resolved.pathname + resolved.search : resolved.href;
  return { status: res.status, location };
}

try {
  const ping = await fetch(base).catch(() => null);
  if (!ping) throw new Error(`app not reachable at ${base}; start it with npm run dev`);

  // Signed out
  for (const path of ["/customer", "/admin", "/profile"]) {
    const r = await visit(path);
    check(r.location === `/login?next=${encodeURIComponent(path)}`, `signed out: ${path} redirects to /login?next=${path}`);
  }
  const loginOut = await visit("/login");
  check(loginOut.status === 200, "signed out: /login opens");

  const sessions = {};
  for (const role of ROLES) sessions[role] = await sessionFor(role);

  for (const role of ROLES) {
    const { cookie } = sessions[role];
    const own = await visit(DASHBOARD[role], cookie);
    check(own.status === 200, `${role}: own dashboard ${DASHBOARD[role]} opens`);
    for (const other of ROLES.filter((r) => r !== role)) {
      const r = await visit(`${DASHBOARD[other]}/anything`, cookie);
      check(r.location === DASHBOARD[role], `${role}: ${DASHBOARD[other]}/anything redirects to ${DASHBOARD[role]}`);
    }
    const profile = await visit("/profile", cookie);
    check(profile.status === 200, `${role}: /profile opens`);
    const login = await visit("/login", cookie);
    check(login.location === DASHBOARD[role], `${role}: /login redirects to ${DASHBOARD[role]}`);
  }

  // ?next= is honoured only for a page the user may open, and never for another site
  const c = sessions.customer.cookie;
  check((await visit("/login?next=/profile", c)).location === "/profile", "customer: /login?next=/profile goes to /profile");
  check((await visit("/login?next=/admin", c)).location === "/customer", "customer: /login?next=/admin goes to /customer");
  check((await visit("/login?next=//evil.example", c)).location === "/customer", "customer: /login?next=//evil.example stays on site");
  check((await visit("/login?next=/%5Cevil.example", c)).location === "/customer", "customer: /login?next=/\\evil.example stays on site");
  check((await visit("/login?next=/%09/evil.example", c)).location === "/customer", "customer: /login?next=/<tab>/evil.example stays on site");
  check((await visit("/login?next=/%0A/evil.example", c)).location === "/customer", "customer: /login?next=/<newline>/evil.example stays on site");
  check((await visit("/login?next=https://evil.example", c)).location === "/customer", "customer: /login?next=https://evil.example stays on site");

  // Profile edit through RLS (name, normalized phone, and barangay from service_areas)
  const areaRes = await admin
    .from("service_areas")
    .insert({ name: `FF13 Test Barangay ${stamp}`, city: "Test City", is_active: true })
    .select("id")
    .single();
  if (areaRes.error) throw new Error(`create temp service_area: ${areaRes.error.message}`);
  tempAreaId = areaRes.data.id;

  const tech = sessions.technician;
  const save = await tech.ssr
    .from("profiles")
    .update({ full_name: "Ramon Santos", phone: "+639171234567", area_id: tempAreaId })
    .eq("id", tech.id)
    .select("full_name, phone, area_id");
  check(
    !save.error &&
      save.data?.[0]?.full_name === "Ramon Santos" &&
      save.data?.[0]?.phone === "+639171234567" &&
      save.data?.[0]?.area_id === tempAreaId,
    "technician: edits own name, normalized phone, and barangay",
  );
  const other = await tech.ssr.from("profiles").update({ full_name: "Hacked" }).eq("id", sessions.customer.id).select("id");
  check(!other.error && other.data.length === 0, "technician: cannot edit another user's profile");

  // Deactivated account is treated as signed out
  await admin.from("profiles").update({ is_active: false }).eq("id", sessions.coordinator.id);
  const off = await visit("/coordinator", sessions.coordinator.cookie);
  check(off.location?.startsWith("/login?next="), "deactivated coordinator: /coordinator redirects to /login");
} catch (error) {
  check(false, error.message);
} finally {
  if (tempAreaId) {
    const delArea = await admin.from("service_areas").delete().eq("id", tempAreaId);
    if (delArea.error) check(false, `cleanup: temp service_area not deleted (${delArea.error.message})`);
  }
  for (const id of created) {
    const del = await admin.auth.admin.deleteUser(id);
    if (del.error) check(false, `cleanup: user not deleted (${del.error.message})`);
  }
  if (created.length) {
    const left = await admin.from("profiles").select("id").in("id", created);
    check(!left.error && left.data.length === 0, "cleanup: test users and their profiles deleted");
  }
}

console.log(failures ? `\n${failures} check(s) failed.` : "\nAll checks passed.");
process.exit(failures ? 1 : 0);

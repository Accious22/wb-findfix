#!/usr/bin/env node
/**
 * FF-85: tests Admin user management on the live project (migration 0008, plus the audit log of
 * 0005 when it is applied). Creates a temporary Admin, Coordinator, and Customer, then checks:
 * only an Admin changes roles and account status, a deactivated and banned user cannot sign in,
 * reactivation restores sign-in, and each change is audited with the Admin as actor.
 * Deletes its users at the end. Keys come from .env.local and are never printed.
 *
 * Usage: node scripts/supabase/test-admin-users.mjs
 */
import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

try {
  process.loadEnvFile(".env.local");
} catch {
  console.error("FAIL  .env.local not found.");
  process.exit(1);
}
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const secretKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !publishableKey || !secretKey) {
  console.error("FAIL  Supabase variables missing in .env.local.");
  process.exit(1);
}

const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const service = createClient(url, secretKey, opts);
let passes = 0;
let failures = 0;
const check = (ok, msg) => {
  if (ok) passes += 1;
  else failures += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${msg}`);
};
const section = (title) => console.log(`\n-- ${title}`);
const tag = `ff85-${Date.now()}`;
const created = [];

async function makeUser(label, role) {
  const email = `${tag}-${label}@example.test`;
  const password = randomBytes(24).toString("base64url");
  const { data, error } = await service.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: `Test ${label}` },
  });
  if (error) throw new Error(`create ${label}: ${error.message}`);
  created.push(data.user.id);
  if (role !== "customer") {
    const set = await service.from("user_roles").update({ role }).eq("user_id", data.user.id);
    if (set.error) throw new Error(`role ${label}: ${set.error.message}`);
  }
  const client = createClient(url, publishableKey, opts);
  const signIn = await client.auth.signInWithPassword({ email, password });
  if (signIn.error) throw new Error(`sign in ${label}: ${signIn.error.message}`);
  return { id: data.user.id, email, password, client };
}

const signInAgain = (user) =>
  createClient(url, publishableKey, opts).auth.signInWithPassword({ email: user.email, password: user.password });

try {
  const boss = await makeUser("admin", "admin");
  const coord = await makeUser("coord", "coordinator");
  const cust = await makeUser("cust", "customer");
  const auditOn = !(await service.from("audit_log").select("id").limit(1)).error;

  section("list and search (REQ-ADM-01)");
  const list = await boss.client
    .from("profiles")
    .select("id, email, is_active, user_roles!user_roles_user_id_fkey(role)")
    .ilike("email", `%${tag}%`);
  check(!list.error && list.data?.length === 3 && list.data.every((p) => p.user_roles), "the admin lists the test users with their roles " + (list.error?.message ?? ""));

  section("role changes (REQ-ADM-02)");
  const promote = await boss.client.rpc("assign_role", { target_user: cust.id, new_role: "coordinator" });
  const promoted = await service.from("user_roles").select("role").eq("user_id", cust.id).single();
  check(!promote.error && promoted.data?.role === "coordinator", "the admin changes a role");
  const coordTry = await coord.client.rpc("assign_role", { target_user: cust.id, new_role: "admin" });
  check(Boolean(coordTry.error), "a coordinator cannot change a role");
  await boss.client.rpc("assign_role", { target_user: cust.id, new_role: "customer" });

  section("deactivate and reactivate (REQ-ADM-01)");
  const selfOff = await boss.client.rpc("set_account_active", { target_user: boss.id, active: false });
  check(Boolean(selfOff.error), "the admin cannot deactivate their own account");
  const coordOff = await coord.client.rpc("set_account_active", { target_user: cust.id, active: false });
  check(coordOff.error?.code === "42501", "a coordinator cannot deactivate an account");
  const off = await boss.client.rpc("set_account_active", { target_user: cust.id, active: false });
  check(!off.error, "the admin deactivates an account " + (off.error?.message ?? ""));
  const stillData = await cust.client.from("profiles").select("id").eq("id", cust.id);
  check(!stillData.error && stillData.data?.length === 1, "(own profile still readable while the token lasts)");
  const roleNow = await cust.client.rpc("current_app_role");
  check(roleNow.data === null, "a deactivated user has no role, so RLS gives no access");
  // Same call the app makes in setAccountActive().
  await service.auth.admin.updateUserById(cust.id, { ban_duration: "876000h" });
  const blocked = await signInAgain(cust);
  check(blocked.error?.code === "user_banned", `a deactivated user cannot sign in (${blocked.error?.code ?? "signed in!"})`);
  const on = await boss.client.rpc("set_account_active", { target_user: cust.id, active: true });
  await service.auth.admin.updateUserById(cust.id, { ban_duration: "none" });
  const back = await signInAgain(cust);
  check(!on.error && !back.error, "after reactivation the user signs in again");

  section("audit log (REQ-ADM-05)");
  if (!auditOn) {
    console.log("SKIP  audit_log not applied yet (migration 0005)");
  } else {
    const rows = await service
      .from("audit_log")
      .select("action, actor_id, new_data")
      .eq("record_id", cust.id)
      .order("id");
    const actions = (rows.data ?? []).filter((r) => r.actor_id === boss.id).map((r) => r.action);
    check(actions.filter((a) => a === "role_change").length === 2, "both role changes audited with the admin as actor");
    check(actions.filter((a) => a === "account_status_change").length === 2, "deactivate and reactivate audited with the admin as actor");
  }
} catch (error) {
  check(false, `unexpected error: ${error.message}`);
} finally {
  for (const id of created) await service.auth.admin.deleteUser(id);
  const left = await service.from("profiles").select("id").in("id", created.length ? created : ["00000000-0000-0000-0000-000000000000"]);
  check(!left.error && left.data.length === 0, "cleanup: test users deleted");
}

console.log(`\n${passes} passed, ${failures} failed.`);
process.exit(failures ? 1 : 0);

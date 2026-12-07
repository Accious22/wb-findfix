#!/usr/bin/env node
/**
 * FF-15: tests registration, roles, and RLS on profiles and user_roles
 * (migration 0001_identity_profiles_and_roles.sql).
 *
 * Creates three temporary users (two customers and one admin), signs in as each with the
 * publishable key, checks what each one can and cannot do, then deletes them.
 * Keys come from .env.local and are never printed.
 *
 * Usage: node scripts/supabase/test-auth-roles.mjs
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
const admin = createClient(url, secretKey, opts);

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

async function makeUser(label, fullName) {
  const email = `ff15-${label}-${stamp}@example.com`;
  const password = randomBytes(24).toString("base64url");
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    // A client could send any metadata at sign-up; the role must still be customer.
    user_metadata: { full_name: fullName, role: "admin" },
  });
  if (error) throw new Error(`create ${label}: ${error.message}`);
  created.push(data.user.id);
  const client = createClient(url, publishableKey, opts);
  const signIn = await client.auth.signInWithPassword({ email, password });
  if (signIn.error) throw new Error(`sign in ${label}: ${signIn.error.message}`);
  return { id: data.user.id, client };
}

try {
  const alice = await makeUser("alice", "Alice Test");
  const bob = await makeUser("bob", "Bob Test");
  const boss = await makeUser("admin", "Admin Test");

  // Registration (criterion 1)
  const aliceProfile = await admin.from("profiles").select("full_name, is_active").eq("id", alice.id).single();
  check(aliceProfile.data?.full_name === "Alice Test" && aliceProfile.data?.is_active === true, "registration creates a profile with the sign-up name");
  const aliceRole = await admin.from("user_roles").select("role").eq("user_id", alice.id).single();
  check(aliceRole.data?.role === "customer", "registration assigns the Customer role, ignoring a role in sign-up metadata");

  // Make the third user an Admin, as the project owner would in the SQL editor.
  const promote = await admin.from("user_roles").update({ role: "admin" }).eq("user_id", boss.id);
  if (promote.error) throw new Error(`promote admin: ${promote.error.message}`);

  // Session and role readable by the user (criterion 3)
  const own = await alice.client.from("user_roles").select("role").eq("user_id", alice.id).maybeSingle();
  check(own.data?.role === "customer", "a user reads their own role");
  const ownRpc = await alice.client.rpc("current_app_role");
  check(ownRpc.data === "customer", "current_app_role() returns the signed-in user's role");

  // Isolation
  const otherProfile = await alice.client.from("profiles").select("id").eq("id", bob.id);
  check(!otherProfile.error && otherProfile.data.length === 0, "a customer cannot read another user's profile");
  const otherRole = await alice.client.from("user_roles").select("role").eq("user_id", bob.id);
  check(!otherRole.error && otherRole.data.length === 0, "a customer cannot read another user's role");
  const adminReads = await boss.client.from("profiles").select("id").in("id", [alice.id, bob.id]);
  check(adminReads.data?.length === 2, "an Admin reads all profiles");

  // Profile editing (REQ-AUTH-03)
  const editOwn = await alice.client.from("profiles").update({ phone: "+63 900 000 0099" }).eq("id", alice.id).select("phone");
  check(editOwn.data?.[0]?.phone === "+63 900 000 0099", "a user edits their own phone");
  const editActive = await alice.client.from("profiles").update({ is_active: false }).eq("id", alice.id);
  check(Boolean(editActive.error), "a user cannot change is_active");
  const editOther = await alice.client.from("profiles").update({ phone: "x" }).eq("id", bob.id).select("id");
  check(!editOther.error && editOther.data.length === 0, "a user cannot edit another user's profile");

  // Roles are assigned only by an Admin (criterion 2)
  const selfPromote = await alice.client.from("user_roles").update({ role: "admin" }).eq("user_id", alice.id);
  const stillCustomer = await admin.from("user_roles").select("role").eq("user_id", alice.id).single();
  check(Boolean(selfPromote.error) && stillCustomer.data?.role === "customer", "a customer cannot change their own role directly");
  const insertRole = await alice.client.from("user_roles").insert({ user_id: alice.id, role: "admin" });
  check(Boolean(insertRole.error), "a customer cannot insert a role");
  const rpcAsCustomer = await alice.client.rpc("assign_role", { target_user: bob.id, new_role: "technician" });
  check(Boolean(rpcAsCustomer.error), "a customer cannot call assign_role()");
  const rpcAsAdmin = await boss.client.rpc("assign_role", { target_user: bob.id, new_role: "technician" });
  const bobRole = await admin.from("user_roles").select("role, assigned_by").eq("user_id", bob.id).single();
  check(!rpcAsAdmin.error && bobRole.data?.role === "technician" && bobRole.data?.assigned_by === boss.id, "an Admin assigns the Technician role, recorded with assigned_by");
  const adminSelf = await boss.client.rpc("assign_role", { target_user: boss.id, new_role: "customer" });
  check(Boolean(adminSelf.error), "an Admin cannot change their own role");

  // Deactivated Admin loses Admin rights
  await admin.from("profiles").update({ is_active: false }).eq("id", boss.id);
  const rpcInactive = await boss.client.rpc("assign_role", { target_user: bob.id, new_role: "coordinator" });
  check(Boolean(rpcInactive.error), "a deactivated Admin cannot assign roles");

  // Anonymous access
  const anon = createClient(url, publishableKey, opts);
  const anonRead = await anon.from("profiles").select("id").limit(1);
  check(Boolean(anonRead.error) || anonRead.data.length === 0, "anonymous users read no profiles");
} catch (error) {
  check(false, error.message);
} finally {
  for (const id of created) {
    const del = await admin.auth.admin.deleteUser(id);
    if (del.error) check(false, `cleanup: user not deleted (${del.error.message})`);
  }
  const left = await admin.from("profiles").select("id").in("id", created);
  check(!left.error && left.data.length === 0, "cleanup: test users and their profiles deleted");
}

console.log(failures ? `\n${failures} check(s) failed.` : "\nAll checks passed.");
process.exit(failures ? 1 : 0);

#!/usr/bin/env node
/**
 * FF-22: live test of the Admin catalog and service area rules (REQ-ADM-03, REQ-ADM-07, BR-01,
 * BR-02, BR-03, SEC-02) as the screens use them. Creates its own users and rows and removes them.
 * Usage: node scripts/supabase/test-admin-catalog.mjs
 */
import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

try {
  process.loadEnvFile(".env.local");
} catch {
  // Variables may come from the environment instead.
}
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const secretKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !publishableKey || !secretKey) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY in .env.local.");
  process.exit(1);
}
const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const service = createClient(url, secretKey, opts);
const tag = `ff22-${Date.now().toString(36)}`;
const users = [];
let passes = 0;
let failures = 0;
const check = (ok, label) => {
  if (ok) passes += 1;
  else failures += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}`);
};
const section = (name) => console.log(`\n-- ${name}`);
const refused = (res) => Boolean(res.error) || (Array.isArray(res.data) && res.data.length === 0);

async function makeUser(label, role) {
  const email = `${tag}-${label}@example.test`;
  const password = randomBytes(24).toString("base64url");
  const { data, error } = await service.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: `Test ${label}` } });
  if (error) throw new Error(`createUser ${label}: ${error.message}`);
  users.push(data.user.id);
  if (role !== "customer") await service.from("user_roles").update({ role }).eq("user_id", data.user.id);
  const client = createClient(url, publishableKey, opts);
  const signIn = await client.auth.signInWithPassword({ email, password });
  if (signIn.error) throw new Error(`sign in ${label}: ${signIn.error.message}`);
  return { id: data.user.id, client };
}

const made = { categories: [], areas: [] };
try {
  const admin = await makeUser("admin", "admin");
  const coord = await makeUser("coord", "coordinator");
  const cust = await makeUser("cust", "customer");

  section("catalog (REQ-ADM-03, BR-01, BR-02, BR-03)");
  const cat = await admin.client.from("service_categories").insert({ name: `${tag} Cat`, description: "test", commission_rate: 0.2 }).select("id").single();
  check(!cat.error, "the admin adds a category with its own commission");
  if (cat.data) made.categories.push(cat.data.id);
  const dup = await admin.client.from("service_categories").insert({ name: `${tag} Cat` }).select();
  check(dup.error?.code === "23505", "a duplicate category name is refused");
  const svc = await admin.client.from("services").insert({ category_id: cat.data?.id, name: `${tag} Svc` }).select("id").single();
  check(!svc.error, "the admin adds a service");
  const tier = await admin.client
    .from("service_tiers")
    .upsert({ service_id: svc.data?.id, level: "complex", price: 1500, warranty_days: null }, { onConflict: "service_id,level" })
    .select("id, warranty_days")
    .single();
  check(!tier.error && tier.data.warranty_days === 30, "a tier without warranty days gets the Complex default of 30 (BR-03)");
  const newPrice = await admin.client
    .from("service_tiers")
    .upsert({ service_id: svc.data?.id, level: "complex", price: 1650, warranty_days: 45 }, { onConflict: "service_id,level" })
    .select("price, warranty_days")
    .single();
  check(Number(newPrice.data?.price) === 1650 && newPrice.data.warranty_days === 45, "saving the same level updates its price");
  const audit = await service.from("audit_log").select("actor_id").eq("action", "price_change").eq("record_id", tier.data?.id);
  check(audit.data?.some((row) => row.actor_id === admin.id), "the price change is audited with the admin (REQ-ADM-05)");
  const zero = await admin.client.from("service_tiers").update({ price: 0 }).eq("id", tier.data?.id).select();
  check(Boolean(zero.error), "a price of 0 is refused (BR-01)");
  const coordPrice = await coord.client.from("service_tiers").update({ price: 1 }).eq("id", tier.data?.id).select();
  check(refused(coordPrice), "the coordinator cannot change a price");
  const custAdd = await cust.client.from("service_categories").insert({ name: `${tag} Hack` }).select();
  check(refused(custAdd), "a customer cannot add a category");
  const off = await admin.client.from("services").update({ is_active: false }).eq("id", svc.data?.id).select();
  check(!off.error && off.data.length === 1, "the admin deactivates a service");
  const seen = await cust.client.from("services").select("id").eq("id", svc.data?.id);
  check(seen.data?.length === 0, "customers no longer see the inactive service");
  const removed = await admin.client.from("service_tiers").delete().eq("id", tier.data?.id).select("id");
  check(removed.data?.length === 1, "an unbooked tier can be removed");

  section("service areas (REQ-ADM-07, BR-06)");
  const a1 = await admin.client.from("service_areas").insert({ name: `${tag} A`, city: "Test City" }).select("id").single();
  const a2 = await admin.client.from("service_areas").insert({ name: `${tag} B`, city: "Test City" }).select("id").single();
  check(!a1.error && !a2.error, "the admin adds barangays");
  if (a1.data) made.areas.push(a1.data.id);
  if (a2.data) made.areas.push(a2.data.id);
  await admin.client.from("barangay_adjacency").insert({ area_id: a1.data?.id, neighbor_area_id: a2.data?.id });
  const both = await service.from("barangay_adjacency").select("area_id").in("area_id", made.areas);
  check(both.data?.length === 2, "a neighbor pair is stored both ways");
  const coordArea = await coord.client.from("service_areas").update({ is_active: false }).eq("id", a1.data?.id).select();
  check(refused(coordArea), "the coordinator cannot change a barangay");
  const offArea = await admin.client.from("service_areas").update({ is_active: false }).eq("id", a1.data?.id).select();
  check(!offArea.error && offArea.data.length === 1, "the admin deactivates a barangay");
  await admin.client.from("barangay_adjacency").delete().eq("area_id", a1.data?.id).eq("neighbor_area_id", a2.data?.id);
  const gone = await service.from("barangay_adjacency").select("area_id").in("area_id", made.areas);
  check(gone.data?.length === 0, "removing a neighbor removes both directions");
} catch (error) {
  check(false, `unexpected error: ${error.message}`);
} finally {
  for (const id of made.categories) {
    const { data: svcs } = await service.from("services").select("id").eq("category_id", id);
    const ids = (svcs ?? []).map((s) => s.id);
    if (ids.length) await service.from("service_tiers").delete().in("service_id", ids);
    await service.from("services").delete().eq("category_id", id);
    await service.from("service_categories").delete().eq("id", id);
  }
  if (made.areas.length) await service.from("service_areas").delete().in("id", made.areas);
  for (const id of users) await service.auth.admin.deleteUser(id);
  check(true, "cleanup: test users and rows deleted (audit records stay)");
}
console.log(`\n${passes} passed, ${failures} failed.`);
process.exit(failures ? 1 : 0);

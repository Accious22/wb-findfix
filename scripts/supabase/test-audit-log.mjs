#!/usr/bin/env node
/**
 * FF-27: tests for the audit log (migration 0005, REQ-ADM-05), run as every role.
 *
 * Creates temporary users (a customer, a technician, a coordinator, and an admin) and temporary
 * catalog, property, and job rows, makes each audited change as the role that would make it,
 * checks the records and who can read or change them, then deletes what it created.
 * The audit records it writes stay: the log is insert-only by design. Their actor becomes null
 * when the test users are deleted. Keys come from .env.local and are never printed.
 *
 * Needs migrations 0001 to 0005. Usage: node scripts/supabase/test-audit-log.mjs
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

let failures = 0;
let passes = 0;
const check = (ok, msg) => {
  if (ok) {
    passes++;
    console.log(`PASS  ${msg}`);
  } else {
    failures++;
    console.log(`FAIL  ${msg}`);
  }
};
const section = (title) => console.log(`\n-- ${title}`);
const sawNothing = (res) => !res.error && Array.isArray(res.data) && res.data.length === 0;
const refused = (res) => Boolean(res.error) || (Array.isArray(res.data) && res.data.length === 0);

const tag = `ff27-${Date.now()}`;
const createdUsers = [];
const fx = {};

async function makeUser(label, role) {
  const email = `${tag}-${label}@example.com`;
  const password = randomBytes(24).toString("base64url");
  const { data, error } = await service.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: `${label} test` },
  });
  if (error) throw new Error(`create ${label}: ${error.message}`);
  createdUsers.push(data.user.id);
  if (role !== "customer") {
    const set = await service.from("user_roles").update({ role }).eq("user_id", data.user.id);
    if (set.error) throw new Error(`set role ${label}: ${set.error.message}`);
  }
  const client = createClient(url, publishableKey, opts);
  const signIn = await client.auth.signInWithPassword({ email, password });
  if (signIn.error) throw new Error(`sign in ${label}: ${signIn.error.message}`);
  return { id: data.user.id, client, label, role };
}

async function insertOne(table, row) {
  const res = await service.from(table).insert(row).select().single();
  if (res.error) throw new Error(`fixture ${table}: ${res.error.message}`);
  return res.data;
}

/** The newest record for an action and row, read with the secret key. */
async function latest(action, recordId) {
  let q = service.from("audit_log").select("*").eq("action", action).order("id", { ascending: false }).limit(1);
  q = recordId === null ? q.is("record_id", null) : q.eq("record_id", recordId);
  const res = await q;
  return res.data?.[0] ?? null;
}

async function removeAll() {
  const userIds = createdUsers.length ? createdUsers : ["00000000-0000-0000-0000-000000000000"];
  await service.from("jobs").delete().in("customer_id", userIds);
  await service.from("properties").delete().in("customer_id", userIds);
  if (fx.tier) await service.from("service_tiers").delete().eq("id", fx.tier.id);
  if (fx.svc) await service.from("services").delete().eq("id", fx.svc.id);
  if (fx.cat) await service.from("service_categories").delete().eq("id", fx.cat.id);
  await service.from("service_areas").delete().like("name", `${tag}%`);
  for (const id of createdUsers) await service.auth.admin.deleteUser(id);
  const left = await service.from("profiles").select("id").in("id", userIds);
  check(!left.error && left.data.length === 0, "cleanup: test users deleted (their audit records stay, actor null)");
}

try {
  const alice = await makeUser("alice", "customer");
  const tech = await makeUser("tech", "technician");
  const coord = await makeUser("coord", "coordinator");
  const boss = await makeUser("admin", "admin");
  const anon = { client: createClient(url, publishableKey, opts) };

  fx.area = await insertOne("service_areas", { name: `${tag} Area`, city: "Test City" });
  fx.cat = await insertOne("service_categories", { name: `${tag} Cat` });
  fx.svc = await insertOne("services", { category_id: fx.cat.id, name: `${tag} Svc` });
  fx.tier = await insertOne("service_tiers", { service_id: fx.svc.id, level: "basic", price: 500 });
  fx.home = await insertOne("properties", { customer_id: alice.id, label: "Home", address_line: "1 Test St", area_id: fx.area.id });
  fx.job = await insertOne("jobs", {
    ticket: "FIX-2099-000001", // replaced by the FF-25 trigger
    customer_id: alice.id,
    property_id: fx.home.id,
    service_tier_id: fx.tier.id,
    scheduled_date: "2099-01-05",
    slot_start: "09:00",
    slot_end: "11:00",
    price_snapshot: 500,
    commission_rate_snapshot: 0.15,
  });

  section("records (REQ-ADM-05: actor, action, old and new values, time)");
  const price = await boss.client.from("service_tiers").update({ price: 650 }).eq("id", fx.tier.id).select();
  let rec = await latest("price_change", fx.tier.id);
  check(
    !price.error && rec?.actor_id === boss.id && Number(rec.old_data.price) === 500 && Number(rec.new_data.price) === 650
      && rec.table_name === "service_tiers" && Boolean(rec.created_at),
    "an Admin price change is recorded with actor, old and new price, and time",
  );

  await boss.client.from("service_categories").update({ commission_rate: 0.18 }).eq("id", fx.cat.id);
  rec = await latest("commission_change", fx.cat.id);
  check(rec?.actor_id === boss.id && Number(rec.new_data.commission_rate) === 0.18, "a commission change is recorded");

  const role = await boss.client.rpc("assign_role", { target_user: tech.id, new_role: "coordinator" });
  rec = await latest("role_change", tech.id);
  check(
    !role.error && rec?.actor_id === boss.id && rec.old_data.role === "technician" && rec.new_data.role === "coordinator",
    "a role change through assign_role() is recorded with the Admin as actor",
  );
  await boss.client.rpc("assign_role", { target_user: tech.id, new_role: "technician" });

  const status = await coord.client.from("jobs").update({ status: "escalated" }).eq("id", fx.job.id).select();
  rec = await latest("status_change", fx.job.id);
  check(
    !status.error && rec?.actor_id === coord.id && rec.old_data.status === "requested" && rec.new_data.status === "escalated",
    "a Coordinator status override is recorded",
  );

  const rate = await boss.client.from("app_settings").update({ value: 0.16 }).eq("key", "default_commission_rate").select();
  rec = await latest("setting_change", null);
  check(
    !rate.error && rec?.actor_id === boss.id && rec.new_data.key === "default_commission_rate" && Number(rec.new_data.value) === 0.16,
    "a default commission change is recorded with its key",
  );
  await service.from("app_settings").update({ value: 0.15 }).eq("key", "default_commission_rate");

  await service.from("profiles").update({ is_active: false }).eq("id", tech.id);
  rec = await latest("account_status_change", tech.id);
  check(rec?.actor_id === null && rec.new_data.is_active === false, "an account deactivation is recorded (System actor with the secret key)");
  await service.from("profiles").update({ is_active: true }).eq("id", tech.id);

  const before = await service.from("audit_log").select("id", { count: "exact", head: true });
  await service.from("jobs").update({ description: "not audited" }).eq("id", fx.job.id);
  await boss.client.from("service_tiers").update({ price: 650 }).eq("id", fx.tier.id);
  const after = await service.from("audit_log").select("id", { count: "exact", head: true });
  check(before.count === after.count, "unaudited columns and unchanged values write no record");

  section("who can read (SRS Section 6: read-only for Admin)");
  const adminRead = await boss.client.from("audit_log").select("id").eq("record_id", fx.tier.id);
  check(!adminRead.error && adminRead.data.length >= 1, "an Admin reads the audit log");
  for (const user of [alice, tech, coord]) {
    check(sawNothing(await user.client.from("audit_log").select("id").limit(1)), `a ${user.role} reads nothing`);
  }
  const anonRead = await anon.client.from("audit_log").select("id").limit(1);
  check(Boolean(anonRead.error) || anonRead.data.length === 0, "anonymous users read nothing");

  section("nobody changes it (insert-only through triggers)");
  const ins = await boss.client.from("audit_log").insert({ action: "fake_entry", table_name: "x" }).select();
  check(refused(ins), "an Admin cannot insert a record");
  const upd = await boss.client.from("audit_log").update({ action: "edited" }).eq("record_id", fx.tier.id).select();
  check(refused(upd), "an Admin cannot edit a record");
  const del = await boss.client.from("audit_log").delete().eq("record_id", fx.tier.id).select();
  check(refused(del), "an Admin cannot delete a record");
  const srvUpd = await service.from("audit_log").update({ action: "edited" }).eq("record_id", fx.tier.id).select();
  check(Boolean(srvUpd.error), "even the secret key cannot edit a record");
  const srvDel = await service.from("audit_log").delete().eq("record_id", fx.tier.id).select();
  check(Boolean(srvDel.error), "even the secret key cannot delete a record");
  const srvIns = await service.from("audit_log").insert({ action: "price_change", table_name: "x", actor_id: boss.id }).select();
  check(Boolean(srvIns.error), "even the secret key cannot insert a made-up record");
  const blank = await service.from("audit_log").update({ actor_id: null }).eq("actor_id", boss.id).select();
  check(Boolean(blank.error), "the actor of a live account cannot be blanked");
} catch (e) {
  check(false, `setup: ${e.message}`);
} finally {
  await service.from("app_settings").update({ value: 0.15 }).eq("key", "default_commission_rate");
  await removeAll().catch((e) => check(false, `cleanup: ${e.message}`));
}

console.log(`\n${passes} passed, ${failures} failed.`);
process.exit(failures ? 1 : 0);

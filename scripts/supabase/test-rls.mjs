#!/usr/bin/env node
/**
 * FF-16: RLS tests for schema v1 (migrations 0001 and 0002), run as every role.
 *
 * Creates five temporary users (two customers, a technician, a coordinator, and an admin) and a
 * set of temporary catalog rows, signs in as each user with the publishable key, checks what each
 * role can and cannot read or change, then deletes everything it created.
 * Keys come from .env.local and are never printed.
 *
 * Covers: service_areas, barangay_adjacency, service_categories, services, service_tiers (0002),
 * and the "customer cannot read another customer's profile" rule from 0001. The full 0001 suite
 * is scripts/supabase/test-auth-roles.mjs (FF-15).
 *
 * Usage: node scripts/supabase/test-rls.mjs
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

/** True when RLS hid every row: no error and no data. */
const sawNothing = (res) => !res.error && Array.isArray(res.data) && res.data.length === 0;
/** True when the write was refused: an error, or (for update/delete) zero rows affected. */
const refused = (res) => Boolean(res.error) || (Array.isArray(res.data) && res.data.length === 0);

const stamp = Date.now();
const tag = `ff16-${stamp}`;
const createdUsers = [];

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
    // As the project owner would, with the secret key (Admins use assign_role() in the app).
    const set = await service.from("user_roles").update({ role }).eq("user_id", data.user.id);
    if (set.error) throw new Error(`set role ${label}: ${set.error.message}`);
  }
  const client = createClient(url, publishableKey, opts);
  const signIn = await client.auth.signInWithPassword({ email, password });
  if (signIn.error) throw new Error(`sign in ${label}: ${signIn.error.message}`);
  return { id: data.user.id, client, label, role };
}

// Temporary catalog rows, created with the secret key (bypasses RLS) and removed at the end.
const fx = {};

async function insertOne(table, row) {
  const res = await service.from(table).insert(row).select().single();
  if (res.error) throw new Error(`fixture ${table}: ${res.error.message}`);
  return res.data;
}

async function createFixtures() {
  fx.areaA = await insertOne("service_areas", { name: `${tag} Area A`, city: "Test City" });
  fx.areaB = await insertOne("service_areas", { name: `${tag} Area B`, city: "Test City" });
  fx.areaOff = await insertOne("service_areas", { name: `${tag} Area Off`, city: "Test City", is_active: false });
  fx.cat = await insertOne("service_categories", { name: `${tag} Category` });
  fx.catOff = await insertOne("service_categories", { name: `${tag} Category Off`, is_active: false });
  fx.svc = await insertOne("services", { category_id: fx.cat.id, name: `${tag} Service` });
  fx.svcOff = await insertOne("services", { category_id: fx.cat.id, name: `${tag} Service Off`, is_active: false });
  fx.tier = await insertOne("service_tiers", { service_id: fx.svc.id, level: "basic", price: 500 });
}

async function removeFixtures() {
  const tierDel = await service.from("service_tiers").delete().in("service_id", [fx.svc?.id, fx.svcOff?.id].filter(Boolean));
  const svcDel = await service.from("services").delete().like("name", `${tag}%`);
  const catDel = await service.from("service_categories").delete().like("name", `${tag}%`);
  // Deleting an area cascades to its adjacency rows.
  const areaDel = await service.from("service_areas").delete().like("name", `${tag}%`);
  for (const [what, res] of [["tiers", tierDel], ["services", svcDel], ["categories", catDel], ["areas", areaDel]]) {
    if (res.error) check(false, `cleanup: ${what} not deleted (${res.error.message})`);
  }
  const left = await service.from("service_areas").select("id").like("name", `${tag}%`);
  check(!left.error && left.data.length === 0, "cleanup: temporary catalog rows deleted");
}

try {
  await createFixtures();

  const alice = await makeUser("customer-alice", "customer");
  const bob = await makeUser("customer-bob", "customer");
  const tech = await makeUser("technician", "technician");
  const coord = await makeUser("coordinator", "coordinator");
  const boss = await makeUser("admin", "admin");
  const anon = { client: createClient(url, publishableKey, opts), label: "anonymous" };

  const regular = [alice, tech]; // see active rows only
  const staff = [coord, boss]; // also see inactive rows
  const nonAdmins = [alice, tech, coord];

  // ------------------------------------------------------------ profiles (0001)
  section("profiles (SEC-02, FF-16 criterion 3)");
  const otherProfile = await alice.client.from("profiles").select("id, full_name, phone").eq("id", bob.id);
  check(sawNothing(otherProfile), "a customer cannot read another customer's profile");
  const ownProfile = await alice.client.from("profiles").select("id").eq("id", alice.id);
  check(ownProfile.data?.length === 1, "a customer reads their own profile");
  const techReadsCustomer = await tech.client.from("profiles").select("id").eq("id", alice.id);
  check(sawNothing(techReadsCustomer), "a technician cannot read a customer's profile (no assigned job yet)");

  // ------------------------------------------------------------ reads
  const readable = [
    ["service_areas", fx.areaA.id, fx.areaOff.id],
    ["service_categories", fx.cat.id, fx.catOff.id],
    ["services", fx.svc.id, fx.svcOff.id],
  ];
  for (const [table, activeId, inactiveId] of readable) {
    section(`${table}: read`);
    for (const user of [...regular, ...staff]) {
      const active = await user.client.from(table).select("id").eq("id", activeId);
      check(active.data?.length === 1, `${user.role} reads an active row`);
    }
    for (const user of regular) {
      const hidden = await user.client.from(table).select("id").eq("id", inactiveId);
      check(sawNothing(hidden), `${user.role} cannot see an inactive row`);
    }
    for (const user of staff) {
      const shown = await user.client.from(table).select("id").eq("id", inactiveId);
      check(shown.data?.length === 1, `${user.role} reads an inactive row`);
    }
    const anonRead = await anon.client.from(table).select("id").limit(1);
    check(Boolean(anonRead.error) || anonRead.data.length === 0, "anonymous users read nothing");
  }

  section("service_tiers: read");
  for (const user of [...regular, ...staff]) {
    const tier = await user.client.from("service_tiers").select("id, price").eq("id", fx.tier.id);
    check(tier.data?.length === 1, `${user.role} reads tier prices (REQ-CUS-01)`);
  }
  const anonTier = await anon.client.from("service_tiers").select("id").limit(1);
  check(Boolean(anonTier.error) || anonTier.data.length === 0, "anonymous users read no tiers");

  // ------------------------------------------------------------ writes by non-admins
  section("catalog writes: only the Admin (REQ-ADM-03, REQ-ADM-07)");
  for (const user of nonAdmins) {
    const addArea = await user.client.from("service_areas").insert({ name: `${tag} by ${user.label}`, city: "Test City" }).select();
    check(refused(addArea), `${user.role} cannot add a service area`);
    const addCat = await user.client.from("service_categories").insert({ name: `${tag} by ${user.label}` }).select();
    check(refused(addCat), `${user.role} cannot add a category`);
    const addSvc = await user.client.from("services").insert({ category_id: fx.cat.id, name: `${tag} by ${user.label}` }).select();
    check(refused(addSvc), `${user.role} cannot add a service`);
    const addTier = await user.client.from("service_tiers").insert({ service_id: fx.svc.id, level: "complex", price: 999 }).select();
    check(refused(addTier), `${user.role} cannot add a tier`);
    const editPrice = await user.client.from("service_tiers").update({ price: 1 }).eq("id", fx.tier.id).select();
    check(refused(editPrice), `${user.role} cannot change a tier price`);
    const editRate = await user.client.from("service_categories").update({ commission_rate: 0 }).eq("id", fx.cat.id).select();
    check(refused(editRate), `${user.role} cannot change a commission rate`);
    const hideArea = await user.client.from("service_areas").update({ is_active: false }).eq("id", fx.areaA.id).select();
    check(refused(hideArea), `${user.role} cannot deactivate a service area`);
    const delSvc = await user.client.from("services").delete().eq("id", fx.svcOff.id).select();
    check(refused(delSvc), `${user.role} cannot delete a service`);
    const addPair = await user.client.from("barangay_adjacency").insert({ area_id: fx.areaA.id, neighbor_area_id: fx.areaB.id }).select();
    check(refused(addPair), `${user.role} cannot add a neighbor pair`);
  }
  const priceAfter = await service.from("service_tiers").select("price").eq("id", fx.tier.id).single();
  check(Number(priceAfter.data?.price) === 500, "the tier price is unchanged after the attempts (still 500)");

  // ------------------------------------------------------------ admin writes and constraints
  section("Admin writes and catalog rules");
  const adminEdit = await boss.client.from("service_tiers").update({ price: 650 }).eq("id", fx.tier.id).select();
  check(!adminEdit.error && Number(adminEdit.data?.[0]?.price) === 650, "the Admin changes a tier price");

  const std = await boss.client.from("service_tiers").insert({ service_id: fx.svc.id, level: "standard", price: 1200 }).select().single();
  check(!std.error && std.data.warranty_days === 14, "a Standard tier without warranty_days defaults to 14 days (BR-03)");
  const cpx = await boss.client.from("service_tiers").insert({ service_id: fx.svc.id, level: "complex", price: 2500 }).select().single();
  check(!cpx.error && cpx.data.warranty_days === 30, "a Complex tier without warranty_days defaults to 30 days (BR-03)");
  check(fx.tier.warranty_days === 7, "a Basic tier without warranty_days defaults to 7 days (BR-03)");
  const dupLevel = await boss.client.from("service_tiers").insert({ service_id: fx.svc.id, level: "basic", price: 700 }).select();
  check(Boolean(dupLevel.error), "a second Basic tier for the same service is rejected (BR-03)");
  const zeroPrice = await boss.client.from("service_tiers").insert({ service_id: fx.svcOff.id, level: "basic", price: 0 }).select();
  check(Boolean(zeroPrice.error), "a tier price of 0 is rejected (BR-01)");
  const badRate = await boss.client.from("service_categories").update({ commission_rate: 1 }).eq("id", fx.cat.id).select();
  check(Boolean(badRate.error), "a commission rate of 100 percent is rejected (BR-02)");

  section("barangay_adjacency (BR-06)");
  const pair = await boss.client.from("barangay_adjacency").insert({ area_id: fx.areaA.id, neighbor_area_id: fx.areaB.id }).select();
  check(!pair.error, "the Admin adds a neighbor pair");
  const mirrored = await alice.client.from("barangay_adjacency").select("area_id").eq("area_id", fx.areaB.id).eq("neighbor_area_id", fx.areaA.id);
  check(mirrored.data?.length === 1, "the reverse pair is added automatically, and a customer can read it");
  const self = await boss.client.from("barangay_adjacency").insert({ area_id: fx.areaA.id, neighbor_area_id: fx.areaA.id }).select();
  check(Boolean(self.error), "a barangay cannot be its own neighbor");
  const unpair = await boss.client.from("barangay_adjacency").delete().eq("area_id", fx.areaA.id).eq("neighbor_area_id", fx.areaB.id).select();
  const reverseLeft = await service.from("barangay_adjacency").select("area_id").eq("area_id", fx.areaB.id).eq("neighbor_area_id", fx.areaA.id);
  check(!unpair.error && sawNothing(reverseLeft), "deleting a pair also deletes the reverse pair");
  const anonPairs = await anon.client.from("barangay_adjacency").select("area_id").limit(1);
  check(Boolean(anonPairs.error) || anonPairs.data.length === 0, "anonymous users read no neighbor pairs");

  section("deactivated Admin");
  await service.from("profiles").update({ is_active: false }).eq("id", boss.id);
  const inactiveEdit = await boss.client.from("service_tiers").update({ price: 1 }).eq("id", fx.tier.id).select();
  check(refused(inactiveEdit), "a deactivated Admin cannot change prices");
} catch (error) {
  check(false, error.message);
} finally {
  await removeFixtures().catch((e) => check(false, `cleanup: ${e.message}`));
  for (const id of createdUsers) {
    const del = await service.auth.admin.deleteUser(id);
    if (del.error) check(false, `cleanup: user not deleted (${del.error.message})`);
  }
  if (createdUsers.length) {
    const left = await service.from("profiles").select("id").in("id", createdUsers);
    check(!left.error && left.data.length === 0, "cleanup: test users and their profiles deleted");
  }
}

console.log(`\n${passes} passed, ${failures} failed.`);
process.exit(failures ? 1 : 0);

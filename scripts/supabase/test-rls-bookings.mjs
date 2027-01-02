#!/usr/bin/env node
/**
 * FF-24: RLS and constraint tests for migration 0003 (properties, jobs, availability_slots,
 * job_status_history), run as every role. FF-25: tickets, price snapshots, and app_settings
 * (migration 0004). Each test job uses up one real ticket number; gaps are allowed.
 *
 * Creates temporary users (two customers, two technicians, a coordinator, and an admin) and
 * temporary catalog, property, and job rows, signs in as each user with the publishable key,
 * checks what each role can and cannot read or change, then deletes everything it created.
 * Jobs are inserted with the secret key because clients have no job insert until FF-26.
 * Keys come from .env.local and are never printed.
 *
 * Usage: node scripts/supabase/test-rls-bookings.mjs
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
/** IDs returned by a select, sorted. */
const ids = (res) => (res.data ?? []).map((r) => r.id).sort();

const stamp = Date.now();
const tag = `ff24-${stamp}`;
const createdUsers = [];
const fx = {};
let ticketSeq = Number(String(stamp).slice(-5)) * 10;
/** A unique ticket in a year no real job uses, so test rows never collide with real ones. */
const nextTicket = () => `FIX-2099-${String(++ticketSeq % 1_000_000).padStart(6, "0")}`;


/**
 * From migration 0009 on, a technician needs a technicians row (PM decision 1). Test technicians
 * are Active, serve every active barangay, and have every active skill, like the seeded one.
 */
async function makeTechnicianRecord(id) {
  const [areas, cats] = await Promise.all([
    service.from("service_areas").select("id").eq("is_active", true),
    service.from("service_categories").select("id").eq("is_active", true),
  ]);
  if (!areas.data?.length) throw new Error("technician record: no active barangay");
  const made = await service
    .from("technicians")
    .insert({ profile_id: id, status: "active", home_area_id: areas.data[0].id, approved_at: new Date().toISOString() });
  if (made.error) throw new Error(`technician record: ${made.error.message} (is migration 0009 applied?)`);
  const addAreas = await service.from("technician_service_areas").upsert(areas.data.map((a) => ({ technician_id: id, area_id: a.id })), { ignoreDuplicates: true });
  if (addAreas.error) throw new Error(`technician areas: ${addAreas.error.message}`);
  if (cats.data?.length) {
    const addSkills = await service.from("technician_skills").upsert(cats.data.map((c) => ({ technician_id: id, category_id: c.id })), { ignoreDuplicates: true });
    if (addSkills.error) throw new Error(`technician skills: ${addSkills.error.message}`);
  }
}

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
    if (role === "technician") await makeTechnicianRecord(data.user.id);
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

const jobRow = (customer, property, extra = {}) => ({
  ticket: nextTicket(),
  customer_id: customer.id,
  property_id: property.id,
  service_tier_id: fx.tier.id,
  scheduled_date: "2099-01-05",
  slot_start: "09:00",
  slot_end: "11:00",
  price_snapshot: 500,
  commission_rate_snapshot: 0.15,
  ...extra,
});

async function createCatalog() {
  fx.area = await insertOne("service_areas", { name: `${tag} Area`, city: "Test City" });
  fx.areaOff = await insertOne("service_areas", { name: `${tag} Area Off`, city: "Test City", is_active: false });
  fx.cat = await insertOne("service_categories", { name: `${tag} Category` });
  fx.svc = await insertOne("services", { category_id: fx.cat.id, name: `${tag} Service` });
  fx.tier = await insertOne("service_tiers", { service_id: fx.svc.id, level: "basic", price: 500 });
}

async function removeAll() {
  const userIds = createdUsers.length ? createdUsers : ["00000000-0000-0000-0000-000000000000"];
  // Jobs first (history cascades), then properties and slots, then the catalog.
  await service.from("jobs").delete().in("customer_id", userIds);
  await service.from("properties").delete().in("customer_id", userIds);
  await service.from("availability_slots").delete().in("technician_id", userIds);
  if (fx.tier) await service.from("service_tiers").delete().eq("id", fx.tier.id);
  if (fx.svc) await service.from("services").delete().eq("id", fx.svc.id);
  if (fx.cat) await service.from("service_categories").delete().eq("id", fx.cat.id);
  await service.from("service_areas").delete().like("name", `${tag}%`);
  const jobsLeft = await service.from("jobs").select("id").in("customer_id", userIds);
  const areasLeft = await service.from("service_areas").select("id").like("name", `${tag}%`);
  check(
    !jobsLeft.error && jobsLeft.data.length === 0 && !areasLeft.error && areasLeft.data.length === 0,
    "cleanup: temporary jobs, properties, and catalog rows deleted",
  );
}

try {
  await createCatalog();

  const alice = await makeUser("alice", "customer");
  const bob = await makeUser("bob", "customer");
  const tech = await makeUser("tech", "technician");
  const tech2 = await makeUser("tech2", "technician");
  const coord = await makeUser("coord", "coordinator");
  const boss = await makeUser("admin", "admin");
  const anon = { client: createClient(url, publishableKey, opts) };

  section("properties (REQ-CUS-11)");
  const aliceHome = await alice.client
    .from("properties")
    .insert({ customer_id: alice.id, label: "Home", address_line: "1 Test St", area_id: fx.area.id })
    .select()
    .single();
  check(!aliceHome.error, "a customer adds their own property in an active barangay");
  fx.aliceHome = aliceHome.data;
  fx.bobHome = await insertOne("properties", { customer_id: bob.id, label: "Home", address_line: "2 Test St", area_id: fx.area.id });
  fx.bobUnit = await insertOne("properties", { customer_id: bob.id, label: "Unit", address_line: "3 Test St", area_id: fx.area.id });

  const forBob = await alice.client
    .from("properties")
    .insert({ customer_id: bob.id, label: "Sneaky", address_line: "x", area_id: fx.area.id })
    .select();
  check(refused(forBob), "a customer cannot add a property for another customer");
  const inactiveArea = await alice.client
    .from("properties")
    .insert({ customer_id: alice.id, label: "Off", address_line: "x", area_id: fx.areaOff.id })
    .select();
  check(refused(inactiveArea), "a customer cannot add a property in an inactive barangay");
  const techProperty = await tech.client
    .from("properties")
    .insert({ customer_id: tech.id, label: "Tech", address_line: "x", area_id: fx.area.id })
    .select();
  check(refused(techProperty), "a technician cannot add a property");

  const aliceReads = await alice.client.from("properties").select("id");
  check(
    JSON.stringify(ids(aliceReads)) === JSON.stringify([fx.aliceHome.id]),
    "a customer reads only their own properties",
  );
  const relabel = await alice.client.from("properties").update({ label: "House" }).eq("id", fx.aliceHome.id).select();
  check(!relabel.error && relabel.data?.length === 1, "a customer renames their own property");
  const moveOwner = await alice.client.from("properties").update({ customer_id: bob.id }).eq("id", fx.aliceHome.id).select();
  check(refused(moveOwner), "a customer cannot hand a property to another customer");
  const editBob = await alice.client.from("properties").update({ label: "Mine" }).eq("id", fx.bobHome.id).select();
  check(refused(editBob), "a customer cannot edit another customer's property");
  const deleteBob = await alice.client.from("properties").delete().eq("id", fx.bobUnit.id).select();
  check(refused(deleteBob), "a customer cannot delete another customer's property");

  section("jobs (REQ-CUS-02 to 05, ERD decision 1)");
  fx.aliceJob = await insertOne("jobs", jobRow(alice, fx.aliceHome, { technician_id: tech.id, status: "assigned" }));
  fx.bobJob = await insertOne("jobs", jobRow(bob, fx.bobHome));

  const mismatch = await service.from("jobs").insert(jobRow(alice, fx.bobHome)).select();
  check(Boolean(mismatch.error), "a job cannot use another customer's property (composite foreign key)");
  const badSlot = await service.from("jobs").insert(jobRow(alice, fx.aliceHome, { slot_start: "11:00", slot_end: "09:00" })).select();
  check(Boolean(badSlot.error), "a slot must end after it starts");
  // Ticket, price, and rate sent by a client are replaced at insert (FF-25): see the section below.

  const aliceJobs = await alice.client.from("jobs").select("id");
  check(JSON.stringify(ids(aliceJobs)) === JSON.stringify([fx.aliceJob.id]), "a customer reads only their own jobs");
  const directBooking = await alice.client.from("jobs").insert(jobRow(alice, fx.aliceHome)).select();
  check(refused(directBooking), "a customer cannot insert a job directly (booking goes through FF-26)");
  const cheaper = await alice.client.from("jobs").update({ price_snapshot: 1 }).eq("id", fx.aliceJob.id).select();
  check(refused(cheaper), "a customer cannot change a job's price");

  const techJobs = await tech.client.from("jobs").select("id");
  check(JSON.stringify(ids(techJobs)) === JSON.stringify([fx.aliceJob.id]), "a technician reads only jobs assigned to them");
  const tech2Jobs = await tech2.client.from("jobs").select("id");
  check(sawNothing(tech2Jobs), "another technician reads no jobs");
  const techProps = await tech.client.from("properties").select("id");
  check(
    JSON.stringify(ids(techProps)) === JSON.stringify([fx.aliceHome.id]),
    "a technician reads only the properties of their assigned jobs",
  );
  const techStatus = await tech.client.from("jobs").update({ status: "closed" }).eq("id", fx.aliceJob.id).select();
  check(refused(techStatus), "a technician cannot change a job directly (transitions come in FF-45)");

  for (const staff of [coord, boss]) {
    const all = await staff.client.from("jobs").select("id").in("id", [fx.aliceJob.id, fx.bobJob.id]);
    check(all.data?.length === 2, `the ${staff.role} reads every job`);
    const props = await staff.client.from("properties").select("id").in("id", [fx.aliceHome.id, fx.bobHome.id]);
    check(props.data?.length === 2, `the ${staff.role} reads every property`);
  }
  const assign = await coord.client
    .from("jobs")
    .update({ technician_id: tech2.id, status: "assigned" })
    .eq("id", fx.bobJob.id)
    .select();
  check(!assign.error && assign.data?.length === 1, "the coordinator assigns a technician (REQ-COR-02)");
  const toCustomer = await coord.client.from("jobs").update({ technician_id: alice.id }).eq("id", fx.bobJob.id).select();
  check(refused(toCustomer), "a job cannot be assigned to a user who is not a technician");
  const coordPrice = await coord.client.from("jobs").update({ price_snapshot: 1 }).eq("id", fx.bobJob.id).select();
  check(refused(coordPrice), "the coordinator cannot change a job's price");
  const unassign = await boss.client
    .from("jobs")
    .update({ technician_id: null, status: "requested" })
    .eq("id", fx.bobJob.id)
    .select();
  check(!unassign.error && unassign.data?.length === 1, "the admin updates a job's status and technician");

  const deleteUsed = await alice.client.from("properties").delete().eq("id", fx.aliceHome.id).select();
  check(refused(deleteUsed), "a property with jobs cannot be deleted");

  // properties_guard_location(): a booked job's location stays fixed (REQ-CUS-03, REQ-COR-02).
  const moveBooked = await alice.client.from("properties").update({ address_line: "9 Moved St" }).eq("id", fx.aliceHome.id).select();
  check(refused(moveBooked), "a customer cannot move a property with an open job");
  const relabelBooked = await alice.client.from("properties").update({ label: "Casa" }).eq("id", fx.aliceHome.id).select();
  check(!relabelBooked.error && relabelBooked.data?.length === 1, "the label still changes while a job is open");
  const moveFree = await bob.client.from("properties").update({ address_line: "4 Test St" }).eq("id", fx.bobUnit.id).select();
  check(!moveFree.error && moveFree.data?.length === 1, "a property without open jobs can move");
  const moveOff = await bob.client.from("properties").update({ area_id: fx.areaOff.id }).eq("id", fx.bobUnit.id).select();
  check(refused(moveOff), "a property cannot move to an inactive barangay");
  await service.from("service_areas").update({ is_active: false }).eq("id", fx.area.id);
  const renameInOff = await bob.client.from("properties").update({ label: "Bahay" }).eq("id", fx.bobUnit.id).select();
  await service.from("service_areas").update({ is_active: true }).eq("id", fx.area.id);
  check(!renameInOff.error && renameInOff.data?.length === 1, "a rename works after the barangay is deactivated");

  section("job_status_history (REQ-CUS-05, SRS Section 5)");
  // bobJob so far: created (requested), coordinator -> assigned, admin -> requested.
  const bobHistory = await service
    .from("job_status_history")
    .select("from_status, to_status, actor_id")
    .eq("job_id", fx.bobJob.id)
    .order("created_at");
  const h = bobHistory.data ?? [];
  check(
    h.length === 3 && h[0].from_status === null && h[0].to_status === "requested" && h[0].actor_id === null,
    "creating a job writes its first history row (System actor)",
  );
  check(
    h[1]?.from_status === "requested" && h[1]?.to_status === "assigned" && h[1]?.actor_id === coord.id
      && h[2]?.to_status === "requested" && h[2]?.actor_id === boss.id,
    "each status change is logged with the acting user",
  );
  await service.from("jobs").update({ description: "same status" }).eq("id", fx.bobJob.id);
  const unchanged = await service.from("job_status_history").select("id").eq("job_id", fx.bobJob.id);
  check(unchanged.data?.length === 3, "edits that keep the status write no history");

  const aliceHistory = await alice.client.from("job_status_history").select("job_id");
  check(
    aliceHistory.data?.length > 0 && aliceHistory.data.every((h) => h.job_id === fx.aliceJob.id),
    "a customer reads only the history of their own jobs",
  );
  const tech2History = await tech2.client.from("job_status_history").select("job_id");
  check(sawNothing(tech2History), "another technician reads no history");
  const coordHistory = await coord.client.from("job_status_history").select("job_id").eq("job_id", fx.bobJob.id);
  check(coordHistory.data?.length === 3, "the coordinator reads any job's history");
  const forged = await alice.client
    .from("job_status_history")
    .insert({ job_id: fx.aliceJob.id, to_status: "closed" })
    .select();
  check(refused(forged), "nobody writes history directly");

  section("availability_slots (REQ-TEC-02)");
  const weekly = await tech.client
    .from("availability_slots")
    .insert({ technician_id: tech.id, day_of_week: 1, start_time: "08:00", end_time: "17:00" })
    .select()
    .single();
  check(!weekly.error, "a technician adds a weekly window");
  const block = await tech.client
    .from("availability_slots")
    .insert({ technician_id: tech.id, specific_date: "2099-01-06", start_time: "00:00", end_time: "23:59", is_blocked: true })
    .select();
  check(!block.error, "a technician blocks a date");
  const both = await tech.client
    .from("availability_slots")
    .insert({ technician_id: tech.id, day_of_week: 2, specific_date: "2099-01-07", start_time: "08:00", end_time: "12:00" })
    .select();
  check(refused(both), "a window is weekly or dated, never both");
  const weeklyBlock = await tech.client
    .from("availability_slots")
    .insert({ technician_id: tech.id, day_of_week: 3, start_time: "08:00", end_time: "12:00", is_blocked: true })
    .select();
  check(refused(weeklyBlock), "only a dated window can block");
  const backwards = await tech.client
    .from("availability_slots")
    .insert({ technician_id: tech.id, day_of_week: 4, start_time: "12:00", end_time: "08:00" })
    .select();
  check(refused(backwards), "a window must end after it starts");
  const forTech2 = await tech.client
    .from("availability_slots")
    .insert({ technician_id: tech2.id, day_of_week: 1, start_time: "08:00", end_time: "17:00" })
    .select();
  check(refused(forTech2), "a technician cannot add availability for another technician");
  const customerSlot = await alice.client
    .from("availability_slots")
    .insert({ technician_id: alice.id, day_of_week: 1, start_time: "08:00", end_time: "17:00" })
    .select();
  check(refused(customerSlot), "a customer cannot add availability");

  const tech2Reads = await tech2.client.from("availability_slots").select("id").eq("technician_id", tech.id);
  check(sawNothing(tech2Reads), "a technician cannot read another technician's availability");
  const customerReads = await alice.client.from("availability_slots").select("id");
  check(sawNothing(customerReads), "a customer cannot read availability (slots come through FF-26)");
  const coordSlots = await coord.client.from("availability_slots").select("id").eq("technician_id", tech.id);
  check(coordSlots.data?.length === 2, "the coordinator reads technician availability");
  const shorten = await tech.client.from("availability_slots").update({ end_time: "16:00" }).eq("id", weekly.data.id).select();
  check(!shorten.error && shorten.data?.length === 1, "a technician edits their own window");
  const handOver = await tech.client.from("availability_slots").update({ technician_id: tech2.id }).eq("id", weekly.data.id).select();
  check(refused(handOver), "a technician cannot move a window to another technician");
  const tech2Delete = await tech2.client.from("availability_slots").delete().eq("id", weekly.data.id).select();
  check(refused(tech2Delete), "a technician cannot delete another technician's window");

  section("tickets and price snapshot (FF-25: REQ-CUS-03, REQ-CUS-04, REQ-PAY-04)");
  const snapCols = "id, ticket, price_snapshot, commission_rate_snapshot";
  const sent = await service
    .from("jobs")
    .insert(jobRow(bob, fx.bobUnit, { ticket: "FIX-1", price_snapshot: 1, commission_rate_snapshot: 0.99 }))
    .select(snapCols)
    .single();
  const manilaYear = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila", year: "numeric" }).format(new Date());
  check(
    !sent.error && new RegExp(`^FIX-${manilaYear}-\\d{6}$`).test(sent.data.ticket),
    "a ticket FIX-YYYY-NNNNNN is generated on insert (Manila year); a sent ticket is ignored",
  );
  check(
    Number(sent.data?.price_snapshot) === 500 && Number(sent.data?.commission_rate_snapshot) === 0.15,
    "the tier price and default commission are copied; sent values are ignored (SEC-05)",
  );
  const second = await service.from("jobs").insert(jobRow(bob, fx.bobUnit)).select(snapCols).single();
  check(
    !second.error && second.data.ticket !== sent.data?.ticket && second.data.ticket !== fx.aliceJob.ticket,
    "every job gets a different ticket",
  );
  await service.from("service_tiers").update({ price: 650 }).eq("id", fx.tier.id);
  const reread = await service.from("jobs").select("price_snapshot").eq("id", sent.data?.id).single();
  check(Number(reread.data?.price_snapshot) === 500, "a later catalog price change does not alter an existing job");
  await service.from("service_categories").update({ commission_rate: 0.18 }).eq("id", fx.cat.id);
  const third = await service.from("jobs").insert(jobRow(bob, fx.bobUnit)).select(snapCols).single();
  check(
    Number(third.data?.price_snapshot) === 650 && Number(third.data?.commission_rate_snapshot) === 0.18,
    "a new job takes the new price and the category's own rate (BR-02)",
  );
  const editPrice = await service.from("jobs").update({ price_snapshot: 1 }).eq("id", sent.data?.id).select();
  check(Boolean(editPrice.error), "the price snapshot cannot change, even with the secret key");
  const editTicket = await service.from("jobs").update({ ticket: "FIX-2099-000001" }).eq("id", sent.data?.id).select();
  check(Boolean(editTicket.error), "the ticket cannot change");
  await service.from("jobs").delete().in("id", [sent.data?.id, second.data?.id, third.data?.id].filter(Boolean));

  section("app_settings (SRS Section 6)");
  const readRate = await alice.client.from("app_settings").select("value").eq("key", "default_commission_rate");
  check(Number(readRate.data?.[0]?.value) === 0.15, "a signed-in user reads the default commission rate");
  const custSet = await alice.client.from("app_settings").update({ value: 0.5 }).eq("key", "default_commission_rate").select();
  check(refused(custSet), "a customer cannot change a setting");
  const coordSet = await coord.client.from("app_settings").update({ value: 0.5 }).eq("key", "default_commission_rate").select();
  check(refused(coordSet), "a coordinator cannot change a setting");
  const bossSet = await boss.client.from("app_settings").update({ value: 12 }).eq("key", "weekly_job_cap").select("value, updated_by");
  check(
    !bossSet.error && Number(bossSet.data?.[0]?.value) === 12 && bossSet.data[0].updated_by === boss.id,
    "the admin changes a setting and is recorded as updated_by",
  );
  await service.from("app_settings").update({ value: 10 }).eq("key", "weekly_job_cap");
  for (const [key, bad] of [["default_commission_rate", 15], ["default_commission_rate", 0.12345], ["weekly_job_cap", 0], ["weekly_job_cap", "ten"]]) {
    const res = await boss.client.from("app_settings").update({ value: bad }).eq("key", key).select();
    check(refused(res), `an invalid value is refused (${key} = ${JSON.stringify(bad)})`);
  }
  const bossAdd = await boss.client.from("app_settings").insert({ key: "made_up", value: 1 }).select();
  check(refused(bossAdd), "no client adds setting keys (migrations do)");

  section("anonymous users");
  for (const table of ["properties", "jobs", "availability_slots", "job_status_history", "app_settings"]) {
    const res = await anon.client.from(table).select("id").limit(1);
    check(Boolean(res.error) || res.data.length === 0, `anonymous users read no ${table}`);
  }

  section("deactivated technician");
  await service.from("profiles").update({ is_active: false }).eq("id", tech.id);
  const inactiveJobs = await tech.client.from("jobs").select("id");
  check(sawNothing(inactiveJobs), "a deactivated technician reads no jobs");
  const inactiveSlot = await tech.client
    .from("availability_slots")
    .insert({ technician_id: tech.id, day_of_week: 5, start_time: "08:00", end_time: "12:00" })
    .select();
  check(refused(inactiveSlot), "a deactivated technician cannot add availability");
} catch (error) {
  check(false, error.message);
} finally {
  // Put the settings back even if a refusal check failed or the script stopped early.
  await service.from("app_settings").update({ value: 0.15 }).eq("key", "default_commission_rate");
  await service.from("app_settings").update({ value: 10 }).eq("key", "weekly_job_cap");
  await removeAll().catch((e) => check(false, `cleanup: ${e.message}`));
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

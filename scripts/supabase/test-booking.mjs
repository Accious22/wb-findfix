#!/usr/bin/env node
/**
 * FF-26: tests for booking and slot availability (migration 0006; REQ-CUS-02, REQ-BKG-01,
 * REQ-BKG-05, SEC-05), run as every role.
 *
 * Creates temporary users (two customers, two technicians, a coordinator), a temporary barangay,
 * catalog, properties, and availability, books through create_booking() as a customer, checks
 * which slots are offered, then deletes what it created. Each booking uses up one real ticket
 * number; gaps are allowed. Keys come from .env.local and are never printed.
 *
 * Needs migrations 0001 to 0006. Usage: node scripts/supabase/test-booking.mjs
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

const tag = `ff26-${Date.now()}`;
const createdUsers = [];
const fx = {};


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

/** A Manila date `plus` days from today, YYYY-MM-DD (BR-09). */
function manilaDate(plus) {
  const d = new Date(Date.now() + 8 * 3600e3);
  d.setUTCDate(d.getUTCDate() + plus);
  return d.toISOString().slice(0, 10);
}
const weekday = (iso) => new Date(`${iso}T00:00:00Z`).getUTCDay();

async function removeAll() {
  const userIds = createdUsers.length ? createdUsers : ["00000000-0000-0000-0000-000000000000"];
  await service.from("jobs").delete().in("customer_id", userIds);
  await service.from("availability_slots").delete().in("technician_id", userIds);
  await service.from("properties").delete().in("customer_id", userIds);
  if (fx.tier) await service.from("service_tiers").delete().eq("id", fx.tier.id);
  if (fx.svc) await service.from("services").delete().eq("id", fx.svc.id);
  if (fx.cat) await service.from("service_categories").delete().eq("id", fx.cat.id);
  await service.from("service_areas").delete().like("name", `${tag}%`);
  for (const id of createdUsers) await service.auth.admin.deleteUser(id);
  const left = await service.from("profiles").select("id").in("id", userIds);
  check(!left.error && left.data.length === 0, "cleanup: test users and rows deleted");
}

try {
  // The live project may have real technicians with availability, which would also open slots.
  // So the test uses a date 14 days ahead and checks its own bookings rather than exact counts
  // wherever real data could interfere, and exact slot lists only for its own technicians' hours.
  const alice = await makeUser("alice", "customer");
  const bob = await makeUser("bob", "customer");
  const tech = await makeUser("tech", "technician");
  const tech2 = await makeUser("tech2", "technician");
  const coord = await makeUser("coord", "coordinator");
  const anon = createClient(url, publishableKey, opts);

  fx.area = await insertOne("service_areas", { name: `${tag} Area`, city: "Test City" });
  fx.cat = await insertOne("service_categories", { name: `${tag} Cat` });
  fx.svc = await insertOne("services", { category_id: fx.cat.id, name: `${tag} Svc` });
  fx.tier = await insertOne("service_tiers", { service_id: fx.svc.id, level: "basic", price: 500 });
  fx.home = await insertOne("properties", { customer_id: alice.id, label: "Home", address_line: "1 Test St", area_id: fx.area.id });
  fx.bobHome = await insertOne("properties", { customer_id: bob.id, label: "Home", address_line: "2 Test St", area_id: fx.area.id });

  const D = manilaDate(14);
  const slotsOf = async (who, date = D) => {
    const res = await who.client.rpc("available_slots", { p_area: fx.area.id, p_date: date });
    return res.error ? null : res.data.map((s) => s.slot_start.slice(0, 5));
  };
  const book = (who, property, date, start, extra = {}) =>
    who.client
      .rpc("create_booking", { p_tier: fx.tier.id, p_property: property, p_date: date, p_slot_start: start, ...extra })
      .single();

  section("booking (REQ-CUS-02, SEC-05)");
  await service.from("availability_slots").insert({ technician_id: tech.id, day_of_week: weekday(D), start_time: "08:00", end_time: "12:00" });
  const before = await slotsOf(alice);
  check(Array.isArray(before) && before.includes("08:00") && before.includes("10:00"), "a technician's 08-12 window offers 08:00 and 10:00");

  const first = await book(alice, fx.home.id, D, "08:00", { p_description: "Aircon leaks" });
  check(
    !first.error && first.data.status === "requested" && /^FIX-\d{4}-\d{6}$/.test(first.data.ticket)
      && Number(first.data.price_snapshot) === 500,
    "a valid booking creates a Requested job with a ticket and the tier price",
  );
  const job = await service.from("jobs").select("customer_id, slot_end").eq("id", first.data?.job_id).single();
  check(job.data?.customer_id === alice.id && job.data.slot_end.startsWith("10:00"), "the job is the customer's, ending at 10:00");

  section("double-booking (REQ-BKG-01, REQ-BKG-05)");
  // Assign alice's job to tech, then add tech2 with a 09:00-11:00 job: both 08:00 and 10:00 overlap.
  await service.from("jobs").update({ technician_id: tech.id, status: "assigned" }).eq("id", first.data?.job_id);
  await service.from("availability_slots").insert({ technician_id: tech2.id, day_of_week: weekday(D), start_time: "08:00", end_time: "12:00" });
  await service.from("jobs").insert({
    ticket: "FIX-0000-000000", customer_id: bob.id, property_id: fx.bobHome.id, service_tier_id: fx.tier.id,
    technician_id: tech2.id, status: "assigned", scheduled_date: D, slot_start: "09:00", slot_end: "11:00",
    price_snapshot: 1, commission_rate_snapshot: 0,
  });
  const own = await service
    .from("jobs")
    .select("technician_id, slot_start")
    .in("technician_id", [tech.id, tech2.id])
    .eq("scheduled_date", D);
  check(own.data?.length === 2, "setup: tech busy 08-10, tech2 busy 09-11");
  // Ask before booking: Bob's own booking uses up a free technician's slot (capacity rule).
  const realOthers = (await slotsOf(bob))?.includes("08:00");
  const bobTry = await book(bob, fx.bobHome.id, D, "08:00");
  check(
    realOthers ? !bobTry.error : bobTry.error?.message === "slot_unavailable",
    "08:00 is refused when every technician is busy or partly overlapping (unless real technicians are free)",
  );

  section("validation (SEC-05)");
  for (const [date, start, why] of [[D, "09:00", "off-grid time"], [manilaDate(0), "13:00", "today"], [manilaDate(15), "13:00", "15 days ahead"]]) {
    const res = await book(alice, fx.home.id, date, start);
    check(res.error?.message === "invalid_slot", `refused: ${why}`);
  }
  const notMine = await book(alice, fx.bobHome.id, D, "10:00");
  check(notMine.error?.message === "property_not_found", "refused: another customer's property");
  await service.from("services").update({ is_active: false }).eq("id", fx.svc.id);
  const offTier = await book(alice, fx.home.id, D, "10:00");
  check(offTier.error?.message === "tier_unavailable", "refused: a tier whose service is inactive");
  await service.from("services").update({ is_active: true }).eq("id", fx.svc.id);
  await service.from("service_areas").update({ is_active: false }).eq("id", fx.area.id);
  const offArea = await book(alice, fx.home.id, D, "10:00");
  check(offArea.error?.message === "area_inactive", "refused: a property in an inactive barangay");
  await service.from("service_areas").update({ is_active: true }).eq("id", fx.area.id);

  section("roles");
  for (const user of [tech, coord]) {
    const res = await book(user, fx.home.id, D, "10:00");
    check(res.error?.message === "not_customer", `a ${user.role} cannot book`);
    const s = await slotsOf(user);
    check(Array.isArray(s) && s.length === 0, `a ${user.role} gets no slots`);
  }
  const anonSlots = await anon.rpc("available_slots", { p_area: fx.area.id, p_date: D });
  check(Boolean(anonSlots.error), "anonymous users cannot list slots");
  const internal = await alice.client.rpc("slot_is_available", { p_date: D, p_start: "10:00", p_end: "12:00" });
  check(Boolean(internal.error), "clients cannot call the internal availability check");
} catch (e) {
  check(false, `setup: ${e.message}`);
} finally {
  await removeAll().catch((e) => check(false, `cleanup: ${e.message}`));
}

console.log(`\n${passes} passed, ${failures} failed.`);
process.exit(failures ? 1 : 0);

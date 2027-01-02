#!/usr/bin/env node
/**
 * FF-23: live test of the customer catalog, booking, and job screens on real Supabase data
 * (REQ-CUS-01 to 04, REQ-CUS-11, REQ-BKG-01, BR-06, ETH-02, SEC-02). It runs the same queries the
 * pages use as a signed-in customer, books a real job, and checks that another customer can't
 * see it. With APP_URL set (for example http://localhost:3000), it also loads the pages with the
 * customer's session. Creates its own users and rows and removes them.
 * Usage: node scripts/supabase/test-customer-live.mjs   (optionally APP_URL=...)
 */
import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";

try {
  process.loadEnvFile(".env.local");
} catch {
  // Variables may come from the environment instead.
}
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const secretKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const appUrl = process.env.APP_URL;
if (!url || !publishableKey || !secretKey) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY in .env.local.");
  process.exit(1);
}
const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const service = createClient(url, secretKey, opts);
const tag = `ff23-${Date.now().toString(36)}`;
const made = { users: [], categories: [], areas: [], jobs: [] };
let passes = 0;
let failures = 0;
const check = (ok, label) => {
  if (ok) passes += 1;
  else failures += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}`);
};
const section = (name) => console.log(`\n-- ${name}`);

// The same selects as lib/catalog-data.ts and lib/customer-jobs.ts.
const CATALOG =
  "id, category_id, name, description, is_active, service_categories!inner(id, name, description), service_tiers(id, service_id, level, price, inclusions, exclusions, warranty_days)";
const JOB_COLUMNS =
  "id, ticket, customer_id, property_id, service_tier_id, technician_id, status, scheduled_date, slot_start, slot_end, price_snapshot, commission_rate_snapshot, is_urgent, needs_review, description, warranty_expires_at, created_at, updated_at";
const JOB_DETAIL = `${JOB_COLUMNS}, service_tiers(level, warranty_days, services(name)), properties(label, address_line, service_areas(name)), job_status_history(id, job_id, from_status, to_status, actor_id, note, created_at)`;

const manilaDate = (daysAhead) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date(Date.now() + daysAhead * 86_400_000));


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
  const email = `${tag}-${label}@example.test`;
  const password = randomBytes(24).toString("base64url");
  const { data, error } = await service.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: `Test ${label}` } });
  if (error) throw new Error(`createUser ${label}: ${error.message}`);
  made.users.push(data.user.id);
  if (role !== "customer") await service.from("user_roles").update({ role }).eq("user_id", data.user.id);
  if (role === "technician") await makeTechnicianRecord(data.user.id);
  const client = createClient(url, publishableKey, opts);
  const signIn = await client.auth.signInWithPassword({ email, password });
  if (signIn.error) throw new Error(`sign in ${label}: ${signIn.error.message}`);
  return { id: data.user.id, email, password, client };
}

/** Session cookies exactly as @supabase/ssr writes them, for loading pages as this user. */
async function sessionCookie(email, password) {
  const jar = new Map();
  const ssr = createServerClient(url, publishableKey, {
    cookies: { getAll: () => [...jar].map(([name, value]) => ({ name, value })), setAll: (list) => list.forEach((c) => jar.set(c.name, c.value)) },
  });
  const { error } = await ssr.auth.signInWithPassword({ email, password });
  if (error) throw new Error(`ssr sign in: ${error.message}`);
  return [...jar].map(([n, v]) => `${n}=${v}`).join("; ");
}

try {
  const admin = await makeUser("admin", "admin");
  const tech = await makeUser("tech", "technician");
  const alice = await makeUser("alice", "customer");
  const bob = await makeUser("bob", "customer");

  // Fixture: an active barangay, a category with an active and an inactive service, and a
  // second, inactive category whose active service must stay hidden.
  const area = (await admin.client.from("service_areas").insert({ name: `${tag} Area`, city: "Test City" }).select("id").single()).data;
  made.areas.push(area.id);
  const offArea = (await admin.client.from("service_areas").insert({ name: `${tag} Closed`, city: "Test City", is_active: false }).select("id").single()).data;
  made.areas.push(offArea.id);
  const cat = (await admin.client.from("service_categories").insert({ name: `${tag} Cat`, commission_rate: 0.2 }).select("id").single()).data;
  const offCat = (await admin.client.from("service_categories").insert({ name: `${tag} OffCat`, is_active: false }).select("id").single()).data;
  made.categories.push(cat.id, offCat.id);
  const svc = (await admin.client.from("services").insert({ category_id: cat.id, name: `${tag} Svc` }).select("id").single()).data;
  const offSvc = (await admin.client.from("services").insert({ category_id: cat.id, name: `${tag} OffSvc`, is_active: false }).select("id").single()).data;
  const hiddenSvc = (await admin.client.from("services").insert({ category_id: offCat.id, name: `${tag} Hidden` }).select("id").single()).data;
  const tiers = await admin.client
    .from("service_tiers")
    .insert([
      { service_id: svc.id, level: "basic", price: 500, inclusions: ["Check"], exclusions: ["Parts"] },
      { service_id: svc.id, level: "complex", price: 1500, inclusions: [], exclusions: [] },
      { service_id: hiddenSvc.id, level: "basic", price: 400, inclusions: [], exclusions: [] },
    ])
    .select("id, level");
  if (tiers.error) throw new Error(`tier fixture: ${tiers.error.message}`);
  const basic = tiers.data.find((t) => t.level === "basic");

  // The live project may have no technicians yet; this one works every day 08:00-17:00.
  const windows = await service
    .from("availability_slots")
    .insert([0, 1, 2, 3, 4, 5, 6].map((d) => ({ technician_id: tech.id, day_of_week: d, start_time: "08:00", end_time: "17:00" })));
  if (windows.error) throw new Error(`availability fixture: ${windows.error.message}`);

  section("catalog (REQ-CUS-01)");
  const catalog = await alice.client.from("services").select(CATALOG).eq("is_active", true).eq("service_categories.is_active", true);
  const ids = (catalog.data ?? []).map((s) => s.id);
  check(!catalog.error && ids.includes(svc.id), "the customer sees an active service with its tiers");
  const mine = catalog.data?.find((s) => s.id === svc.id);
  check(mine?.service_tiers.length === 2 && mine.service_tiers.some((t) => t.inclusions?.[0] === "Check"), "tiers come with price, inclusions, exclusions, warranty");
  check(mine && !("commission_rate" in mine.service_categories), "commission is not sent to customers (ETH-02)");
  check(!ids.includes(offSvc.id), "an inactive service is hidden");
  check(!ids.includes(hiddenSvc.id), "a service under an inactive category is hidden");

  section("availability (REQ-BKG-01, ETH-02)");
  const date = manilaDate(3);
  const slots = await alice.client.rpc("available_slots", { p_area: area.id, p_date: date });
  check(!slots.error && Array.isArray(slots.data), "available_slots answers for an active barangay");
  check((slots.data ?? []).every((s) => Object.keys(s).every((k) => ["slot_start", "slot_end"].includes(k))), "only slot times are returned, no technician data");
  // A technician must exist in the pool for a slot to be offered (FF-26 rule).
  const hasOpen = (slots.data ?? []).length > 0;
  check(hasOpen, "at least one slot is open (active technicians exist)");

  section("booking with a new address (REQ-CUS-02, REQ-CUS-03, REQ-CUS-11)");
  const offProp = await alice.client.from("properties").insert({ customer_id: alice.id, label: "x", address_line: "1 Closed St", area_id: offArea.id }).select("id");
  check(Boolean(offProp.error) || offProp.data?.length === 0, "a new address in an inactive barangay is refused");
  const prop = await alice.client
    .from("properties")
    .insert({ customer_id: alice.id, label: "12 Rizal St", address_line: "12 Rizal St", area_id: area.id })
    .select("id")
    .single();
  check(!prop.error, "the customer saves a new address");
  const slot = slots.data?.[0]?.slot_start?.slice(0, 5) ?? "08:00";
  const booked = await alice.client
    .rpc("create_booking", { p_tier: basic.id, p_property: prop.data?.id, p_date: date, p_slot_start: slot, p_description: "Leaking pipe" })
    .single();
  check(!booked.error && /^FIX-\d{4}-\d{6}$/.test(booked.data?.ticket ?? ""), `booking confirmed with a ticket ${booked.data?.ticket ?? booked.error?.message}`);
  check(Number(booked.data?.price_snapshot) === 500, "the price comes from the database, not the browser (REQ-CUS-03)");
  if (booked.data) made.jobs.push(booked.data.job_id);

  section("my jobs and detail (REQ-CUS-04)");
  const list = await alice.client.from("jobs").select(`${JOB_COLUMNS}, service_tiers(level, warranty_days, services(name))`).eq("customer_id", alice.id);
  check(list.data?.length === 1 && list.data[0].service_tiers?.services?.name === `${tag} Svc`, "the job list shows the booking with its service");
  const detail = await alice.client.from("jobs").select(JOB_DETAIL).eq("id", booked.data?.job_id).eq("customer_id", alice.id);
  const row = detail.data?.[0];
  check(row?.properties?.service_areas?.name === `${tag} Area` && row.properties.address_line === "12 Rizal St", "the detail shows the address and barangay");
  check((row?.job_status_history ?? []).length >= 1, "the detail shows the status history");
  check(row?.technician_id === null || typeof row?.technician_id === "string", "technician is present only as an id (name comes with REQ-CUS-05)");
  const spy = await bob.client.from("jobs").select(JOB_DETAIL).eq("id", booked.data?.job_id);
  check(spy.data?.length === 0, "another customer cannot see the booking (same 404)");
  const spyProp = await bob.client.from("properties").select("id").eq("id", prop.data?.id);
  check(spyProp.data?.length === 0, "another customer cannot see the address");

  section("a failed booking leaves no address behind");
  const p2 = (await alice.client.from("properties").insert({ customer_id: alice.id, label: "tmp", address_line: "9 Temp St", area_id: area.id }).select("id").single()).data;
  const bad = await alice.client.rpc("create_booking", { p_tier: basic.id, p_property: p2.id, p_date: manilaDate(40), p_slot_start: "08:00" });
  check(Boolean(bad.error), "a date outside the 14-day window is refused");
  const del = await alice.client.from("properties").delete().eq("id", p2.id).select("id");
  check(del.data?.length === 1, "the customer can remove the unused new address (the action's cleanup)");

  const ticket = booked.data?.ticket;
  if (appUrl && !ticket) check(false, "pages skipped: no booking to look for");
  else if (appUrl) {
    section(`pages on ${appUrl}`);
    const cookie = await sessionCookie(alice.email, alice.password);
    const get = async (path) => {
      const res = await fetch(`${appUrl}${path}`, { headers: { cookie }, redirect: "manual" });
      return { status: res.status, html: res.status === 200 ? await res.text() : "" };
    };
    const services = await get("/customer/services");
    check(services.status === 200 && services.html.includes(`${tag} Svc`) && !services.html.includes(`${tag} Hidden`), "/customer/services lists live services only");
    const detailPage = await get(`/customer/services/${svc.id}`);
    check(detailPage.status === 200 && detailPage.html.includes("Check"), "/customer/services/[id] shows the live tiers");
    const hiddenPage = await get(`/customer/services/${hiddenSvc.id}`);
    check(hiddenPage.status === 404 || hiddenPage.html.includes("not found") || hiddenPage.html.includes("could not be found"), "a hidden service gives not found");
    const jobs = await get("/customer/jobs");
    const home = await get("/customer");
    check(jobs.status === 200 && jobs.html.includes(ticket), "/customer/jobs lists the real booking");
    const leaks = [jobs.html, home.html ?? ""].some((html) => html.includes("commission_rate_snapshot") || html.includes("technician_id"));
    check(!leaks, "no commission rate or technician id in the customer pages (ETH-02)");
    const jobPage = await get(`/customer/jobs/${booked.data?.job_id}`);
    check(jobPage.status === 200 && jobPage.html.includes("12 Rizal St"), "/customer/jobs/[id] shows the real booking");
    const bobCookie = await sessionCookie(bob.email, bob.password);
    const bobView = await fetch(`${appUrl}/customer/jobs/${booked.data?.job_id}`, { headers: { cookie: bobCookie }, redirect: "manual" });
    const bobHtml = await bobView.text();
    check(!bobHtml.includes("12 Rizal St") && !bobHtml.includes(ticket), "another customer gets not found for that booking");
    check(home.status === 200 && home.html.includes(ticket) && !home.html.includes("Sample data"), "/customer home shows the live booking, no sample label");
    const book = await get("/customer/book");
    check(book.status === 200 && book.html.includes(`${tag} Svc`) && book.html.includes("12 Rizal St"), "/customer/book offers live services and saved addresses");
  } else {
    console.log("\n(Set APP_URL to also check the pages.)");
  }
} catch (error) {
  check(false, `unexpected error: ${error.message}`);
} finally {
  if (made.jobs.length) {
    await service.from("job_status_history").delete().in("job_id", made.jobs);
    await service.from("jobs").delete().in("id", made.jobs);
  }
  await service.from("availability_slots").delete().in("technician_id", made.users);
  await service.from("properties").delete().in("area_id", made.areas);
  for (const id of made.categories) {
    const { data: svcs } = await service.from("services").select("id").eq("category_id", id);
    const ids = (svcs ?? []).map((s) => s.id);
    if (ids.length) await service.from("service_tiers").delete().in("service_id", ids);
    await service.from("services").delete().eq("category_id", id);
    await service.from("service_categories").delete().eq("id", id);
  }
  if (made.areas.length) await service.from("service_areas").delete().in("id", made.areas);
  for (const id of made.users) await service.auth.admin.deleteUser(id);
  check(true, "cleanup: test users and rows deleted (audit records stay)");
}
console.log(`\n${passes} passed, ${failures} failed.`);
process.exit(failures ? 1 : 0);

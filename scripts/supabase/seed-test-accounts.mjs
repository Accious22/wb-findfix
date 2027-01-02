#!/usr/bin/env node
/**
 * FF-17: creates one test account per role (Customer, Technician, Coordinator, Admin).
 *
 * Safe to run more than once. For each account it:
 * 1. Creates the user with a confirmed email, or finds the existing one.
 * 2. Sets the role in user_roles (the sign-up trigger always starts as Customer).
 * 3. Makes sure the profile is active, has the test name, and (Customer) a barangay.
 * 4. (Technician, migration 0009) Makes the account an Active technician with every active
 *    skill and every active barangay, home barangay Pulo (PM decision 4, FF-35), so the demo can
 *    book. Skills and areas are only added, never removed.
 * 5. (Technician) Adds weekly availability, Monday to Saturday 08:00-17:00, if the account has
 *    none yet, so booking slots open for demos (REQ-BKG-01, REQ-TEC-02). Existing windows are
 *    never changed, so an edited calendar is kept.
 *
 * Passwords are never in the repository (FF-17). Each one comes from .env.local
 * (TEST_CUSTOMER_PASSWORD and so on). If one is missing for a new account, a strong password
 * is generated and printed once: copy it to your password manager or the team's private
 * channel. If it is missing for an existing account, the password is left as it is.
 * Supabase keys are read from .env.local and never printed.
 *
 * Usage: node scripts/supabase/seed-test-accounts.mjs
 * Run supabase/seed.sql first so the Customer's barangay exists (otherwise it is skipped).
 */
import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

try {
  process.loadEnvFile(".env.local");
} catch {
  console.error("FAIL  .env.local not found. Copy .env.example to .env.local and fill it in.");
  process.exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secretKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !secretKey) {
  console.error("FAIL  NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in .env.local.");
  process.exit(1);
}

/** The test accounts. Emails use example.com, so no real inbox receives mail. */
const TEST_ACCOUNTS = [
  { role: "customer", email: "test.customer@example.com", fullName: "Test Customer", passwordVar: "TEST_CUSTOMER_PASSWORD", areaName: "Pulo" },
  {
    role: "technician",
    email: "test.technician@example.com",
    fullName: "Test Technician",
    passwordVar: "TEST_TECHNICIAN_PASSWORD",
    // 1 Monday to 6 Saturday (0 = Sunday, migration 0003).
    weeklyAvailability: { days: [1, 2, 3, 4, 5, 6], start: "08:00", end: "17:00" },
  },
  { role: "coordinator", email: "test.coordinator@example.com", fullName: "Test Coordinator", passwordVar: "TEST_COORDINATOR_PASSWORD" },
  { role: "admin", email: "test.admin@example.com", fullName: "Test Admin", passwordVar: "TEST_ADMIN_PASSWORD" },
];

const MIN_PASSWORD_LENGTH = 12;

const admin = createClient(url, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });

let failures = 0;
const generated = [];

/** Finds an auth user by email. listUsers is paged; a test project has few users. */
async function findUserByEmail(email) {
  for (let page = 1; page <= 50; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error(`list users: ${error.message}`);
    const match = data.users.find((u) => u.email?.toLowerCase() === email);
    if (match) return match;
    if (data.users.length < 200) return null;
  }
  return null;
}

async function areaIdByName(name) {
  const { data, error } = await admin.from("service_areas").select("id").eq("name", name).eq("city", "Cabuyao").maybeSingle();
  if (error) throw new Error(`find barangay ${name}: ${error.message}`);
  return data?.id ?? null;
}

async function seedAccount(account) {
  const envPassword = process.env[account.passwordVar] || "";
  if (envPassword && envPassword.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`${account.passwordVar} must be at least ${MIN_PASSWORD_LENGTH} characters.`);
  }

  let user = await findUserByEmail(account.email);
  let action;
  if (!user) {
    const password = envPassword || randomBytes(18).toString("base64url");
    const { data, error } = await admin.auth.admin.createUser({
      email: account.email,
      password,
      email_confirm: true,
      user_metadata: { full_name: account.fullName },
    });
    if (error) throw new Error(`create: ${error.message}`);
    user = data.user;
    action = "created";
    if (!envPassword) generated.push({ email: account.email, password });
  } else {
    action = "exists";
    if (envPassword) {
      const { error } = await admin.auth.admin.updateUserById(user.id, { password: envPassword });
      if (error) throw new Error(`update password: ${error.message}`);
      action = "exists, password updated from .env.local";
    }
  }

  // The sign-up trigger (0001) gives every new account the Customer role; set the real one.
  const role = await admin.from("user_roles").update({ role: account.role }).eq("user_id", user.id).select("role");
  if (role.error) throw new Error(`set role: ${role.error.message}`);
  if (role.data.length !== 1) throw new Error("set role: no user_roles row (is migration 0001 applied?)");

  const profile = { full_name: account.fullName, is_active: true };
  let areaNote = "";
  if (account.areaName) {
    const areaId = await areaIdByName(account.areaName);
    if (areaId) profile.area_id = areaId;
    else areaNote = ` (barangay ${account.areaName} not found: run supabase/seed.sql, then this script again)`;
  }
  const prof = await admin.from("profiles").update(profile).eq("id", user.id).select("id");
  if (prof.error) throw new Error(`update profile: ${prof.error.message}`);
  if (prof.data.length !== 1) throw new Error("update profile: no profiles row (is migration 0001 applied?)");

  let technicianNote = "";
  if (account.role === "technician") technicianNote = await seedTechnician(user.id);

  let availabilityNote = "";
  if (account.weeklyAvailability) {
    const { days, start, end } = account.weeklyAvailability;
    const existing = await admin.from("availability_slots").select("id").eq("technician_id", user.id).limit(1);
    if (existing.error) throw new Error(`read availability: ${existing.error.message} (is migration 0003 applied?)`);
    if (existing.data.length === 0) {
      const rows = days.map((day) => ({ technician_id: user.id, day_of_week: day, start_time: start, end_time: end }));
      const added = await admin.from("availability_slots").insert(rows);
      if (added.error) throw new Error(`add availability: ${added.error.message}`);
      availabilityNote = `, availability added (Mon-Sat ${start}-${end})`;
    } else {
      availabilityNote = ", availability kept";
    }
  }

  console.log(`OK    ${account.role.padEnd(11)} ${account.email}  ${action}${areaNote}${technicianNote}${availabilityNote}`);
}

/** PM decision 4 (FF-35): the test technician is Active with every skill and barangay. */
async function seedTechnician(userId) {
  const [cats, areas] = await Promise.all([
    admin.from("service_categories").select("id").eq("is_active", true),
    admin.from("service_areas").select("id, name").eq("is_active", true),
  ]);
  if (cats.error) throw new Error(`read categories: ${cats.error.message}`);
  if (areas.error) throw new Error(`read barangays: ${areas.error.message}`);
  if (!areas.data.length) return " (no active barangays: run supabase/seed.sql first)";
  const home = areas.data.find((a) => a.name === "Pulo") ?? areas.data[0];

  const existing = await admin.from("technicians").select("status, approved_at").eq("profile_id", userId).maybeSingle();
  if (existing.error) throw new Error(`read technician: ${existing.error.message} (is migration 0009 applied?)`);
  // Service areas first: the home barangay must already be one of them (0009 trigger).
  if (!existing.data) {
    const made = await admin.from("technicians").insert({ profile_id: userId, status: "pending", home_area_id: home.id });
    if (made.error) throw new Error(`add technician: ${made.error.message}`);
  }
  const areaRows = areas.data.map((a) => ({ technician_id: userId, area_id: a.id }));
  const addAreas = await admin.from("technician_service_areas").upsert(areaRows, { ignoreDuplicates: true });
  if (addAreas.error) throw new Error(`add service areas: ${addAreas.error.message}`);
  const skillRows = cats.data.map((c) => ({ technician_id: userId, category_id: c.id }));
  if (skillRows.length) {
    const addSkills = await admin.from("technician_skills").upsert(skillRows, { ignoreDuplicates: true });
    if (addSkills.error) throw new Error(`add skills: ${addSkills.error.message}`);
  }
  const update = { status: "active", status_reason: null };
  if (!existing.data?.approved_at) update.approved_at = new Date().toISOString();
  const active = await admin.from("technicians").update(update).eq("profile_id", userId).select("status");
  if (active.error || active.data.length !== 1) throw new Error(`activate technician: ${active.error?.message ?? "no row"}`);
  return `, technician active (${skillRows.length} skills, ${areaRows.length} barangays)`;
}

for (const account of TEST_ACCOUNTS) {
  try {
    await seedAccount(account);
  } catch (error) {
    failures++;
    console.log(`FAIL  ${account.role.padEnd(11)} ${account.email}  ${error.message}`);
  }
}

if (generated.length) {
  console.log("\nGenerated passwords (shown once). Share them only in the team's private channel;");
  console.log("never commit them. To choose your own, set TEST_<ROLE>_PASSWORD in .env.local and run again.");
  for (const { email, password } of generated) console.log(`  ${email}  ${password}`);
}

console.log(failures ? `\n${failures} account(s) failed.` : "\nAll test accounts are ready.");
process.exit(failures ? 1 : 0);

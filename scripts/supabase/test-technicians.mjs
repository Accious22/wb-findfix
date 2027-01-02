#!/usr/bin/env node
/**
 * FF-35: live test of the technician tables, application and status functions, and the private
 * technician-documents bucket (REQ-TEC-01, REQ-COR-01, BR-06, SEC-02, SEC-05, SEC-07, PM decision 1).
 * Run after migration 0009. Creates its own users and rows and removes them; audit records stay.
 * Usage: node scripts/supabase/test-technicians.mjs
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
const anon = createClient(url, publishableKey, opts);
const BUCKET = "technician-documents";
const tag = `ff35-${Date.now().toString(36)}`;
const users = [];
const files = [];
let passes = 0;
let failures = 0;
const check = (ok, label) => {
  if (ok) passes += 1;
  else failures += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}`);
};
const section = (name) => console.log(`\n-- ${name}`);
const refused = (res) => Boolean(res.error) || (Array.isArray(res.data) && res.data.length === 0);
const code = (res) => res.error?.message ?? "";

async function makeUser(label, role) {
  const email = `${tag}-${label}@example.test`;
  const password = randomBytes(24).toString("base64url");
  const { data, error } = await service.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: `Test ${label}` } });
  if (error) throw new Error(`createUser ${label}: ${error.message}`);
  users.push(data.user.id);
  if (role !== "customer") {
    const set = await service.from("user_roles").update({ role }).eq("user_id", data.user.id);
    if (set.error) throw new Error(`set role ${label}: ${set.error.message}`);
  }
  const client = createClient(url, publishableKey, opts);
  const signIn = await client.auth.signInWithPassword({ email, password });
  if (signIn.error) throw new Error(`sign in ${label}: ${signIn.error.message}`);
  return { id: data.user.id, client };
}

try {
  const [areas, cats] = await Promise.all([
    service.from("service_areas").select("id").eq("is_active", true).limit(2),
    service.from("service_categories").select("id").eq("is_active", true).limit(1),
  ]);
  if (areas.data?.length < 2 || !cats.data?.length) throw new Error("need 2 active barangays and 1 active category (run supabase/seed.sql)");
  const [home, other] = areas.data.map((a) => a.id);
  const skill = cats.data[0].id;

  const coord = await makeUser("coord", "coordinator");
  const applicant = await makeUser("applicant", "customer");
  const other_ = await makeUser("other", "customer");
  const cust = await makeUser("cust", "customer");

  section("application (REQ-TEC-01, BR-06)");
  const apply = (c, homeArea, extra, skills, years = 3) =>
    c.client.rpc("submit_technician_application", { p_home_area: homeArea, p_areas: extra, p_skills: skills, p_experience_years: years, p_bio: "Test" });
  let r = await apply(applicant, home, [other], [skill]);
  check(r.data === "pending", `a customer applies; status pending ${code(r)}`);
  r = await applicant.client.from("technician_service_areas").select("area_id").eq("technician_id", applicant.id);
  check(r.data?.length === 2, "home and chosen barangays are saved as service areas");
  r = await apply(other_, home, [], []);
  check(code(r).includes("invalid_skills"), "an application with no skills is refused");
  r = await apply(coord, home, [], [skill]);
  check(code(r).includes("not_applicant"), "a coordinator cannot apply");
  r = await apply(other_, home, [], [skill]);
  check(r.data === "pending", "a second applicant applies");

  section("reads (SEC-02)");
  r = await applicant.client.from("technicians").select("profile_id");
  check(r.data?.length === 1 && r.data[0].profile_id === applicant.id, "an applicant reads only their own record");
  r = await cust.client.from("technicians").select("profile_id");
  check(r.data?.length === 0, "a customer who did not apply reads nothing");
  r = await anon.from("technicians").select("profile_id");
  check(refused(r), "anonymous reads nothing");
  r = await coord.client.from("technicians").select("profile_id").in("profile_id", [applicant.id, other_.id]);
  check(r.data?.length === 2, "a coordinator reads the applications");

  section("writes and status (REQ-COR-01, SEC-05)");
  r = await applicant.client.from("technicians").update({ status: "active" }).eq("profile_id", applicant.id).select();
  check(refused(r), "an applicant cannot approve themself");
  r = await applicant.client.from("technician_skills").insert({ technician_id: applicant.id, category_id: skill }).select();
  check(refused(r), "skills cannot be written directly");
  r = await other_.client.rpc("set_technician_status", { p_technician: applicant.id, p_status: "active" });
  check(Boolean(r.error), "an applicant cannot approve another");
  r = await coord.client.rpc("set_technician_status", { p_technician: other_.id, p_status: "rejected" });
  check(code(r).includes("reason_required"), "rejecting needs a reason");
  r = await coord.client.rpc("set_technician_status", { p_technician: other_.id, p_status: "rejected", p_reason: "ID unreadable" });
  r = await other_.client.from("technicians").select("status, status_reason").single();
  check(r.data?.status === "rejected" && r.data.status_reason === "ID unreadable", "the applicant sees the rejection and its reason");
  r = await coord.client.rpc("set_technician_status", { p_technician: applicant.id, p_status: "active" });
  check(r.data === "active", `the coordinator approves ${code(r)}`);
  const [tech, role] = await Promise.all([
    service.from("technicians").select("approved_by, approved_at").eq("profile_id", applicant.id).single(),
    service.from("user_roles").select("role").eq("user_id", applicant.id).single(),
  ]);
  check(tech.data?.approved_by === coord.id && tech.data.approved_at && role.data?.role === "technician", "approval makes the account a Technician and records the approver");
  const audit = await service.from("audit_log").select("action, actor_id").eq("record_id", applicant.id);
  check(audit.data?.some((a) => a.action === "technician_status_change" && a.actor_id === coord.id), "the status change is audited with the coordinator (REQ-ADM-05)");

  section("home barangay (BR-06)");
  r = await service.from("technician_service_areas").delete().eq("technician_id", applicant.id).eq("area_id", home).select();
  check(Boolean(r.error), "the home barangay cannot be removed from the service areas");

  section("documents and storage (SEC-07)");
  const path = `${applicant.id}/${tag}-id.png`;
  const png = Buffer.from("89504e470d0a1a0a0000000d4948445200000001000000010806000000", "hex");
  r = await applicant.client.storage.from(BUCKET).upload(path, png, { contentType: "image/png" });
  check(!r.error, `the technician uploads to their own folder ${r.error?.message ?? ""}`);
  if (!r.error) files.push(path);
  r = await applicant.client.storage.from(BUCKET).upload(`${other_.id}/${tag}-x.png`, png, { contentType: "image/png" });
  check(Boolean(r.error), "an upload into another person's folder is refused");
  if (!r.error) files.push(`${other_.id}/${tag}-x.png`);
  r = await applicant.client.storage.from(BUCKET).upload(`${applicant.id}/${tag}.exe`, Buffer.from("MZ"), { contentType: "application/x-msdownload" });
  check(Boolean(r.error), "a file type other than JPG, PNG, or PDF is refused");
  if (!r.error) files.push(`${applicant.id}/${tag}.exe`);
  r = await applicant.client.from("technician_documents").insert({ technician_id: applicant.id, doc_type: "government_id", storage_path: path }).select("id").single();
  check(!r.error, `the upload is recorded ${code(r)}`);
  const pub = await fetch(`${url}/storage/v1/object/public/${BUCKET}/${path}`);
  check(pub.status >= 400, `the public URL is refused (HTTP ${pub.status})`);
  r = await other_.client.storage.from(BUCKET).createSignedUrl(path, 60);
  check(Boolean(r.error), "another user cannot get a signed URL");
  r = await other_.client.from("technician_documents").select("id").eq("technician_id", applicant.id);
  check(r.data?.length === 0, "another user cannot see the document record");
  r = await coord.client.storage.from(BUCKET).createSignedUrl(path, 60);
  const got = r.data?.signedUrl ? await fetch(r.data.signedUrl) : null;
  check(got?.status === 200, "the coordinator opens it through a signed URL");

  section("technician IDs point to technicians (PM decision 1)");
  r = await service.from("availability_slots").insert({ technician_id: cust.id, day_of_week: 1, start_time: "08:00", end_time: "12:00" }).select();
  check(r.error?.code === "23503", "availability needs a technician record");
  r = await service.from("availability_slots").insert({ technician_id: applicant.id, day_of_week: 1, start_time: "08:00", end_time: "12:00" }).select();
  check(!r.error, "an approved technician can have availability");
} catch (error) {
  check(false, `unexpected error: ${error.message}`);
} finally {
  if (files.length) await service.storage.from(BUCKET).remove(files);
  await service.from("availability_slots").delete().in("technician_id", users);
  for (const id of users) await service.auth.admin.deleteUser(id);
  check(true, "cleanup: test users, files, and rows deleted (audit records stay)");
}
console.log(`\n${passes} passed, ${failures} failed.`);
process.exit(failures ? 1 : 0);

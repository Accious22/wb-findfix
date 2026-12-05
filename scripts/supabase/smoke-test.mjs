#!/usr/bin/env node
/**
 * FF-07: Supabase Auth and Storage smoke test.
 *
 * Reads keys from .env.local, never prints them, and removes everything it creates:
 * 1. Checks the environment variables (secret key not exposed as NEXT_PUBLIC_).
 * 2. Auth: creates a confirmed test user (secret key), then signs in as that user (publishable key).
 * 3. Storage: creates a private bucket, uploads a file, confirms the public URL is refused,
 *    an anonymous download is refused, and a short-lived signed URL works.
 * 4. Deletes the file, the bucket, and the test user.
 *
 * Usage: node scripts/supabase/smoke-test.mjs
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
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const secretKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

let failures = 0;
const pass = (msg) => console.log(`PASS  ${msg}`);
const fail = (msg) => {
  failures++;
  console.log(`FAIL  ${msg}`);
};

// 1. Environment
if (!url || !publishableKey || !secretKey) {
  fail("NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY must all be set");
  process.exit(1);
}
if (publishableKey.startsWith("sb_secret_") || publishableKey === secretKey) {
  fail("NEXT_PUBLIC_SUPABASE_ANON_KEY holds a secret key. Use the publishable key there (SEC-06).");
  process.exit(1);
}
pass("environment variables set; the public variable does not hold the secret key");

const noSession = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(url, secretKey, noSession);
const anon = createClient(url, publishableKey, noSession);

const stamp = Date.now();
const email = `ff07-smoke-${stamp}@example.com`;
const password = randomBytes(24).toString("base64url");
const bucket = `ff07-smoke-${stamp}`;
const path = "smoke/hello.txt";
let userId;
let bucketCreated = false;

try {
  // 2. Auth
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (created.error) throw new Error(`create test user: ${created.error.message}`);
  userId = created.data.user.id;
  pass("Auth: test user created");

  const signIn = await anon.auth.signInWithPassword({ email, password });
  if (signIn.error || !signIn.data.session) fail(`Auth: sign in failed (${signIn.error?.message ?? "no session"})`);
  else pass("Auth: test user signed in with the publishable key");

  // 3. Storage
  const made = await admin.storage.createBucket(bucket, { public: false });
  if (made.error) throw new Error(`create bucket: ${made.error.message}`);
  bucketCreated = true;
  pass("Storage: private bucket created");

  const up = await admin.storage.from(bucket).upload(path, new Blob(["FF-07 smoke test"]), {
    contentType: "text/plain",
  });
  if (up.error) throw new Error(`upload: ${up.error.message}`);
  pass("Storage: file uploaded");

  const publicUrl = admin.storage.from(bucket).getPublicUrl(path).data.publicUrl;
  const publicRes = await fetch(publicUrl);
  if (publicRes.ok) fail("Storage: the file is readable through a public URL");
  else pass(`Storage: public URL refused (HTTP ${publicRes.status})`);

  const anonDl = await createClient(url, publishableKey, noSession).storage.from(bucket).download(path);
  if (anonDl.data) fail("Storage: anonymous download succeeded on a private bucket");
  else pass("Storage: anonymous download refused");

  const signed = await admin.storage.from(bucket).createSignedUrl(path, 60);
  if (signed.error) throw new Error(`signed URL: ${signed.error.message}`);
  const signedRes = await fetch(signed.data.signedUrl);
  const body = signedRes.ok ? await signedRes.text() : "";
  if (body === "FF-07 smoke test") pass("Storage: 60-second signed URL returns the file (SEC-07)");
  else fail(`Storage: signed URL did not return the file (HTTP ${signedRes.status})`);
} catch (error) {
  fail(error.message);
} finally {
  // 4. Cleanup
  if (bucketCreated) {
    await admin.storage.from(bucket).remove([path]);
    const del = await admin.storage.deleteBucket(bucket);
    if (del.error) fail(`cleanup: bucket ${bucket} not deleted (${del.error.message})`);
    else pass("cleanup: bucket deleted");
  }
  if (userId) {
    const del = await admin.auth.admin.deleteUser(userId);
    if (del.error) fail(`cleanup: test user not deleted (${del.error.message})`);
    else pass("cleanup: test user deleted");
  }
}

console.log(failures ? `\n${failures} check(s) failed.` : "\nAll checks passed.");
process.exit(failures ? 1 : 0);

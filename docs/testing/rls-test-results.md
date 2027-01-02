# RLS Test Results: Schema v1 and Sprint 2 backend

**Related issues:** FF-16 (#16), FF-14 (#14), FF-15 (#15) | **Requirements:** SEC-02, REQ-CUS-01, REQ-ADM-03, REQ-ADM-07, BR-01, BR-02, BR-03, BR-06 | **Tested on:** live Supabase project | **Tester:** Accious22 (PM) | **Date:** December 13, 2026

Schema v1 = migrations `0001_identity_profiles_and_roles.sql` (profiles, user_roles) and `0002_catalog_and_service_areas.sql` (service_areas, barangay_adjacency, service_categories, services, service_tiers).

## How to run

1. Apply both migrations to the Supabase project (SQL Editor, in order).
2. RLS enabled: run `supabase/checks/rls-enabled.sql` in the SQL Editor. Query 2 must return no rows.
3. Identity tables: `node scripts/supabase/test-auth-roles.mjs` (FF-15, 18 checks).
4. Catalog tables: `node scripts/supabase/test-rls.mjs` (FF-16, 78 checks).

Both scripts create temporary users and rows, sign in as each role with the publishable key, and delete everything at the end. Keys come from `.env.local` and are never printed. Paste the summary line of each run (for example `92 passed, 0 failed.`) below.

## 1. RLS enabled on every table

| TC ID | Check | Expected | Actual | Status |
|---|---|---|---|---|
| TC-RLS-01 | `rls-enabled.sql` query 2 | No rows | As expected | Pass |
| TC-RLS-02 | `rls-enabled.sql` query 1: profiles, user_roles, service_areas, barangay_adjacency, service_categories, services, service_tiers | `rls_enabled = true`, policies ≥ 1 | As expected | Pass |

## 2. Results per role

C = Customer, T = Technician, K = Coordinator, A = Admin, Anon = signed out. ✅ = allowed, ⛔ = blocked (error, or 0 rows returned or changed).

| TC ID | Table | Action | C | T | K | A | Anon | Script | Status |
|---|---|---|---|---|---|---|---|---|---|
| TC-RLS-03 | profiles | Read another customer's profile | ⛔ | ⛔ | ✅ | ✅ | ⛔ | test-rls (C, T), test-auth-roles (A, Anon) | Pass |
| TC-RLS-04 | profiles | Read or edit own profile (not `is_active`) | ✅ | ✅ | ✅ | ✅ | n/a | test-auth-roles | Pass |
| TC-RLS-05 | user_roles | Change own role, insert a role, call `assign_role()` | ⛔ | ⛔ | ⛔ | ✅ (not own role) | ⛔ | test-auth-roles | Pass |
| TC-RLS-06 | service_areas, service_categories, services | Read active rows | ✅ | ✅ | ✅ | ✅ | ⛔ | test-rls | Pass |
| TC-RLS-07 | service_areas, service_categories, services | Read inactive rows | ⛔ | ⛔ | ✅ | ✅ | ⛔ | test-rls | Pass |
| TC-RLS-08 | service_tiers | Read tiers and prices | ✅ | ✅ | ✅ | ✅ | ⛔ | test-rls | Pass |
| TC-RLS-09 | all catalog tables | Add a row | ⛔ | ⛔ | ⛔ | ✅ | ⛔ | test-rls | Pass |
| TC-RLS-10 | service_tiers | Change a price | ⛔ | ⛔ | ⛔ (SRS 6) | ✅ | ⛔ | test-rls | Pass |
| TC-RLS-11 | service_categories | Change a commission rate | ⛔ | ⛔ | ⛔ | ✅ | ⛔ | test-rls | Pass |
| TC-RLS-12 | service_areas / services | Deactivate or delete | ⛔ | ⛔ | ⛔ | ✅ | ⛔ | test-rls | Pass |
| TC-RLS-13 | barangay_adjacency | Read pairs | ✅ | ✅ | ✅ | ✅ | ⛔ | test-rls | Pass |
| TC-RLS-14 | barangay_adjacency | Add or delete a pair | ⛔ | ⛔ | ⛔ | ✅ | ⛔ | test-rls | Pass |
| TC-RLS-15 | any | Admin rights after the Admin is deactivated | n/a | n/a | n/a | ⛔ | n/a | test-rls, test-auth-roles | Pass |

## 3. Data rules enforced by the database

| TC ID | Rule | Expected | Script | Status |
|---|---|---|---|---|
| TC-DB-01 | BR-03 warranty default by level | Basic 7, Standard 14, Complex 30 days when not given | test-rls | Pass |
| TC-DB-02 | BR-03 one tier per level | A second Basic tier for the same service is rejected | test-rls | Pass |
| TC-DB-03 | BR-01 price above zero | Price 0 is rejected | test-rls | Pass |
| TC-DB-04 | BR-02 commission rate below 100 percent | Rate 1.0 is rejected | test-rls | Pass |
| TC-DB-05 | BR-06 neighbors in both directions | Adding A–B adds B–A; deleting A–B deletes B–A | test-rls | Pass |
| TC-DB-06 | BR-06 no self-neighbor | A–A is rejected | test-rls | Pass |
| TC-DB-07 | Sign-up role | A new account is always Customer, whatever the sign-up data says | test-auth-roles | Pass |

## 4. Run log

| Date | Script | Result | Tester | Notes |
|---|---|---|---|---|
| 2026-12-13 | rls-enabled.sql | Every table has RLS enabled; no table without RLS | Accious22 (PM) | Run in the Supabase SQL Editor after applying 0002 |
| | test-auth-roles.mjs | | | Pass |
| 2026-12-13 | test-rls.mjs | 78 passed, 0 failed | Accious22 (PM) | Live Supabase after applying 0002; all temporary rows and users cleaned up |

## 5. Sprint 2 backend (migrations 0003 to 0008)

**Related issues:** FF-24 (#24), FF-25 (#25), FF-27 (#27), FF-26 (#26), FF-28 (#28), FF-85 (#90) | **Pull requests:** #125, #126, #127, #128, #129, #130 | **Requirements:** SEC-02, SEC-03, SEC-04, SEC-05, REQ-CUS-02 to 05, REQ-CUS-11, REQ-TEC-02, REQ-COR-02, REQ-BKG-01, REQ-BKG-05, REQ-ADM-01, REQ-ADM-02, REQ-ADM-05, BR-01, BR-02, BR-09, ETH-02 | **Tested on:** live Supabase project | **Tester:** Accious22 (PM) | **Date:** January 2, 2027

Migrations, applied in the SQL Editor in this order: `0003_bookings_properties_jobs_slots.sql`, `0004_job_tickets_and_snapshots.sql`, `0005_audit_log.sql`, `0006_booking_functions.sql`, `0007_login_attempts.sql`, `0008_admin_account_status.sql`.

### How to run

1. Apply the six migrations in number order. Run `supabase/checks/rls-enabled.sql`: query 2 must return no rows.
2. From the FF-26 branch (or `dev` once merged): `node scripts/supabase/test-rls-bookings.mjs`, `node scripts/supabase/test-audit-log.mjs`, `node scripts/supabase/test-booking.mjs`.
3. From the FF-85 branch (or `dev` once merged): `node scripts/supabase/test-login-lockout.mjs` (Node 22.18 or later), `node scripts/supabase/test-admin-users.mjs`.

Each script creates its own users and rows and deletes them at the end. Audit records stay (the log is insert-only), with a null actor once the test user is deleted. Each booking test uses up real ticket numbers; gaps are allowed.

### Results per role

C = Customer, T = Technician, K = Coordinator, A = Admin, Anon = signed out. ✅ = allowed, ⛔ = blocked.

| TC ID | Table or function | Action | C | T | K | A | Anon | Script | Status |
|---|---|---|---|---|---|---|---|---|---|
| TC-RLS-16 | properties | Read or write own (new ones in an active barangay) | ✅ | ⛔ | read | read | ⛔ | test-rls-bookings | Pass |
| TC-RLS-17 | jobs | Read | own | assigned only | all | all | ⛔ | test-rls-bookings | Pass |
| TC-RLS-18 | jobs | Insert directly | ⛔ | ⛔ | ⛔ | ⛔ | ⛔ | test-rls-bookings | Pass |
| TC-RLS-19 | jobs | Update status and technician (active technician only) | ⛔ | ⛔ | ✅ | ✅ | ⛔ | test-rls-bookings | Pass |
| TC-RLS-20 | jobs | Change price or ticket | ⛔ | ⛔ | ⛔ | ⛔ (even the secret key) | ⛔ | test-rls-bookings | Pass |
| TC-RLS-21 | job_status_history | Read | own jobs | assigned jobs | all | all | ⛔ | test-rls-bookings | Pass |
| TC-RLS-22 | job_status_history | Write directly | ⛔ | ⛔ | ⛔ | ⛔ | ⛔ | test-rls-bookings | Pass |
| TC-RLS-23 | availability_slots | Read or write | ⛔ | own | read | read | ⛔ | test-rls-bookings | Pass |
| TC-RLS-24 | app_settings | Read / change a value | read | read | read | ✅ | ⛔ | test-rls-bookings | Pass |
| TC-RLS-25 | audit_log | Read | ⛔ | ⛔ | ⛔ | ✅ | ⛔ | test-audit-log | Pass |
| TC-RLS-26 | audit_log | Insert, edit, or delete | ⛔ | ⛔ | ⛔ | ⛔ (even the secret key) | ⛔ | test-audit-log | Pass |
| TC-RLS-27 | available_slots(), create_booking() | List slots and book | ✅ | ⛔ | ⛔ | ⛔ | ⛔ | test-booking | Pass |
| TC-RLS-28 | login_attempts | Read, insert, or delete | ⛔ | ⛔ | ⛔ | ⛔ | ⛔ | test-login-lockout | Pass |
| TC-RLS-29 | set_account_active(), assign_role() | Change another user's status or role | ⛔ | ⛔ | ⛔ | ✅ (not own) | ⛔ | test-admin-users | Pass |
| TC-RLS-30 | all new tables | Access after the account is deactivated | ⛔ | ⛔ | ⛔ | ⛔ | n/a | test-rls-bookings, test-admin-users | Pass |

### Data and business rules

| TC ID | Rule | Expected | Script | Status |
|---|---|---|---|---|
| TC-DB-08 | ERD decision 1 | A job cannot use another customer's property | test-rls-bookings | Pass |
| TC-DB-09 | REQ-CUS-03 | A property's address cannot change while it has an open job; its label can | test-rls-bookings | Pass |
| TC-DB-10 | REQ-CUS-04 | Each job gets a unique `FIX-YYYY-NNNNNN` ticket (Manila year); a sent ticket is ignored | test-rls-bookings | Pass |
| TC-DB-11 | BR-01, BR-02 | The tier price and commission rate are copied at booking; later catalog changes don't alter the job | test-rls-bookings | Pass |
| TC-DB-12 | SRS Section 6 | Invalid settings (15 for 15 percent, a job cap of 0) are refused | test-rls-bookings | Pass |
| TC-DB-13 | REQ-CUS-05 | Every status change writes history with the acting user | test-rls-bookings | Pass |
| TC-DB-14 | REQ-ADM-05 | Price, commission, role, job status, setting, and account status changes are audited with actor, old and new values, and time | test-audit-log, test-admin-users | Pass |
| TC-DB-15 | REQ-CUS-02, SEC-05 | A valid booking creates a Requested job; off-grid times, today, more than 14 days ahead, another customer's property, inactive service, and inactive barangay are refused | test-booking | Pass |
| TC-DB-16 | REQ-BKG-05 | A technician with an overlapping job is not offered the slot | test-booking (see note 1) | Pass |
| TC-DB-17 | SEC-03 | 5 failures lock the email + IP pair for 1 minute, growing to 2, 4 ... 60; another IP or email is not locked; 12 simultaneous attempts let 5 through | test-login-lockout | Pass |
| TC-DB-18 | SEC-04 | The 11th AI request in a minute gets 429; another IP is not limited | test-login-lockout | Pass |
| TC-DB-19 | REQ-ADM-01 | A deactivated user has no role and cannot sign in (`user_banned`); after reactivation they can | test-admin-users | Pass |

**Note 1:** on the live project, TC-DB-16 can't exclude real technicians who have availability, so it passes either way there. The strict overlap cases (a 09:00–11:00 job blocks the 08:00 and 10:00 slots; adjacent slots stay free) passed in the local PGlite test of all migrations (156 checks), described in PRs #128 and #130.

### Browser checks

| TC ID | Check | Expected | Status |
|---|---|---|---|
| TC-UI-01 | Sign in with a wrong password 5 times | The 6th try says "Try again in 1 minute" | Pass (2027-01-02): "Try again in 1 minute" on the 6th try |
| TC-UI-02 | Admin → Users at 375 px wide | List, search, and controls usable; 44 px targets | Pass (2027-01-02): search present, controls 44 px or more, no sideways page scroll |
| TC-UI-03 | Create a Coordinator | The temporary password is shown once; the account appears with its role | Pass (2027-01-02): password shown once, gone after reload; listed as Coordinator |
| TC-UI-04 | Deactivate the test Customer, then sign in as them | "This account has been deactivated"; after reactivation, sign-in works | Pass (2027-01-02): deactivated message shown; signs in again after reactivation |

### Run log

| Date | Script | Result | Tester | Notes |
|---|---|---|---|---|
| 2027-01-02 | rls-enabled.sql | Pending | Accious22 (PM) | Run after 0008; query 2 must return no rows |
| 2027-01-02 | test-rls-bookings.mjs | 77 passed, 0 failed | Accious22 (PM) | After applying 0003 to 0008 |
| 2027-01-02 | test-audit-log.mjs | 20 passed, 0 failed | Accious22 (PM) | |
| 2027-01-02 | test-booking.mjs | 18 passed, 0 failed | Accious22 (PM) | See note 1 |
| 2027-01-02 | test-login-lockout.mjs | 18 passed, 0 failed | Accious22 (PM) | Node v26.10 |
| 2027-01-02 | test-admin-users.mjs | 13 passed, 0 failed | Accious22 (PM) | Audit checks ran (0005 applied) |
| 2027-01-02 | Browser checks TC-UI-01 to 04 | 8 of 8 checks passed | Accious22 (PM) | Headless Chrome on a production build of `dev`; temporary accounts deleted |

## Not covered yet

Tables from later migrations (technicians, skills, dispatch offers, payments, and the rest of SRS Section 6) get RLS tests when their migrations land. Add their rows here in the same pull request (SEC-02: RLS before merge).

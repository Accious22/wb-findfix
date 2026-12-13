# RLS Test Results: Schema v1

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

## Not covered yet

Tables from later migrations (technicians, jobs, payments, and the rest of SRS Section 6) get RLS tests when their migrations land. Add their rows here and extend `test-rls.mjs` in the same pull request (SEC-02: RLS before merge).

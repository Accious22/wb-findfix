# Test Cases: Authentication and Role-Based Access

**Related issues:** FF-11 (#11), FF-13 (#13), FF-15 (#15), FF-16 (#16), FF-28 (#28), FF-18 (#18) | **Requirements:** REQ-AUTH-01, REQ-AUTH-02, REQ-AUTH-03, REQ-ADM-02, SEC-01, SEC-02, SEC-03, SEC-05, SEC-06 | **Tested on:** live Supabase project and a production build of `dev` (commit 9b95c93) | **Tester:** Accious22 (PM), using the automated scripts below | **Date:** January 2, 2027

The automated cases run against the live Supabase project with temporary accounts. Each script creates its own users and deletes them at the end. Keys come from `.env.local` and are never printed. The browser cases (TC-AUTH-UI-*) are run by hand on the Vercel preview and recorded when done.

## How to run
```bash
node scripts/supabase/smoke-test.mjs          # FF-07: Auth sign-in and private Storage
node scripts/supabase/test-auth-roles.mjs     # FF-15: registration, roles, profile RLS
npm run build && npx next start -p 3000       # then, in another terminal:
node scripts/supabase/test-route-guards.mjs http://localhost:3000   # FF-13: routing and profile
node scripts/supabase/test-login-lockout.mjs  # FF-28: lockout and rate limiting
node scripts/supabase/test-rls.mjs            # FF-16: RLS on schema v1
```

## Registration and login (REQ-AUTH-01)
| TC ID | Requirement | Role | Preconditions | Steps | Expected result | Actual result | Status | Date |
|---|---|---|---|---|---|---|---|---|
| TC-AUTH-01 | REQ-AUTH-01 | New user | None | Create a user with a full name; read their profile | A profile exists with the sign-up name | As expected | Pass | 2027-01-02 |
| TC-AUTH-02 | REQ-AUTH-01, SEC-05 | New user | None | Register with `role: "admin"` in the sign-up metadata | The account gets the Customer role; the metadata role is ignored | As expected | Pass | 2027-01-02 |
| TC-AUTH-03 | REQ-AUTH-01 | Customer | Confirmed account | Sign in with email and password using the publishable key | Sign-in succeeds | As expected | Pass | 2027-01-02 |
| TC-AUTH-04 | REQ-AUTH-01, REQ-ADM-02 | Admin | Active Admin | Assign the Technician role to a user | Role changes; `assigned_by` records the Admin | As expected | Pass | 2027-01-02 |
| TC-AUTH-05 | REQ-ADM-02 | Admin | Active Admin | Change own role | Refused | As expected | Pass | 2027-01-02 |
| TC-AUTH-06 | REQ-ADM-02 | Admin | Deactivated Admin | Assign a role | Refused | As expected | Pass | 2027-01-02 |
| TC-AUTH-07 | SEC-05 | Customer | Signed in | Change own role directly, insert a role row, call `assign_role()` | All three refused | As expected | Pass | 2027-01-02 |

## Role routing (REQ-AUTH-02, SEC-05)
| TC ID | Requirement | Role | Preconditions | Steps | Expected result | Actual result | Status | Date |
|---|---|---|---|---|---|---|---|---|
| TC-AUTH-08 | REQ-AUTH-02 | Signed out | No session | Open `/customer`, `/admin`, `/profile` | Redirect to `/login?next=…` | As expected | Pass | 2027-01-02 |
| TC-AUTH-09 | REQ-AUTH-02 | Each of the 4 roles | Signed in | Open own dashboard | Opens | As expected (4 of 4) | Pass | 2027-01-02 |
| TC-AUTH-10 | REQ-AUTH-02, SEC-05 | Each of the 4 roles | Signed in | Open each of the other three modules | Redirect to own dashboard | As expected (12 of 12) | Pass | 2027-01-02 |
| TC-AUTH-11 | REQ-AUTH-02 | Each of the 4 roles | Signed in | Open `/login` | Redirect to own dashboard | As expected (4 of 4) | Pass | 2027-01-02 |
| TC-AUTH-12 | REQ-AUTH-02 | Customer | Signed in | `/login?next=/profile`; `?next=/admin` | Goes to `/profile`; another role's module goes to `/customer` | As expected | Pass | 2027-01-02 |
| TC-AUTH-13 | SEC-05 | Customer | Signed in | `/login?next=//evil.example` and `?next=/\evil.example` | Stays on FindFIX (no open redirect) | As expected | Pass | 2027-01-02 |
| TC-AUTH-14 | REQ-ADM-02 | Coordinator | Account deactivated | Open `/coordinator` | Redirect to `/login` | As expected | Pass | 2027-01-02 |

## Profile (REQ-AUTH-03)
| TC ID | Requirement | Role | Preconditions | Steps | Expected result | Actual result | Status | Date |
|---|---|---|---|---|---|---|---|---|
| TC-AUTH-15 | REQ-AUTH-03 | Each role | Signed in | Open `/profile` | Opens | As expected (4 of 4) | Pass | 2027-01-02 |
| TC-AUTH-16 | REQ-AUTH-03 | Technician | Signed in | Edit own name, phone, and barangay | Saved; phone normalized | As expected | Pass | 2027-01-02 |
| TC-AUTH-17 | REQ-AUTH-03, SEC-02 | Customer, Technician | Signed in | Edit another user's profile | Refused | As expected | Pass | 2027-01-02 |
| TC-AUTH-18 | SEC-05 | Customer | Signed in | Set own `is_active` | Refused | As expected | Pass | 2027-01-02 |

## Lockout and rate limiting (SEC-03, SEC-04; FF-28)
| TC ID | Requirement | Role | Preconditions | Steps | Expected result | Actual result | Status | Date |
|---|---|---|---|---|---|---|---|---|
| TC-AUTH-19 | SEC-03 | Anyone | None | 4 failed sign-ins for one email from one IP | Still allowed | As expected | Pass | 2027-01-02 |
| TC-AUTH-20 | SEC-03 | Anyone | 4 failures | 5th failure | Email and IP pair locked up to 1 minute; email case ignored; other IPs and emails not locked | As expected | Pass | 2027-01-02 |
| TC-AUTH-21 | SEC-03 | Anyone | Locked | More failures | Lock grows 1, 2, 4 … up to 60 minutes; failures older than 24 h ignored | As expected | Pass | 2027-01-02 |
| TC-AUTH-22 | SEC-03 | Anyone | None | 12 simultaneous wrong sign-ins | Only 5 reach Supabase Auth | 5 reached | Pass | 2027-01-02 |
| TC-AUTH-23 | SEC-03 | Anyone | Locked pair | Successful sign-in | Pair cleared | As expected | Pass | 2027-01-02 |
| TC-AUTH-24 | SEC-04 | Anyone | None | 11 AI requests in a minute from one IP | 11th gets 429; another IP is not limited | As expected | Pass | 2027-01-02 |

## Secrets and sessions (SEC-01, SEC-06)
| TC ID | Requirement | Role | Preconditions | Steps | Expected result | Actual result | Status | Date |
|---|---|---|---|---|---|---|---|---|
| TC-AUTH-25 | SEC-06 | None | `.env.local` set | Check environment variables | The secret key is not in any `NEXT_PUBLIC_` variable | As expected | Pass | 2027-01-02 |
| TC-AUTH-26 | SEC-01 | None | Vercel deployment | Open https://wb-findfix.vercel.app/login and the http:// address | Served over HTTPS (Vercel) | HTTPS 200 with a valid certificate; http:// answers 308 to https://; HSTS header set | Pass | 2027-01-02 |

## Browser checks (FF-11 screens)
Run on January 2, 2027 in headless Chrome (Playwright) against a production build of `dev`, at 375 px and 1280 px, with the FF-17 test accounts on the live Supabase project. Temporary users made for the lockout case were deleted afterwards.

| TC ID | Requirement | Role | Steps | Expected result | Actual result | Status | Date |
|---|---|---|---|---|---|---|---|
| TC-AUTH-UI-01 | REQ-AUTH-01 | New user | Register with name, email, password | Required fields checked; after submitting, "Check your email"; after confirming, sign-in lands on `/customer` | Form offers Customer and Technician; an empty submit flags all 6 required fields; buttons and text fields are 44 px or more at 375 px. A real sign-up was not submitted: email confirmation is on, so it must use a real inbox (TC-AUTH-01 covers account creation) | Partial | 2027-01-02 |
| TC-AUTH-UI-02 | REQ-AUTH-01 | Customer | Sign in with a wrong password | Friendly error; no detail about which field was wrong | "That email and password don't match"; stays on /login | Pass | 2027-01-02 |
| TC-AUTH-UI-03 | SEC-03 | Customer | 5 wrong passwords, then the right one | "Too many attempts" with the wait time | 6th try: "Try again in 1 minute"; the right password also waits while locked | Pass | 2027-01-02 |
| TC-AUTH-UI-04 | REQ-AUTH-02 | All 4 test accounts | Sign in with each | Each lands on its own dashboard | Customer, Technician, Coordinator, Admin each land on their own dashboard | Pass | 2027-01-02 |
| TC-AUTH-UI-05 | REQ-AUTH-03 | Customer | Edit profile at 375 px | Saved; form usable on a phone | Phone saved as +639171234567; no sideways scrolling at 375 px | Pass | 2027-01-02 |

## RLS checks
RLS for schema v1 is recorded in [rls-test-results.md](rls-test-results.md), sections 1 to 4 (`test-rls.mjs`: 78 passed, 0 failed on January 2, 2027). The profile and role cases above come from `test-auth-roles.mjs`.

| TC ID | Table | Role | Query | Expected | Status |
|---|---|---|---|---|---|
| TC-AUTH-RLS-01 | profiles | Customer | select another user's profile | 0 rows | Pass |
| TC-AUTH-RLS-02 | user_roles | Customer | select another user's role | 0 rows | Pass |
| TC-AUTH-RLS-03 | profiles | Admin | select all | all rows | Pass |
| TC-AUTH-RLS-04 | profiles | Anonymous | select | 0 rows | Pass |
| TC-AUTH-RLS-05 | login_attempts | Anonymous | select, insert, delete | all refused | Pass |

## Run log
| Date | Script | Result | Build |
|---|---|---|---|
| 2027-01-02 | smoke-test.mjs | 10 passed, 0 failed | live Supabase |
| 2027-01-02 | test-auth-roles.mjs | 18 passed, 0 failed | live Supabase |
| 2027-01-02 | test-route-guards.mjs | 39 passed, 0 failed | `next start` of `dev` 9b95c93 |
| 2027-01-02 | test-login-lockout.mjs | 18 passed, 0 failed | live Supabase |
| 2027-01-02 | test-rls.mjs | 78 passed, 0 failed | live Supabase |
| 2027-01-02 | Browser checks (headless Chrome) | 10 of 10 auth checks passed; TC-AUTH-UI-01 partial (no real sign-up) | `next start` of `dev` |

## Not covered yet
- Password reset by email (REQ-AUTH-04, Should) is planned for Sprint 7.
- One real registration with a real inbox, to finish TC-AUTH-UI-01 (email confirmation is on).
- Usability note (not an SRS rule): on /register the Customer and Technician choices are 40 px tall and the terms checkbox label 20 px; the 44 px rule in wireframes.md applies to action buttons, which pass.

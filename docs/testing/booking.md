# Test Cases: Catalog and Booking

**Related issues:** FF-19 (#19), FF-20 (#20), FF-21 (#21), FF-22 (#22), FF-23 (#23), FF-24 (#24), FF-25 (#25), FF-26 (#26), FF-27 (#27), FF-29 (#29) | **Requirements:** REQ-CUS-01, REQ-CUS-02, REQ-CUS-03, REQ-CUS-04, REQ-CUS-11, REQ-BKG-01, REQ-BKG-05, REQ-ADM-03, REQ-ADM-05, REQ-ADM-07, REQ-PAY-04, BR-01, BR-02, BR-03, BR-06, BR-09, ETH-02, SEC-02, SEC-05 | **Tested on:** live Supabase project and a production build of `dev` (commit 9b95c93) | **Tester:** Accious22 (PM), using the automated scripts below | **Date:** January 2, 2027

Each script creates its own users and data and deletes them at the end. Audit records stay, because the audit log cannot be changed. `test-customer-live.mjs` with `APP_URL` also loads the customer pages over HTTP with a real signed-in session.

## How to run
```bash
node scripts/supabase/test-admin-catalog.mjs   # FF-22: Admin catalog and service areas
node scripts/supabase/test-booking.mjs         # FF-26: slots and create_booking
npm run build && npx next start -p 3000         # then, in another terminal:
APP_URL=http://localhost:3000 node scripts/supabase/test-customer-live.mjs   # FF-23: end to end
```
The table and RLS cases for jobs, tickets, and the audit log are in [rls-test-results.md](rls-test-results.md), section 5.

## Catalog (REQ-CUS-01, ETH-02)
| TC ID | Requirement | Role | Preconditions | Steps | Expected result | Actual result | Status | Date |
|---|---|---|---|---|---|---|---|---|
| TC-BKG-01 | REQ-CUS-01 | Customer | Active service with tiers | Open `/customer/services` | The service is listed under its category | As expected | Pass | 2027-01-02 |
| TC-BKG-02 | REQ-CUS-01 | Customer | Same | Open the service | Each tier shows price, included and not-included items, warranty | As expected | Pass | 2027-01-02 |
| TC-BKG-03 | REQ-CUS-01 | Customer | Inactive service | Open the catalog and the service's page | Not listed; the page says not found | As expected | Pass | 2027-01-02 |
| TC-BKG-04 | REQ-CUS-01 | Customer | Active service in an inactive category | Same | Not listed; not found | As expected | Pass | 2027-01-02 |
| TC-BKG-05 | ETH-02 | Customer | Signed in | Read the catalog and the job pages | No commission rate or technician id in the data sent | As expected | Pass | 2027-01-02 |

## Availability (REQ-BKG-01, REQ-BKG-05, BR-09)
| TC ID | Requirement | Role | Preconditions | Steps | Expected result | Actual result | Status | Date |
|---|---|---|---|---|---|---|---|---|
| TC-BKG-06 | REQ-BKG-01, BR-09 | Customer | Technician available 08:00-12:00 | Ask for slots in an active barangay | 08:00 and 10:00 offered; slot times only | As expected | Pass | 2027-01-02 |
| TC-BKG-07 | REQ-BKG-05 | Customer | Every technician busy or partly overlapping at 08:00 | Ask for slots | 08:00 not offered | As expected (strict case in the local test; see rls-test-results.md note 1) | Pass | 2027-01-02 |
| TC-BKG-08 | SEC-05 | Technician, Coordinator, Anonymous | Signed in or not | Ask for slots | No slots | As expected | Pass | 2027-01-02 |
| TC-BKG-09 | SEC-05 | Any signed-in user | None | Call the internal availability check | Refused | As expected | Pass | 2027-01-02 |

## Booking (REQ-CUS-02, REQ-CUS-03, REQ-CUS-04, REQ-CUS-11, REQ-PAY-04)
| TC ID | Requirement | Role | Preconditions | Steps | Expected result | Actual result | Status | Date |
|---|---|---|---|---|---|---|---|---|
| TC-BKG-10 | REQ-CUS-02, REQ-CUS-04 | Customer | Open slot | Book a tier, saved address, date, slot | Job Requested with a `FIX-YYYY-NNNNNN` ticket | FIX-2027-000011 and later | Pass | 2027-01-02 |
| TC-BKG-11 | REQ-CUS-03, REQ-PAY-04 | Customer | Same | Book, then try to change the job's price | The job stores the tier price from the database; the browser cannot set it, and the snapshot cannot be changed later | As expected (snapshot lock: TC-DB cases in rls-test-results.md) | Pass | 2027-01-02 |
| TC-BKG-12 | REQ-CUS-11 | Customer | None | Book with a new address | Address saved to the customer's properties | As expected | Pass | 2027-01-02 |
| TC-BKG-13 | BR-06 | Customer | Inactive barangay | Save a new address there | Refused | As expected | Pass | 2027-01-02 |
| TC-BKG-14 | REQ-CUS-02 | Customer | None | Book an off-grid time, today, or 15 days ahead | Refused | As expected (3 of 3) | Pass | 2027-01-02 |
| TC-BKG-15 | SEC-05 | Customer | Another customer's address | Book with it | Refused | As expected | Pass | 2027-01-02 |
| TC-BKG-16 | REQ-CUS-01 | Customer | Tier of an inactive service | Book it | Refused | As expected | Pass | 2027-01-02 |
| TC-BKG-17 | REQ-ADM-02 | Technician, Coordinator | Signed in | Book | Refused | As expected | Pass | 2027-01-02 |
| TC-BKG-18 | REQ-CUS-02 | Customer | New address, booking refused | Book outside the 14-day window | Booking refused; the new address is removed again | As expected | Pass | 2027-01-02 |

## My jobs (REQ-CUS-04, SEC-02)
| TC ID | Requirement | Role | Preconditions | Steps | Expected result | Actual result | Status | Date |
|---|---|---|---|---|---|---|---|---|
| TC-BKG-19 | REQ-CUS-04 | Customer | One booking | Open `/customer/jobs` and `/customer` | The booking is listed with its ticket and price; no "Sample data" label | As expected | Pass | 2027-01-02 |
| TC-BKG-20 | REQ-CUS-04 | Customer | Same | Open the booking | Address, barangay, and status history shown | As expected | Pass | 2027-01-02 |
| TC-BKG-21 | SEC-02 | Another customer | Signed in | Open the first customer's booking and address | Not found; nothing shown | As expected | Pass | 2027-01-02 |

## Admin catalog and service areas (REQ-ADM-03, REQ-ADM-05, REQ-ADM-07, BR-01 to 03)
| TC ID | Requirement | Role | Preconditions | Steps | Expected result | Actual result | Status | Date |
|---|---|---|---|---|---|---|---|---|
| TC-BKG-22 | REQ-ADM-03, BR-02 | Admin | None | Add a category with its own commission; add a duplicate name | Added; duplicate refused | As expected | Pass | 2027-01-02 |
| TC-BKG-23 | REQ-ADM-03, BR-03 | Admin | A service | Add a Complex tier without warranty days | Warranty set to 30 days | As expected | Pass | 2027-01-02 |
| TC-BKG-24 | REQ-ADM-05 | Admin | A tier | Change its price | Saved and written to the audit log with the Admin | As expected | Pass | 2027-01-02 |
| TC-BKG-25 | BR-01 | Admin | A tier | Set the price to 0 | Refused | As expected | Pass | 2027-01-02 |
| TC-BKG-26 | REQ-ADM-03 | Coordinator, Customer | Signed in | Change a price; add a category | Refused | As expected | Pass | 2027-01-02 |
| TC-BKG-27 | REQ-ADM-03 | Admin | A service | Deactivate it | Customers stop seeing it | As expected | Pass | 2027-01-02 |
| TC-BKG-28 | REQ-ADM-03 | Admin | An unbooked tier; a booked tier | Remove each | Unbooked removed; booked kept, with a message to deactivate | As expected (booked case in the local test) | Pass | 2027-01-02 |
| TC-BKG-29 | REQ-ADM-07, BR-06 | Admin | Two barangays | Add as neighbors, then remove | Stored both ways; removed both ways | As expected | Pass | 2027-01-02 |
| TC-BKG-30 | REQ-ADM-07 | Admin, Coordinator | A barangay | Admin deactivates it; Coordinator tries to change it | Admin succeeds; Coordinator refused | As expected | Pass | 2027-01-02 |

## Browser checks
Run on January 2, 2027 in headless Chrome (Playwright) against a production build of `dev`, at 375 px and 1280 px, on the live project. `seed-test-accounts.mjs` now gives the test technician weekly availability (Monday to Saturday, 08:00-17:00), so slots open. The booking, temporary barangay, and accounts made by the checks were deleted afterwards.

| TC ID | Requirement | Role | Steps | Expected result | Actual result | Status | Date |
|---|---|---|---|---|---|---|---|
| TC-BKG-UI-01 | REQ-CUS-02 | Customer | Go through the wizard with a new address | Each step validates; the summary shows the fixed price | Address step asks for a street address; date and time buttons 44 px or more; the review shows the fixed price and the Pulo address | Pass | 2027-01-02 |
| TC-BKG-UI-02 | REQ-CUS-04 | Customer | Confirm the booking | Ticket shown; "View booking" opens it | Ticket FIX-2027-000026 shown; View booking opens it with the address; no sideways scrolling | Pass | 2027-01-02 |
| TC-BKG-UI-03 | REQ-BKG-01 | Customer | Barangay with no free technician | "No technician is free" message | Days with no free technician (Sundays) cannot be picked. A whole barangay without a technician can't happen yet: until FF-36 any active technician serves every barangay | Partial | 2027-01-02 |
| TC-BKG-UI-04 | REQ-ADM-03 | Admin | Edit a tier at 375 px; enter a bad price | Error shown; typed value kept | "Enter a price above 0, like 650 or 650.50." shown; 12.345 kept in the field; no sideways scrolling | Pass | 2027-01-02 |
| TC-BKG-UI-05 | REQ-ADM-07 | Admin | Deactivate a barangay | Asks first; the barangay is gone from the wizard | Confirmation asked; the barangay is gone from the wizard's list | Pass | 2027-01-02 |

## Run log
| Date | Script | Result | Build |
|---|---|---|---|
| 2027-01-02 | test-admin-catalog.mjs | 18 passed, 0 failed | live Supabase |
| 2027-01-02 | test-booking.mjs | 18 passed, 0 failed | live Supabase |
| 2027-01-02 | test-customer-live.mjs (with pages) | 30 passed, 0 failed | `next start` of `dev` 9b95c93 |
| 2027-01-02 | test-rls-bookings.mjs | 77 passed, 0 failed | live Supabase |
| 2027-01-02 | test-audit-log.mjs | 20 passed, 0 failed | live Supabase |
| 2027-01-02 | Local PGlite, all migrations 0001-0008 | 184 passed, 0 failed | local |
| 2027-01-02 | Browser checks (headless Chrome) | 11 of 11 booking checks passed; TC-BKG-UI-03 partial | `next start` of `dev` |

## Not covered yet
- Matching by skill and barangay (BR-06 full rule) waits for technician skills and areas in FF-35 and FF-36 (Sprint 3). Until then any active, free technician counts.
- The technician's name and photo on the booking (REQ-CUS-05) come with the Sprint 4 job tracker.
- TC-BKG-UI-03 in full (a barangay no technician serves) after FF-36.

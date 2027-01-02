# Sprint 2 Report (Weeks 5-6)

**Period:** Prelim | **Dates:** 2027-01-04 to 2027-01-17 (work closed early, on 2027-01-02) | **Prepared by:** Project Manager (Accious22)

## Sprint goal
A customer can browse priced services and place a booking. Met: **Yes, on the live database.** The test technician now has weekly availability, and a full booking through the browser passed on January 2, 2027 (TC-BKG-UI-01, 02).

Deliverable (Project Plan, Sprint 2): a customer books a service, the ticket is stored, the Admin manages the catalog, and changes are audit-logged. All four work in `dev` and are covered by the tests in [booking.md](../testing/booking.md) and [rls-test-results.md](../testing/rls-test-results.md).

## Summary
| Metric | Value |
|---|---|
| Issues planned | 12 |
| Issues Done | 12 (FF-29 closes with this report) |
| Story points planned / done (velocity) | 57 / 57 |
| Carried over to next sprint | 0 issues; browser checks and the demo (below) |
| Bugs opened / closed | 0 / 0 (no issues labeled `bug`) |

## Completed
| Issue | Title | Owner | Points | Pull request |
|---|---|---|---|---|
| #19 FF-19 | Service catalog and detail pages | vien-hub | 5 | #105 (approved by brtbrt123) |
| #20 FF-20 | Booking wizard | vien-hub | 8 | #106 |
| #21 FF-21 | Customer booking list and detail | vien-hub | 3 | #108 |
| #22 FF-22 | Admin catalog and service area screens | brtbrt123 | 5 | #132 (written by the PM) |
| #23 FF-23 | Connect catalog and booking UI to live data | brtbrt123 | 5 | #133 (written by the PM) |
| #24 FF-24 | Tables for properties, jobs, slots, and history | vhsronn | 5 | #125 (written by the PM) |
| #25 FF-25 | Ticket generation and price snapshot | vhsronn | 3 | #126 (written by the PM) |
| #26 FF-26 | Booking logic and slot availability | vhsronn | 5 | #128 (written by the PM) |
| #27 FF-27 | Audit log table and triggers | vhsronn | 5 | #127 (written by the PM) |
| #28 FF-28 | Login lockout and rate limiting | brtbrt123 | 5 | #129 (written by the PM) |
| #90 FF-85 | Admin user management | brtbrt123 | 3 | #130 (written by the PM) |
| #29 FF-29 | Remaining wireframes, booking tests, and Prelim report | Accious22 | 5 | this pull request |

Also merged: #131 (Sprint 2 backend test results), #134 (FF-18, Sprint 1 report), and the close-out fix that seeds the test accounts with the technician's weekly availability.

## Review bypass record
On January 2, 2027 the PM turned off "enforce for administrators" on `dev` to close Sprints 1 and 2, and merged these pull requests **without a teammate's approval** (squash merge, CI green on each):

#125, #126, #127, #128, #129, #130, #131, #106, #108, #132, #133, #134, #135 (this report), #136 (close-out fix: technician availability and browser results), and #137 (this record).

Instead of a teammate review, each of them had:
- a review against the SRS by a separate code-review agent, with every blocker and should-fix item fixed before merging;
- lint, typecheck, and build;
- the live test scripts.

`main` kept its protection, and the release to `main` still needs a pull request. Enforcement on `dev` was turned back on on January 2, 2027, right after #137, so Sprint 3 pull requests need a teammate's approval again.

## Test results (January 2, 2027)
| Script | Result |
|---|---|
| test-rls-bookings.mjs | 77 passed, 0 failed |
| test-audit-log.mjs | 20 passed, 0 failed |
| test-booking.mjs | 18 passed, 0 failed |
| test-login-lockout.mjs | 18 passed, 0 failed |
| test-admin-users.mjs | 13 passed, 0 failed |
| test-admin-catalog.mjs | 18 passed, 0 failed |
| test-customer-live.mjs, with the pages | 30 passed, 0 failed |
| Local PGlite, migrations 0001 to 0008 | 184 passed, 0 failed |

## Not completed / carried over
| Item | Reason | New sprint |
|---|---|---|
| TC-AUTH-UI-01 (real registration) and TC-BKG-UI-03 (barangay without a technician) | Need a real inbox; need FF-36 | Before the demo (PM); Sprint 3 |
| `rls-enabled.sql` result in rls-test-results.md | Run in the Supabase SQL Editor | Before the Prelim demo (PM) |
| Figma frames for wireframes 14 to 29 | Text wireframes are done; frames are drawn by the FE Lead | Each in the sprint before its screen |
| Technician name on bookings (REQ-CUS-05) | Planned with the job tracker | Sprint 4 |

## Sprint review (demo)
- Demonstrated to: _(PM to fill in after the Prelim demo)_
- Feedback received: _(PM to fill in)_

## Retrospective
_(PM to fill in with the team.)_

| Went well | To improve | Action item (owner) |
|---|---|---|
| | | |

## Risks and blockers
| Risk | Impact | Mitigation | Owner |
|---|---|---|---|
| Only the test technician offers slots (Monday to Saturday) | A Sunday or a fully booked week shows no times | Real technicians join in Sprint 3 (FF-30 to FF-32) | vhsronn |
| Most Sprint 2 code was written by the PM instead of the assignees | The Team Monitoring Sheet could misstate who did what | The Completed table names the author of each pull request | PM |
| 13 UI pull requests for later sprints are open on mock data | They may not match the live tables | Review each in the sprint of its backend issue | PM, vien-hub |
| The shared app shell reads the URL outside Suspense | Two pages use `instant = false` | Move the nav highlight into Suspense (FF-10 follow-up) | vien-hub |

## Team contribution (for the Team Monitoring Sheet)
| Member | Role | Issues done (assigned) | Points | Pull requests written | Notes |
|---|---|---|---|---|---|
| Accious22 | PM | FF-29 | 5 | #125 to #134 | Wrote the backend and the live-data work, reviewed with the code-review agent |
| vien-hub | FE Lead | FF-19, FF-20, FF-21 | 16 | #105, #106, #108 | Fixed all review items on #106 and #108 |
| vhsronn | BE Lead | FF-24, FF-25, FF-26, FF-27 | 18 | none | |
| brtbrt123 | Support Dev | FF-22, FF-23, FF-28, FF-85 | 18 | none | |

# Prelim Progress Report (Weeks 1-6)

**Sprints:** S0, S1, S2 | **Prepared by:** Project Manager (Accious22) | **Date:** January 2, 2027

## Status
The Prelim deliverables in the [Project Plan](../project-plan.md) (Section 5, Prelim row) are complete in the repository and the deployed prototype, with two exceptions that need the PM in person: the live demo and the browser checks. The sprints finished ahead of the calendar: 30 issues done (Sprint 0: 7 issues; Sprint 1: 11 issues, 43 points; Sprint 2: 12 issues, 57 points).

## Deliverables
| Prelim deliverable (Project Plan) | Status | Where |
|---|---|---|
| Approved concept and scope | Done | [project-charter.md](../project-charter.md), [product-backlog.md](../product-backlog.md) |
| SRS | Done (v1.1) | [srs.md](../srs.md) |
| Project plan | Done | [project-plan.md](../project-plan.md) |
| Use case diagram, DFD, ERD | Done | [diagrams/](../diagrams/) |
| Wireframes | Core screens in Figma; remaining screens as text wireframes | [wireframes.md](../wireframes.md) |
| GitHub Project | Done | Repository board, milestones Sprint 0 to 8 |
| Deployed prototype: login | Done | Vercel; [auth.md](../testing/auth.md) |
| Deployed prototype: role dashboards | Done | `/customer`, `/technician`, `/coordinator`, `/admin` |
| Deployed prototype: service catalog | Done, live data | `/customer/services`; [booking.md](../testing/booking.md) |
| Deployed prototype: booking that creates a ticket in the database | Done, live data | `/customer/book`; tickets `FIX-YYYY-NNNNNN` |
| Sprint 2 extra: Admin catalog with audit log | Done | `/admin/catalog`, `/admin/areas`, `audit_log` |
| Prototype demonstrated | **Pending** | Ready: test accounts and technician availability are on the live project |

## What the prototype does (dev branch, January 2, 2027)
- **Accounts:** register and log in (REQ-AUTH-01). Each role goes to its own dashboard (REQ-AUTH-02). Profile editing (REQ-AUTH-03). Lockout after repeated failed sign-ins (SEC-03). The Admin creates and deactivates accounts (REQ-ADM-01).
- **Catalog:** categories, services, and three fixed-price tiers with included items, exclusions, and warranty (REQ-CUS-01), managed by the Admin, with every price and commission change audit-logged (REQ-ADM-03, REQ-ADM-05).
- **Booking:** choose a service and tier, a saved or new address, and a date and two-hour slot in which a technician is free (REQ-CUS-02, REQ-BKG-01). The price is locked and a ticket created in the database (REQ-CUS-03, REQ-CUS-04). The customer sees the booking and its status history (REQ-CUS-04).
- **Security:** row-level security on every table (SEC-02), roles checked on the server (SEC-05), and rate limits on the API (SEC-04).

## Testing
Every automated suite passed on January 2, 2027 against the live Supabase project: 339 live checks across 11 scripts and 184 local database checks. Details are in [auth.md](../testing/auth.md), [booking.md](../testing/booking.md), and [rls-test-results.md](../testing/rls-test-results.md). No bugs are open.

## Before the Prelim demo (PM)
1. Done (January 2, 2027): the four test accounts exist on the live project, and the test technician has weekly availability, so slots open Monday to Saturday.
2. Done (January 2, 2027): browser checks passed, 29 of 29 (auth, booking, and Admin users), with two partial cases noted in the test files.
3. Run `supabase/checks/rls-enabled.sql` in the Supabase SQL Editor and record the result.
4. Register once with a real email address (TC-AUTH-UI-01).
5. Demonstrate: register, see the catalog, book, see the ticket in My jobs; as Admin, change a price and show the audit entry.
6. Fill in the sprint review and retrospective sections of the [Sprint 1](sprint-1-report.md) and [Sprint 2](sprint-2-report.md) reports.

## Risks for the Midterm period
| Risk | Mitigation |
|---|---|
| The assignees wrote little of the Sprint 2 code | Sprint 3 work goes back to the assignees; the PM reviews |
| 13 UI pull requests for later sprints wait on their backend | Review each in its own sprint against the live tables |
| Matching uses every active, free technician until skills and areas exist | FF-35 and FF-36 in Sprint 3 add skill and barangay matching (BR-06) |
| Teammate review was bypassed for the close-out | Recorded in the Sprint 2 report; enforcement back on for Sprint 3 |

## Next: Sprint 3 (Weeks 7-8)
Technician onboarding and dispatch: technician application and approval, availability, skill and barangay matching, and offers with a countdown (REQ-TEC-01 to 03, REQ-COR-01, REQ-BKG-02 to 04).

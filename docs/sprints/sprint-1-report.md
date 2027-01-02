# Sprint 1 Report (Weeks 3-4)

**Period:** Prelim | **Dates:** 2026-12-21 to 2027-01-03 | **Prepared by:** Project Manager (Accious22)

## Sprint goal
A deployed app where users can log in and see their role dashboard. Met: **Yes**

Deliverable (Project Plan, Sprint 1): live login with role-based routing, dashboard shells, database v1 with RLS and seed data. All four parts are in `dev` and deployed on Vercel. The tests are in [auth.md](../testing/auth.md) and [rls-test-results.md](../testing/rls-test-results.md).

## Summary
| Metric | Value |
|---|---|
| Issues planned | 11 |
| Issues Done | 11 (FF-18 closes with this report) |
| Story points planned / done (velocity) | 43 / 43 |
| Carried over to next sprint | 0 issues; one real registration with a real inbox (see below) |
| Bugs opened / closed | 0 / 0 (no issues labeled `bug`) |

All Sprint 1 pull requests were merged between December 10 and December 15, 2026, before the sprint's planned start. The team worked ahead of the calendar.

## Completed
| Issue | Title | Owner | Points | Pull request (author → approved by) |
|---|---|---|---|---|
| #8 FF-08 | Project setup, folders, and Tailwind | vien-hub | 3 | #100 (vien-hub → Accious22) |
| #9 FF-09 | Shared UI components | vien-hub | 5 | #101 (vien-hub → Accious22) |
| #10 FF-10 | Layout, navigation, and role dashboard shells | vien-hub | 5 | #104 (vien-hub → brtbrt123) |
| #11 FF-11 | Login and register screens | vien-hub | 3 | #102 (vien-hub → Accious22) |
| #12 FF-12 | TypeScript types and shared mock data | brtbrt123 | 3 | #97 (brtbrt123 → Accious22) |
| #13 FF-13 | Role-based route guards and profile page | brtbrt123 | 3 | #107 (brtbrt123 → Accious22) |
| #14 FF-14 | Database schema v1 | vhsronn | 5 | #110 (vhsronn → Accious22) |
| #15 FF-15 | Supabase Auth and role-based access | vhsronn | 5 | #98 (brtbrt123 → Accious22) |
| #16 FF-16 | RLS policies and tests for schema v1 | vhsronn | 5 | #111 (Accious22 → brtbrt123, vhsronn) |
| #17 FF-17 | Seed data and test accounts | vhsronn | 3 | #112 (vhsronn → Accious22) |
| #18 FF-18 | Authentication test cases and Sprint 1 report | Accious22 | 3 | this pull request |

**Note on ownership:** FF-15 and FF-16 were assigned to vhsronn, but their pull requests were written by brtbrt123 (#98) and the PM (#111). The Team Contribution table below counts the assignee, as the issues record it. The authors are shown here for the Team Monitoring Sheet.

## Test results (January 2, 2027)
These ran on the live Supabase project, with a production build of `dev` at commit 9b95c93 where a page was needed.

| Script | Covers | Result |
|---|---|---|
| smoke-test.mjs | Auth sign-in, private Storage, secret key not public | 10 passed, 0 failed |
| test-auth-roles.mjs | Registration, roles, profile RLS (REQ-AUTH-01, REQ-ADM-02) | 18 passed, 0 failed |
| test-route-guards.mjs | Role routing, redirects, profile edits (REQ-AUTH-02, REQ-AUTH-03) | 39 passed, 0 failed |
| test-rls.mjs | RLS on schema v1 for every role (SEC-02) | 78 passed, 0 failed |

## Not completed / carried over
| Item | Reason | New sprint |
|---|---|---|
| TC-AUTH-UI-01: one real registration | Email confirmation is on, so it needs a real inbox. The other browser checks and TC-AUTH-26 passed on January 2, 2027 | Before the Prelim demo (PM) |

## Sprint review (demo)
- Demonstrated to: _(PM to fill in after the sprint review)_
- Feedback received: _(PM to fill in)_

## Retrospective
_(PM to fill in with the team.)_

| Went well | To improve | Action item (owner) |
|---|---|---|
| | | |

## Risks and blockers
| Risk | Impact | Mitigation | Owner |
|---|---|---|---|
| UI pull requests for later sprints (#109, #113 to #124) were opened on mock data before their backend exists | Reviews pile up; the screens may not match the final tables | Review each one in the sprint of its backend issue, against the live tables | PM, vien-hub |
| Admin enforcement on `dev` is off for the Sprint 1 and 2 close-out (PM decision, January 2, 2027) | Merges can skip teammate review | Each bypassed merge is listed in the Sprint 2 report; turn enforcement back on after the close-out | PM |
| The shared app shell (FF-10) reads the URL outside a Suspense boundary | Per-request dynamic pages need `instant = false` to build | Move the nav highlight into Suspense | vien-hub |

## Team contribution (for the Team Monitoring Sheet)
| Member | Role | Issues done | Points | Reviews given | Notes |
|---|---|---|---|---|---|
| Accious22 | PM | FF-18 | 3 | 8 (#97, #98, #100, #101, #102, #107, #110, #112) | Also wrote the FF-16 pull request (#111) |
| vien-hub | FE Lead | FF-08, FF-09, FF-10, FF-11 | 16 | 0 | |
| vhsronn | BE Lead | FF-14, FF-15, FF-16, FF-17 | 18 | 1 (#111) | |
| brtbrt123 | Support Dev | FF-12, FF-13 | 6 | 2 (#104, #111) | Also wrote the FF-15 pull request (#98) |

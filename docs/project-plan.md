# Project Plan

Project: FindFIX: Verified On-Demand Home and Tech Repair Concierge

Institution: Pamantasan ng Cabuyao (PnC) - BS Computer Science

Version: 1.1 (December 5, 2026: added 3.3 Definition of Ready) | Companion document: FindFIX SRS v1.1

## 1. Project Overview

FindFIX will be built in nine two-week sprints across an 18-week semester, starting with the UI and the database foundation and adding features progressively until the system is complete.

### 1.1 Objectives

- Build a working, deployed booking marketplace with upfront fixed-rate pricing, technician scheduling, and digital service tracking.
- Provide accountability through proof photos, ratings, a service warranty, and an audit log.
- Demonstrate the revenue model: per-job commission and recurring maintenance subscriptions.
- Demonstrate AI-assisted pre-assessment and rule-based technician dispatch.

### 1.2 Key Decisions (approved)

| Decision | Detail |
|---|---|
| Stack | Next.js (TypeScript), Tailwind CSS, Supabase (PostgreSQL, Auth, Storage, Realtime), Vercel, GitHub |
| Roles | Customer, Technician, Coordinator, Admin |
| Payments | Manual verification (Cash, GCash, Bank Transfer) with an automatic commission ledger; no payment gateway |
| Dispatch | Rule-based matching by skill, barangay, availability, rating, and workload; no maps or live GPS |
| AI | Photo pre-assessment through one server-side route; advisory only, with fallback and kill switch |
| Subscriptions | Plans, auto-created scheduled visits, and manually tagged invoices |
| Pilot | One city, at least 5 technicians recruited by Week 8 (target 8 to 10) |
| Priorities | MoSCoW; Should and Could items are cut first if the schedule slips |

Out of scope this semester: payment gateway, native mobile app, in-app chat, SMS, live GPS, machine-learning matching, parts e-commerce, and insurance claims.

### 1.3 Success Criteria

| Measure | Target |
|---|---|
| Must requirements implemented | 100 percent |
| Should requirements implemented | At least 80 percent |
| Full job cycle (book, assign, complete, pay, close) working on the live site | Yes |
| RLS enabled on every table with tests per role | 100 percent of tables |
| UAT with real users | At least 5 customers and 3 technicians |
| AI suggested tier matches the expert tier on the sample evaluation set | 70 percent or higher, reported honestly |
| Page load and query performance | Within SRS PER-01 and PER-02 |

## 2. Project Team and Roles

The team has four members. Names are to be filled in.

| Role | Member | Responsibilities |
|---|---|---|
| Project Manager / Systems Analyst / Scrum Master | [Name] | Product backlog and GitHub Project board, sprint planning and reviews, SRS and documentation, test cases and UAT coordination, merges from dev to main, progress reports |
| Frontend Lead (UI/UX) | [Name] | Wireframes and design system, shared components, customer portal, booking flow, job tracker |
| Backend Lead (Database) | [Name] | Database schema, RLS policies, authentication, dispatch logic, payments and commission, scheduled jobs |
| Support Developer (Full-Stack) | [Name] | Technician, Coordinator, and Admin screens, connecting UI to the backend, AI route, notifications; supports both leads |

Module ownership:

| Area | Primary | Support |
|---|---|---|
| Customer portal and booking | Frontend Lead | Support Developer |
| Technician module | Support Developer | Frontend Lead |
| Coordinator and Admin modules | Support Developer | Frontend Lead, Project Manager (testing) |
| Database, RLS, dispatch, payments | Backend Lead | Support Developer |
| AI assist and notifications | Support Developer | Backend Lead |
| Documentation, testing, UAT | Project Manager | All members |

## 3. Methodology: Agile (Scrum)

Requirements such as pricing tiers, matching rules, and AI behavior will be refined after seeing real users. Short sprints produce a working increment that is demonstrated every two weeks, so feedback is applied early without a large rewrite.

### 3.1 Scrum Framework

| Element | How It Is Applied |
|---|---|
| Sprint length | 2 weeks (Sprint 0 is planning and design) |
| Sprint Planning | First day of each sprint: choose backlog items, set the sprint goal, assign owners |
| Daily Stand-up | 10 minutes or an async post: yesterday, today, blockers |
| Sprint Review | Last day: live demo of the increment to the instructor or stakeholder |
| Sprint Retrospective | After the review: what went well, what to change |
| Backlog Refinement | Mid-sprint: estimate and clarify the next sprint's items |
| Estimation | Story points (1, 2, 3, 5, 8); target velocity set after Sprint 1 |

### 3.2 Definition of Done

- Code is written on a feature branch and reviewed through a pull request by a teammate.
- The item meets its acceptance criteria and does not break earlier features.
- RLS is enabled and tested for any new table.
- No secrets are in code; the service_role key and the AI key are never in frontend code.
- The item is merged to dev, works on the shared environment, and was checked on a mobile layout.

### 3.3 Definition of Ready

An issue moves from Backlog to Ready only when:

1. Every SRS requirement it cites is unambiguous: numbers, units, timezone, and defaults are stated.
2. Every business rule it implements that calculates a value (a score, fee, commission, or deadline) has at least two worked examples with expected results. The examples are added to the SRS before the issue's sprint starts.
3. Every table it touches is in the ERD.
4. The owner has read it and has no open questions.

The team checks this at Sprint Planning (about 10 minutes per issue), starting with Sprint 1. An issue that fails a check stays in Backlog, and the gap is raised as an SRS change.

### 3.4 Git and Release Workflow

- No code is written directly on main or dev. Each task uses a branch such as feature/booking-wizard, created from the latest dev.
- Changes are pushed and merged into dev through a reviewed pull request.
- Only the Project Manager merges dev into main after the team confirms dev is tested. Vercel deploys main automatically.
- After the Week 16 feature freeze, only bug fixes and documentation changes are accepted.

## 4. GitHub Project (Kanban) Setup

Each task in Section 6 becomes one or more issues assigned to its sprint iteration. The full list of 84 issues (FF-01 to FF-84) is in the FindFIX Sprint Backlog, and the board setup steps are in the FindFIX Kanban Setup.

## 5. Project Timeline

The semester is 18 weeks. Each grading period ends with a demonstrable deliverable.

| Period | Weeks | Sprints | Deliverables at the End of the Period |
|---|---|---|---|
| Prelim (current) | 1-6 | S0, S1, S2 | Approved concept and scope; SRS; project plan; use case diagram, DFD, ERD, and wireframes; GitHub Project; deployed prototype with login, role dashboards, service catalog, and booking that creates a ticket in the database |
| Midterm | 7-10 | S3, S4 | Technician onboarding and vetting; rule-based dispatch; job lifecycle with proof photos and real-time tracking; test cases and test report. Release R1: book, match, accept, perform, and complete a job |
| Pre-Final | 11-14 | S5, S6 | Change orders, payments, commission ledger, settlement; ratings and warranty; AI photo pre-assessment; AI evaluation note. Release R2: full job cycle on the live site |
| Final | 15-18 | S7, S8 | Subscriptions, admin reports, audit log viewer, and hardening (feature freeze in Week 16, Release R3); UAT; final deployment; user manuals; final report; demo video; defense |

## 6. Sprint Plan

Each sprint builds on the previous one: UI and database foundation first, then booking, dispatch, job tracking, payments, quality and AI, and finally subscriptions and hardening. UI and backend tasks run in parallel within each sprint, with the UI using mock data until the backend is ready.

### Sprint 0 (Weeks 1-2): Planning and Design

Goal: Agree on scope and produce the artifacts needed to start building.

| Track | Owner | Tasks |
|---|---|---|
| Documentation | PM | Product backlog with MoSCoW priorities; GitHub repository and Project board; SRS v1.0; use case diagram and DFD |
| UI | FE Lead | Wireframes (Figma) for login, catalog, booking, technician, coordinator, and admin core screens; color and typography choices |
| Database | BE Lead | ERD v1 in 3NF; Supabase project; Auth and Storage test |
| Backend | Support Dev | AI API test call; Vercel project connected to GitHub |

Deliverable: SRS, project plan, ERD v1, core wireframes, configured repository and board.

### Sprint 1 (Weeks 3-4): UI and Database Foundation

Goal: A deployed app where users can log in and see their role dashboard.

| Track | Owner | Tasks |
|---|---|---|
| UI | FE Lead | Next.js and Tailwind setup; folder structure; layout and navigation; reusable components (button, form, table, status badge, modal); login and register screens; role dashboard shells with mock data |
| UI | Support Dev | TypeScript types and shared mock data; role-based route guards; profile page |
| Database | BE Lead | Schema v1: profiles, user_roles, service_areas, service_categories, services, service_tiers; seed catalog data |
| Backend | BE Lead | Supabase Auth; role-based access control; RLS policies and tests; test accounts for all four roles |
| Documentation | PM | Test cases for authentication; sprint review and report |

Deliverable: Live login with role-based routing, dashboard shells, database v1 with RLS and seed data.

### Sprint 2 (Weeks 5-6): Catalog and Booking

Goal: A customer can browse priced services and place a booking.

| Track | Owner | Tasks |
|---|---|---|
| UI | FE Lead | Service catalog and detail pages with tiers and prices; booking wizard (service, tier, address, date and slot, summary); customer booking list |
| UI | Support Dev | Admin screens for catalog and service areas; replace mock data with live data |
| Database | BE Lead | Tables: properties, jobs, availability_slots, job_status_history, audit_log; price snapshot on jobs |
| Backend | BE Lead | Ticket generation (FIX-YYYY-NNNNNN); booking logic; audit log triggers; login lockout and rate limiting |
| Documentation | PM | Remaining wireframes; booking test cases; Prelim progress report |

Deliverable (Prelim): Working prototype: customer books a service, the ticket is stored, the admin manages the catalog, and changes are audit-logged.

### Sprint 3 (Weeks 7-8): Technician Onboarding and Dispatch

Goal: A booking is matched to a vetted technician who accepts or declines it.

| Track | Owner | Tasks |
|---|---|---|
| UI | Support Dev | Technician application with document upload; availability calendar; offer inbox with countdown; accept and decline; Coordinator vetting queue |
| UI | FE Lead | Coordinator dispatch board (unassigned and escalated jobs) and manual assignment |
| Database | BE Lead | Tables: technicians, technician_skills, technician_service_areas, technician_documents, dispatch_offers; private storage buckets |
| Backend | BE Lead | Matching function (hard filters and ranking score); offer timeout and escalation; double-booking prevention |
| Documentation | PM | Recruit at least 5 technicians; dispatch test cases; backlog refinement |

Deliverable: Vetted technicians receive and answer offers; unassigned jobs escalate to the Coordinator.

### Sprint 4 (Weeks 9-10): Job Lifecycle and Tracking

Goal: A job can be performed, tracked, and cancelled under clear rules.

| Track | Owner | Tasks |
|---|---|---|
| UI | FE Lead | Customer job tracker with status timeline; cancel and reschedule screens; notification bell |
| UI | Support Dev | Technician job workflow (En Route to Completed); before and after photo upload |
| Database | BE Lead | Tables: job_photos, notifications, strikes; status transition rules |
| Backend | BE Lead | Status history; Supabase Realtime; cancellation fees; no-show re-dispatch; strike handling |
| Documentation | PM | Integration testing; midterm demo script; test report |

Deliverable (Midterm, Release R1): Book, match, accept, perform, and complete a job with proof photos, tracked in real time.

### Sprint 5 (Weeks 11-12): Change Orders, Payments, and Commission

Goal: A completed job is paid, verified, commissioned, and settled.

| Track | Owner | Tasks |
|---|---|---|
| UI | FE Lead | Customer payment submission; change-order approval screen; receipt page |
| UI | Support Dev | Technician change-order form and earnings dashboard; Coordinator payment verification and settlement screens |
| Database | BE Lead | Tables: change_orders, payments, commission_ledger, settlements; RLS for money tables |
| Backend | BE Lead | Commission calculation with price snapshot; job-closing rules; weekly settlement logic |
| Documentation | PM | Unit tests for commission and fees; payment test cases |

Deliverable: End-to-end payment flow with automatic commission ledger.

### Sprint 6 (Weeks 13-14): Quality, Warranty, and AI Assist

Goal: Jobs are confirmed, rated, and covered by warranty; AI suggests a service tier.

| Track | Owner | Tasks |
|---|---|---|
| UI | FE Lead | Completion confirmation; ratings; warranty claim form; AI photo upload and suggestion with accept or override |
| UI | Support Dev | Coordinator claim and dispute screens; AI hint on the technician job view |
| Database | BE Lead | Tables: reviews, warranty_claims, ai_assessments, app_settings |
| Backend | Support Dev | Server-side AI route with validation, 20-second timeout, rate limit, logging, and kill switch |
| Backend | BE Lead | Warranty period logic; auto-confirm after 48 hours; claim linked to the original ticket |
| Documentation | PM | AI evaluation on about 30 sample cases; Pre-Final progress report |

Deliverable (Pre-Final, Release R2): Full job cycle with ratings, warranty, and AI on the live site; AI evaluation note.

### Sprint 7 (Weeks 15-16): Subscriptions, Reports, and Hardening

Goal: The system is feature-complete, secure, and stable.

| Track | Owner | Tasks |
|---|---|---|
| UI | FE Lead | Subscription plans, subscribe flow, and visits; landlord multi-property view; Admin dashboard |
| UI | Support Dev | Audit log viewer; Admin settings for commission and fees; email notifications |
| Database | BE Lead | Tables: subscription_plans, subscriptions, subscription_visits |
| Backend | BE Lead | Scheduled visit creation; invoice tagging and overdue pause; report queries; automatic suspension after strikes |
| Documentation | PM | Security checklist; regression test across all roles; feature freeze at the end of Week 16 |

Deliverable (Final, Release R3): Feature-complete system.

### Sprint 8 (Weeks 17-18): UAT and Final Delivery

Goal: The system is validated by real users and delivered.

| Track | Owner | Tasks |
|---|---|---|
| Testing | PM | UAT with at least 5 customers and 3 technicians; test report and bug log |
| UI and Backend | All developers | Bug fixes; performance tuning; final production deployment from main |
| Documentation | PM, All | User manuals for each role; technical documentation; final project report; demo video; defense presentation |

Deliverable: Final deployed system, documentation, and defense.

## 7. Documentation and Academic Deliverables

| Deliverable | Period / Week |
|---|---|
| Concept and scope, product backlog | Prelim, Week 1 |
| Software Requirements Specification | Prelim, Week 2 |
| Project plan and Agile methodology | Prelim, Week 2; updated each sprint |
| Use case diagram, DFD, ERD, wireframes | Prelim, Weeks 2 and 6 |
| Working prototype (login, catalog, booking) | Prelim, Week 6 |
| Test cases and test report; Release R1 demo | Midterm, Weeks 8 and 10 |
| Release R2; AI evaluation note | Pre-Final, Week 14 |
| Release R3 (feature-complete) | Final, Week 16 |
| UAT report and bug log | Final, Week 17 |
| User manuals, technical documentation, final report | Final, Week 18 |
| Source code in GitHub and deployed site on Vercel | Final, Week 18 |
| Demo video and defense presentation | Final, Week 18 |
| Sprint progress report | End of every sprint |

## 8. Testing and Quality Plan

- Logic tests: matching function, commission calculation, cancellation fees, and status transitions.
- RLS tests: for each role, allowed queries succeed and forbidden queries return nothing. Run before each release.
- Functional tests: a test case sheet per module linked to requirement IDs.
- Security checks: no secrets in the repository, no service_role key in the frontend, upload type and size limits, rate limiting on the AI route.
- Device checks: one Android phone, one iPhone or simulator, and one desktop browser.
- AI evaluation: about 30 labeled sample cases; report the match rate and failure patterns.
- UAT: guided scenarios per role with a feedback form and bug log.

## 9. Risk Management

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Scope too large | High | High | MoSCoW priorities; cut Should and Could items first; feature freeze in Week 16 |
| Frontend lagging behind backend | Medium | Medium | Wireframes ready before each sprint; shared types and mock data; UI and backend tasks planned together |
| Heavy sprints (Sprints 3, 5, and 6) | Medium | High | Start designs one sprint early; keep carry-over small; Support Developer shares the load |
| Too few technicians recruited | Medium | High | Recruit from Week 1; use test accounts as backup |
| AI cost, downtime, or low accuracy | Medium | Medium | Advisory only; rate limits; fallback; kill switch |
| Free-tier limits | Low | Medium | Monitor usage; compress images; paginate queries |
| Security mistake (RLS gap, leaked key) | Medium | High | RLS test per role; Definition of Done checklist; pull request review |
| Team member unavailable | Medium | Medium | Two people per module area; tasks documented on the board |
| Data privacy complaint | Low | High | Consent for AI photos, private storage, data minimization, signed URLs |

## 10. Tools and Estimated Cost

| Purpose | Tool | Cost |
|---|---|---|
| Frontend | Next.js, TypeScript, Tailwind CSS | Free |
| Backend, database, auth, storage, realtime | Supabase free tier | Free |
| Hosting and CI/CD | Vercel and GitHub | Free |
| Task board | GitHub Project (Kanban) | Free |
| Design | Figma free plan | Free |
| AI vision API | Vision-capable LLM API; provider confirmed in Sprint 0 | Small prepaid credit, capped by rate limits |

## 11. Sprint Progress Report Format

A short report is written at the end of every sprint:

- Sprint goal
- Completed items (with requirement IDs)
- Items in progress
- Problems and blockers
- Next sprint plan
- Metrics: story points planned versus done, open and closed bugs, tables with tested RLS.

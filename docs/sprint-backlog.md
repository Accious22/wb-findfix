# FindFIX Sprint Backlog

Project: FindFIX: Verified On-Demand Home and Tech Repair Concierge | Version: 1.0 | Issues: FF-01 to FF-84 | Sprints: 0 to 8 (Weeks 1-18)

Each block below is one GitHub issue for the project board. Create them in order using the issue template in the FindFIX Kanban Setup. The title is the heading; the body is the Goal, the acceptance checklist, References, and Depends on. Owner is the role: PM (Project Manager), FE Lead, BE Lead, Support Dev. Est is story points. Priority is M (Must), S (Should), C (Could).

## Sprint 0 (Weeks 1-2): Planning and Design

Period: Prelim | Sprint goal: Agree on scope and produce the artifacts needed to start building.

### FF-01: Repository, branches, and project board

Week: 1 | Sprint: 0 | Owner: PM | Track: Docs | Priority: M | Est: 2

Goal: The team has a repository with protected branches and a ready GitHub Project.

- [ ] Repository wb-findfix with main and dev, branch protection on both
- [ ] GitHub Project with columns, fields, labels, and milestones from the FindFIX Kanban Setup
- [ ] All four members can open and review a pull request

References: Project Plan Section 4 | Depends on: None

### FF-02: Product backlog and MoSCoW priorities

Week: 1 | Sprint: 0 | Owner: PM | Track: Docs | Priority: M | Est: 3

Goal: Every SRS requirement is in a prioritized backlog mapped to a sprint.

- [ ] Each requirement mapped to a sprint (SRS Section 8)
- [ ] Priorities M, S, C confirmed with the adviser
- [ ] Issues FF-01 to FF-84 created on the board

References: SRS Sections 3 and 8 | Depends on: FF-01

### FF-03: Finalize SRS v1.0

Week: 2 | Sprint: 0 | Owner: PM | Track: Docs | Priority: M | Est: 3

Goal: The approved SRS is the baseline for all development.

- [ ] SRS reviewed by all four members
- [ ] Open questions resolved and recorded
- [ ] Approval section completed and the SRS submitted

References: SRS | Depends on: None

### FF-04: Use case diagram and DFD

Week: 2 | Sprint: 0 | Owner: PM | Track: Docs | Priority: M | Est: 3

Goal: System functions and data flows are drawn for all four roles.

- [ ] Use case diagram with Customer, Technician, Coordinator, and Admin
- [ ] DFD level 0 and level 1 for booking, dispatch, and payment
- [ ] Diagrams saved in docs/

References: SRS Sections 2 and 3 | Depends on: FF-03

### FF-05: Wireframes for core screens

Week: 2 | Sprint: 0 | Owner: FE Lead | Track: UI | Priority: M | Est: 5

Goal: Core screens are designed before coding starts.

- [ ] Login, register, catalog, booking wizard, and customer job list
- [ ] Technician offer inbox, Coordinator dispatch board, and Admin catalog
- [ ] Mobile and desktop layouts in Figma, with the link added to this issue

References: REQ-CUS-01, REQ-CUS-02, REQ-TEC-03, REQ-COR-02, REQ-ADM-03 | Depends on: FF-03

### FF-06: ERD v1 in 3NF

Week: 2 | Sprint: 0 | Owner: BE Lead | Track: Database | Priority: M | Est: 5

Goal: The database design is agreed by the team.

- [ ] All table groups in SRS Section 6 included
- [ ] 3NF check done; keys and relationships shown
- [ ] ERD reviewed by the team

References: SRS Section 6 | Depends on: FF-03

### FF-07: Supabase, Vercel, and AI API setup

Week: 2 | Sprint: 0 | Owner: Support Dev | Track: Backend | Priority: M | Est: 3

Goal: Hosting, database, and AI services are connected and tested.

- [ ] Supabase project created; Auth and Storage tested
- [ ] Vercel project connected to GitHub with environment variables set
- [ ] One test call to the AI provider from a server route; key stored server-side only

References: SRS Section 2.4, SEC-06 | Depends on: FF-01

## Sprint 1 (Weeks 3-4): UI and Database Foundation

Period: Prelim | Sprint goal: A deployed app where users can log in and see their role dashboard.

### FF-08: Project setup, folders, and Tailwind

Week: 3 | Sprint: 1 | Owner: FE Lead | Track: UI | Priority: M | Est: 3

Goal: A runnable Next.js app with the agreed folder structure.

- [ ] Next.js (TypeScript) and Tailwind run locally and on Vercel
- [ ] Folder structure matches the FindFIX Developer Guide
- [ ] Lint, type-check, and build scripts pass

References: USE-01, PER-04 | Depends on: FF-07

### FF-09: Shared UI components

Week: 3 | Sprint: 1 | Owner: FE Lead | Track: UI | Priority: M | Est: 5

Goal: Reusable building blocks for all four modules.

- [ ] Button, input, select, table, status badge, modal, card, and toast in components/ui/
- [ ] Consistent colors and mobile-friendly sizes
- [ ] A demo page lists every component

References: USE-01 | Depends on: FF-08

### FF-10: Layout, navigation, and role dashboard shells

Week: 4 | Sprint: 1 | Owner: FE Lead | Track: UI | Priority: M | Est: 5

Goal: Each role lands on its own dashboard layout, built with mock data.

- [ ] Header and navigation per role
- [ ] Four dashboard shells with mock data
- [ ] Responsive on phone and desktop

References: REQ-AUTH-02 | Depends on: FF-09, FF-11, FF-12

### FF-11: Login and register screens

Week: 3 | Sprint: 1 | Owner: FE Lead | Track: UI | Priority: M | Est: 3

Goal: Users can enter credentials and customers can register.

- [ ] Login and register forms with validation messages
- [ ] Error states for wrong password and locked account
- [ ] Layout matches the wireframe

References: REQ-AUTH-01 | Depends on: FF-05, FF-09

### FF-12: TypeScript types and shared mock data

Week: 3 | Sprint: 1 | Owner: Support Dev | Track: UI | Priority: M | Est: 3

Goal: Typed shared data so screens can be built before the backend is ready.

- [ ] Types for profiles, services, tiers, jobs, and technicians in types/
- [ ] lib/mock-data.ts with realistic sample data for all four roles
- [ ] Screens using mock data are labeled as sample data

References: SRS Section 6 | Depends on: FF-06

### FF-13: Role-based route guards and profile page

Week: 4 | Sprint: 1 | Owner: Support Dev | Track: UI | Priority: M | Est: 3

Goal: Users cannot open another role's pages and can edit their own profile.

- [ ] Opening another role's route redirects to the user's dashboard
- [ ] Profile page edits name, phone, and barangay
- [ ] Tested with all four test accounts

References: REQ-AUTH-02, REQ-AUTH-03 | Depends on: FF-15

### FF-14: Database schema v1

Week: 3 | Sprint: 1 | Owner: BE Lead | Track: Database | Priority: M | Est: 5

Goal: Identity and catalog tables exist in Supabase.

- [ ] Tables: profiles, user_roles, service_areas, service_categories, services, service_tiers
- [ ] Migration files in supabase/migrations/
- [ ] Constraints and foreign keys in place

References: SRS Section 6 | Depends on: FF-06, FF-07

### FF-15: Supabase Auth and role-based access

Week: 3 | Sprint: 1 | Owner: BE Lead | Track: Backend | Priority: M | Est: 5

Goal: Login works and every user has exactly one role.

- [ ] Registration creates a profile with the Customer role
- [ ] Technician, Coordinator, and Admin roles are assigned only by an Admin
- [ ] Session and role are available to the UI

References: REQ-AUTH-01, REQ-ADM-02, SEC-01 | Depends on: FF-14

### FF-16: RLS policies and tests for schema v1

Week: 4 | Sprint: 1 | Owner: BE Lead | Track: Database | Priority: M | Est: 5

Goal: Each role sees only the rows it is allowed to see.

- [ ] RLS enabled on every table from schema v1
- [ ] Policy test results recorded for each role
- [ ] A customer cannot read another customer's profile

References: SEC-02 | Depends on: FF-14, FF-15

### FF-17: Seed data and test accounts

Week: 4 | Sprint: 1 | Owner: BE Lead | Track: Database | Priority: M | Est: 3

Goal: The team can test with realistic data and one account per role.

- [ ] Seed data: categories, services, tiers, and barangays
- [ ] Test accounts for Customer, Technician, Coordinator, and Admin
- [ ] Credentials shared privately, not committed to the repository

References: REQ-ADM-01 | Depends on: FF-15

### FF-18: Authentication test cases and Sprint 1 report

Week: 4 | Sprint: 1 | Owner: PM | Track: Docs and Testing | Priority: M | Est: 3

Goal: Sprint 1 is verified and reported.

- [ ] Test cases for login, register, role routing, and RLS
- [ ] Results recorded with date and tester
- [ ] Sprint review held and progress report written

References: REQ-AUTH-01 to 03 | Depends on: FF-13, FF-16

## Sprint 2 (Weeks 5-6): Catalog and Booking

Period: Prelim | Sprint goal: A customer can browse priced services and place a booking.

### FF-19: Service catalog and detail pages

Week: 5 | Sprint: 2 | Owner: FE Lead | Track: UI | Priority: M | Est: 5

Goal: Customers browse services and see tier prices, inclusions, exclusions, and warranty.

- [ ] Catalog grouped by category with search or filter
- [ ] Detail page lists each tier with fixed price, inclusions, exclusions, and warranty days
- [ ] Mobile layout checked

References: REQ-CUS-01 | Depends on: FF-12, FF-17

### FF-20: Booking wizard

Week: 6 | Sprint: 2 | Owner: FE Lead | Track: UI | Priority: M | Est: 8

Goal: A customer chooses a service and tier, enters the address, picks a date and slot, and sees the locked price before confirming.

- [ ] Steps: service and tier, address, date and slot, summary and confirm
- [ ] The summary price equals the tier price and is labeled as fixed
- [ ] Only slots with an available technician can be selected
- [ ] Works on a mobile-width screen

References: REQ-CUS-02, REQ-CUS-03 | Depends on: FF-19, FF-24

### FF-21: Customer booking list and detail

Week: 6 | Sprint: 2 | Owner: FE Lead | Track: UI | Priority: M | Est: 3

Goal: Customers see their bookings with ticket numbers and status.

- [ ] List sorted newest first with ticket, service, schedule, and status badge
- [ ] Detail page shows price, address, and history
- [ ] A customer sees only their own bookings (two-account test)

References: REQ-CUS-04 | Depends on: FF-20

### FF-22: Admin catalog and service area screens

Week: 5 | Sprint: 2 | Owner: Support Dev | Track: UI | Priority: M | Est: 5

Goal: The Admin manages services, tiers, prices, and service areas.

- [ ] Create, edit, and deactivate categories, services, tiers, prices, and warranty days
- [ ] Manage barangay service areas
- [ ] Non-admin users cannot open these pages

References: REQ-ADM-03, REQ-ADM-07 | Depends on: FF-13, FF-14

### FF-23: Connect catalog and booking UI to live data

Week: 6 | Sprint: 2 | Owner: Support Dev | Track: UI | Priority: M | Est: 5

Goal: The customer flow uses real data instead of mock data.

- [ ] Catalog and booking use live Supabase data
- [ ] Sample-data labels removed from connected screens
- [ ] Friendly messages for known errors (slot taken, invalid input)

References: REQ-CUS-01, REQ-CUS-02 | Depends on: FF-19, FF-20, FF-26

### FF-24: Tables for properties, jobs, slots, and history

Week: 5 | Sprint: 2 | Owner: BE Lead | Track: Database | Priority: M | Est: 5

Goal: The booking data model exists with RLS.

- [ ] Tables: properties, jobs, availability_slots, job_status_history
- [ ] Price, tier, and address snapshot columns on jobs
- [ ] RLS: customers read own rows; Coordinator and Admin read operational data

References: SRS Section 6, SEC-02 | Depends on: FF-16

### FF-25: Ticket generation and price snapshot

Week: 5 | Sprint: 2 | Owner: BE Lead | Track: Backend | Priority: M | Est: 3

Goal: Every job gets a unique ticket and a locked price.

- [ ] Ticket format FIX-YYYY-NNNNNN, unique, generated on insert
- [ ] Price and tier copied to the job at booking time
- [ ] A later catalog price change does not alter existing jobs

References: REQ-CUS-03, REQ-CUS-04, REQ-PAY-04 | Depends on: FF-24

### FF-26: Booking logic and slot availability

Week: 6 | Sprint: 2 | Owner: BE Lead | Track: Backend | Priority: M | Est: 5

Goal: Only valid slots can be booked.

- [ ] Availability query returns bookable slots by area and date
- [ ] Booking validated on the server (service, tier, area, slot)
- [ ] A valid booking creates a job with status Requested

References: REQ-BKG-01, REQ-CUS-02, SEC-05 | Depends on: FF-24, FF-25

### FF-27: Audit log table and triggers

Week: 6 | Sprint: 2 | Owner: BE Lead | Track: Database | Priority: M | Est: 5

Goal: Critical changes are recorded and cannot be edited.

- [ ] audit_log table: insert-only through triggers, read-only for Admin
- [ ] Triggers for price, role, and job status changes
- [ ] Each record stores actor, action, old and new values, and time

References: REQ-ADM-05 | Depends on: FF-24

### FF-28: Login lockout and rate limiting

Week: 6 | Sprint: 2 | Owner: Support Dev | Track: Backend | Priority: M | Est: 5

Goal: Protect the system from brute-force logins and request floods.

- [ ] Account lockout with exponential backoff after repeated failed logins
- [ ] Rate limit on API routes through middleware
- [ ] Tested with repeated failed attempts

References: SEC-03, SEC-04 | Depends on: FF-15

### FF-29: Remaining wireframes, booking tests, and Prelim report

Week: 6 | Sprint: 2 | Owner: PM | Track: Docs and Testing | Priority: M | Est: 5

Goal: The Prelim period is delivered and documented.

- [ ] Wireframes for all remaining screens linked in the repository
- [ ] Catalog and booking test cases executed and recorded
- [ ] Prelim progress report written and prototype demonstrated

References: Project Plan Section 5 | Depends on: FF-23, FF-27

## Sprint 3 (Weeks 7-8): Technician Onboarding and Dispatch

Period: Midterm | Sprint goal: A booking is matched to a vetted technician who accepts or declines it.

### FF-30: Technician application and document upload

Week: 7 | Sprint: 3 | Owner: Support Dev | Track: UI | Priority: M | Est: 5

Goal: A technician applies with skills, areas, and documents.

- [ ] Form for skills, service areas, experience, and ID or certificate upload
- [ ] File type and size checked; files stored privately
- [ ] Applicant can see the application status

References: REQ-TEC-01, SEC-07 | Depends on: FF-35

### FF-31: Coordinator vetting queue

Week: 7 | Sprint: 3 | Owner: Support Dev | Track: UI | Priority: M | Est: 3

Goal: The Coordinator approves or rejects technicians.

- [ ] Pending applications listed with documents viewable
- [ ] Approve, reject (with reason), suspend, and reactivate
- [ ] Status changes appear in the audit log

References: REQ-COR-01 | Depends on: FF-30, FF-35

### FF-32: Technician availability calendar

Week: 8 | Sprint: 3 | Owner: Support Dev | Track: UI | Priority: M | Est: 5

Goal: Technicians control when they can be booked.

- [ ] Set weekly availability and block specific dates
- [ ] Changes saved and shown after reload
- [ ] Booked slots show as unavailable

References: REQ-TEC-02 | Depends on: FF-35

### FF-33: Technician offer inbox

Week: 8 | Sprint: 3 | Owner: Support Dev | Track: UI | Priority: M | Est: 5

Goal: Technicians see and answer dispatch offers.

- [ ] Offer shows job summary, schedule, area, price, and countdown
- [ ] Accept and decline update the job and the offer
- [ ] An expired offer cannot be accepted

References: REQ-TEC-03 | Depends on: FF-37

### FF-34: Coordinator dispatch board

Week: 8 | Sprint: 3 | Owner: FE Lead | Track: UI | Priority: M | Est: 5

Goal: The Coordinator handles jobs that automatic dispatch could not assign.

- [ ] Lists for unassigned, escalated, and at-risk jobs
- [ ] Manual assign and reassign to an eligible technician
- [ ] Assignment recorded in the job history

References: REQ-COR-02, REQ-BKG-04 | Depends on: FF-37

### FF-35: Technician tables and private storage

Week: 7 | Sprint: 3 | Owner: BE Lead | Track: Database | Priority: M | Est: 5

Goal: The technician data model exists with RLS.

- [ ] Tables: technicians, technician_skills, technician_service_areas, technician_documents
- [ ] Private storage bucket for documents with access policies
- [ ] A technician reads own record; Coordinator and Admin read all

References: SRS Section 6, SEC-07 | Depends on: FF-16

### FF-36: Matching function

Week: 7 | Sprint: 3 | Owner: BE Lead | Track: Backend | Priority: M | Est: 8

Goal: Jobs are matched to the best eligible technicians by transparent rules.

- [ ] Hard filters: skill, barangay, free slot, and Active status
- [ ] Ranking score: 0.40 proximity, 0.30 rating, 0.20 workload, 0.10 acceptance rate
- [ ] Unit tests with sample technicians; top three returned in order

References: REQ-BKG-02, BR-06, ETH-04 | Depends on: FF-35

### FF-37: Dispatch offers, timeout, and escalation

Week: 8 | Sprint: 3 | Owner: BE Lead | Track: Backend | Priority: M | Est: 8

Goal: Offers move through technicians automatically and escalate when needed.

- [ ] Offer sent to the top technician with a 15-minute window
- [ ] A declined or expired offer goes to the next technician; after three failures the job is Escalated
- [ ] The scheduled expiry job is safe to run twice

References: REQ-BKG-03, REQ-BKG-04, REL-02 | Depends on: FF-36

### FF-38: Double-booking prevention

Week: 8 | Sprint: 3 | Owner: BE Lead | Track: Database | Priority: M | Est: 3

Goal: A technician cannot be booked for overlapping slots.

- [ ] Overlapping slots for one technician are rejected at database level
- [ ] Concurrent accept test: only one succeeds
- [ ] Friendly message shown on conflict

References: REQ-BKG-05 | Depends on: FF-35

### FF-39: Recruit technicians and dispatch test cases

Week: 8 | Sprint: 3 | Owner: PM | Track: Docs and Testing | Priority: M | Est: 5

Goal: Real technicians are on the platform and dispatch is tested.

- [ ] At least 5 technicians recruited and have applied (target 8 to 10)
- [ ] Dispatch test cases executed and recorded
- [ ] Backlog refinement done for Sprint 4

References: Project Plan Section 1.2 | Depends on: FF-30, FF-37

## Sprint 4 (Weeks 9-10): Job Lifecycle and Tracking

Period: Midterm | Sprint goal: A job can be performed, tracked, and cancelled under clear rules.

### FF-40: Customer job tracker with status timeline

Week: 9 | Sprint: 4 | Owner: FE Lead | Track: UI | Priority: M | Est: 5

Goal: Customers follow their job from request to completion in real time.

- [ ] Timeline shows status, time, and actor, plus the technician name and schedule
- [ ] Updates appear without a manual page refresh
- [ ] A customer sees only their own jobs

References: REQ-CUS-05, REQ-NTF-03 | Depends on: FF-45, FF-46

### FF-41: Cancel and reschedule screens

Week: 10 | Sprint: 4 | Owner: FE Lead | Track: UI | Priority: M | Est: 5

Goal: Customers cancel or reschedule with the fee shown upfront.

- [ ] The fee is shown before confirming a cancellation within 24 hours
- [ ] Reschedule offers only valid slots
- [ ] Status and notifications update after the change

References: REQ-CUS-07, BR-04 | Depends on: FF-47

### FF-42: Notification bell and list

Week: 10 | Sprint: 4 | Owner: FE Lead | Track: UI | Priority: M | Est: 3

Goal: Every role sees its notifications in the app.

- [ ] Unread count, list, and mark as read
- [ ] Each notification links to its job
- [ ] Works for all four roles

References: REQ-NTF-01 | Depends on: FF-46

### FF-43: Technician job workflow screens

Week: 9 | Sprint: 4 | Owner: Support Dev | Track: UI | Priority: M | Est: 5

Goal: Technicians update the job status step by step.

- [ ] Buttons for En Route, Arrived, In Progress, and Completed, with timestamps
- [ ] Only the next valid status is offered
- [ ] The customer address is shown only after the technician accepts

References: REQ-TEC-04 | Depends on: FF-45

### FF-44: Before and after proof photo upload

Week: 10 | Sprint: 4 | Owner: Support Dev | Track: UI | Priority: M | Est: 5

Goal: Completed work is backed by photo proof.

- [ ] Before and after photos are required to mark a job Completed
- [ ] File type and size checked; stored privately and shown through signed links
- [ ] Customer and Coordinator can view the job photos

References: REQ-TEC-05, SEC-07 | Depends on: FF-43, FF-45

### FF-45: Status transition rules and job photos table

Week: 9 | Sprint: 4 | Owner: BE Lead | Track: Backend | Priority: M | Est: 5

Goal: Job status can only move through valid steps and is fully recorded.

- [ ] Allowed transitions enforced on the server (SRS Section 5)
- [ ] Every transition stored with actor and timestamp
- [ ] job_photos table created with RLS

References: REQ-TEC-04, BR-07 | Depends on: FF-37

### FF-46: Realtime updates and notifications

Week: 9 | Sprint: 4 | Owner: BE Lead | Track: Backend | Priority: M | Est: 5

Goal: Users are notified of important events as they happen.

- [ ] notifications table with RLS (own rows only)
- [ ] Notifications created for offers, assignment, and status changes
- [ ] Realtime subscription works, with a polling fallback

References: REQ-NTF-01, REQ-NTF-03 | Depends on: FF-45

### FF-47: Cancellation fees, no-show re-dispatch, and strikes

Week: 10 | Sprint: 4 | Owner: BE Lead | Track: Backend | Priority: M | Est: 8

Goal: Cancellations and no-shows follow the business rules without leaving jobs stuck.

- [ ] Free cancellation at least 24 hours before; the fee applies afterwards
- [ ] A technician cancellation or no-show triggers re-dispatch and notifies the customer
- [ ] A strike is recorded; three strikes in 30 days flag the technician for review

References: REQ-BKG-06, BR-04, BR-05, REL-01 | Depends on: FF-37, FF-45

### FF-48: Integration testing, midterm demo, and test report

Week: 10 | Sprint: 4 | Owner: PM | Track: Docs and Testing | Priority: M | Est: 5

Goal: Release R1 is verified and demonstrated.

- [ ] End-to-end test: book, match, accept, perform, and complete with photos
- [ ] Test report with results and open bugs
- [ ] Midterm demo script and progress report

References: Project Plan Section 5 | Depends on: FF-44, FF-47

## Sprint 5 (Weeks 11-12): Change Orders, Payments, and Commission

Period: Pre-Final | Sprint goal: A completed job is paid, verified, commissioned, and settled.

### FF-49: Customer payment submission and receipt

Week: 12 | Sprint: 5 | Owner: FE Lead | Track: UI | Priority: M | Est: 5

Goal: Customers submit payment details and receive a receipt.

- [ ] Choose Cash, GCash, or Bank Transfer; enter a reference number or upload proof
- [ ] Status shows Submitted, Verified, or Rejected
- [ ] Printable receipt page for verified payments

References: REQ-CUS-09, REQ-PAY-01, REQ-PAY-05 | Depends on: FF-54

### FF-50: Change-order approval screen

Week: 11 | Sprint: 5 | Owner: FE Lead | Track: UI | Priority: M | Est: 3

Goal: Customers approve or reject extra charges before extra work begins.

- [ ] Shows reason, amount, photo, and the new total
- [ ] Approve or reject; work cannot continue until a decision is made
- [ ] Decision recorded with the time

References: REQ-CUS-06, BR-01 | Depends on: FF-54

### FF-51: Technician change-order form

Week: 11 | Sprint: 5 | Owner: Support Dev | Track: UI | Priority: M | Est: 3

Goal: Technicians propose extra charges through the app.

- [ ] Form with reason, amount, and optional photo
- [ ] The job status becomes Pending Change Approval
- [ ] The technician sees the customer's decision

References: REQ-TEC-06 | Depends on: FF-54

### FF-52: Technician earnings dashboard

Week: 12 | Sprint: 5 | Owner: Support Dev | Track: UI | Priority: M | Est: 5

Goal: Technicians see what they earned and what was deducted.

- [ ] Jobs listed with price, commission, net earnings, and settlement status
- [ ] Weekly totals
- [ ] A technician sees only their own data

References: REQ-TEC-07 | Depends on: FF-55

### FF-53: Coordinator payment verification and settlement screens

Week: 12 | Sprint: 5 | Owner: Support Dev | Track: UI | Priority: M | Est: 8

Goal: The Coordinator verifies payments and settles technician accounts weekly.

- [ ] Queue of submitted payments; mark Verified or Rejected with a reason
- [ ] Weekly settlement groups verified jobs and marks them Settled
- [ ] Every action appears in the audit log

References: REQ-COR-03, REQ-COR-04 | Depends on: FF-55, FF-56

### FF-54: Change orders and payments tables

Week: 11 | Sprint: 5 | Owner: BE Lead | Track: Database | Priority: M | Est: 5

Goal: The data model for extra charges and payments exists with RLS.

- [ ] Tables change_orders and payments with RLS
- [ ] Payment methods limited to Cash, GCash, and Bank Transfer
- [ ] A customer sees own payments; the Coordinator can verify

References: REQ-PAY-01, SEC-02 | Depends on: FF-45

### FF-55: Commission ledger and settlements tables

Week: 11 | Sprint: 5 | Owner: BE Lead | Track: Database | Priority: M | Est: 5

Goal: Commission and payouts are stored accurately per job.

- [ ] Tables commission_ledger and settlements with RLS
- [ ] Price, rate, and commission stored as a snapshot per job
- [ ] A technician reads only their own ledger rows

References: REQ-PAY-02, REQ-PAY-04 | Depends on: FF-54

### FF-56: Commission calculation and job-closing rules

Week: 12 | Sprint: 5 | Owner: BE Lead | Track: Backend | Priority: M | Est: 8

Goal: Commission is computed automatically and jobs close only when fully verified.

- [ ] Commission equals the final price (with approved change orders) times the applicable rate
- [ ] A job closes only after customer confirmation and verified payment
- [ ] Unit tests for rate, rounding, and change-order cases

References: REQ-PAY-02, REQ-PAY-03, BR-02, BR-07 | Depends on: FF-55

### FF-57: Payment test cases and Sprint 5 report

Week: 12 | Sprint: 5 | Owner: PM | Track: Docs and Testing | Priority: M | Est: 3

Goal: The money flow is tested and documented.

- [ ] Test cases for payment, change order, cancellation fee, and settlement
- [ ] Results recorded with date and tester
- [ ] Sprint review held and progress report written

References: REQ-PAY-01 to 05 | Depends on: FF-53, FF-56

## Sprint 6 (Weeks 13-14): Quality, Warranty, and AI Assist

Period: Pre-Final | Sprint goal: Jobs are confirmed, rated, and covered by warranty; AI suggests a service tier.

### FF-58: Completion confirmation and rating screens

Week: 13 | Sprint: 6 | Owner: FE Lead | Track: UI | Priority: M | Est: 5

Goal: Customers confirm finished work and rate the technician.

- [ ] Customer confirms completion after viewing the proof photos
- [ ] Rating from 1 to 5 with an optional comment
- [ ] Average rating shown on the technician profile

References: REQ-CUS-08 | Depends on: FF-64

### FF-59: Warranty claim form

Week: 13 | Sprint: 6 | Owner: FE Lead | Track: UI | Priority: M | Est: 3

Goal: Customers claim warranty on completed jobs within the warranty period.

- [ ] Warranty expiry date shown on completed jobs
- [ ] Claim form with description and photos, available only within the warranty period
- [ ] Claim status visible to the customer

References: REQ-CUS-10, REQ-WAR-01 | Depends on: FF-65

### FF-60: AI photo upload and suggestion UI

Week: 14 | Sprint: 6 | Owner: FE Lead | Track: UI | Priority: S | Est: 8

Goal: Customers get an advisory tier suggestion from their photos while booking.

- [ ] Up to 3 photos with a consent notice; type and size checked
- [ ] Suggestion shown as advice with accept or override; the price comes from the chosen tier
- [ ] Safety warning shown and the job marked Urgent when flagged

References: REQ-AI-01, REQ-AI-03, REQ-AI-05 | Depends on: FF-62

### FF-61: Coordinator claim and dispute screens

Week: 14 | Sprint: 6 | Owner: Support Dev | Track: UI | Priority: M | Est: 5

Goal: The Coordinator resolves warranty claims and disputes.

- [ ] Review claims, assign a rework technician, or close with a note
- [ ] A disputed job cannot be closed
- [ ] The customer is notified of the outcome

References: REQ-COR-05, REQ-WAR-02 | Depends on: FF-64, FF-65

### FF-62: Server-side AI route

Week: 13 | Sprint: 6 | Owner: Support Dev | Track: Backend | Priority: S | Est: 8

Goal: A secure server route returns a structured pre-assessment from photos and text.

- [ ] Input validated; result contains category, likely issue, suggested tier, confidence, safety flag, and follow-up questions
- [ ] 20-second timeout with fallback to manual tier selection
- [ ] The key stays on the server; no personal identifiers in the prompt

References: REQ-AI-02, REQ-AI-04, PER-03, SEC-06 | Depends on: FF-07

### FF-63: AI hint on technician job view

Week: 14 | Sprint: 6 | Owner: Support Dev | Track: UI | Priority: S | Est: 2

Goal: Technicians see the AI summary as a helpful hint.

- [ ] Summary shown and labeled as a suggestion
- [ ] Hidden when no assessment exists
- [ ] Does not change the price

References: REQ-TEC-08 | Depends on: FF-62

### FF-64: Reviews and warranty claims tables

Week: 13 | Sprint: 6 | Owner: BE Lead | Track: Database | Priority: M | Est: 5

Goal: Ratings and claims are stored securely and feed matching.

- [ ] Tables reviews and warranty_claims with RLS
- [ ] One review per completed job, by its customer only
- [ ] Average rating feeds the matching score

References: REQ-CUS-08, REQ-CUS-10, SEC-02 | Depends on: FF-56

### FF-65: Warranty period logic and claim linkage

Week: 13 | Sprint: 6 | Owner: BE Lead | Track: Backend | Priority: M | Est: 5

Goal: Warranty is enforced automatically.

- [ ] Warranty end date set at completion from the tier
- [ ] A valid claim creates a linked ticket at no extra charge
- [ ] A claim after expiry is rejected with a clear message

References: REQ-WAR-01, REQ-WAR-02, BR-03 | Depends on: FF-64

### FF-66: Auto-confirm scheduled job

Week: 14 | Sprint: 6 | Owner: BE Lead | Track: Backend | Priority: M | Est: 3

Goal: Jobs do not stay unconfirmed forever.

- [ ] Completed jobs auto-confirm after 48 hours when there is no dispute
- [ ] Safe to run twice
- [ ] The customer is notified

References: BR-07, REL-02 | Depends on: FF-56

### FF-67: AI limits, logging, and kill switch

Week: 14 | Sprint: 6 | Owner: BE Lead | Track: Backend | Priority: S | Est: 5

Goal: AI use is controlled, logged, and can be turned off safely.

- [ ] ai_assessments table logs each result and whether it was accepted or overridden
- [ ] Limit of 5 assessments per user per day
- [ ] A switch disables AI without affecting booking

References: REQ-AI-06, REQ-AI-07, ETH-03 | Depends on: FF-62

### FF-68: AI evaluation and Pre-Final report

Week: 14 | Sprint: 6 | Owner: PM | Track: Docs and Testing | Priority: S | Est: 5

Goal: AI accuracy is measured and Release R2 is demonstrated.

- [ ] About 30 labeled sample cases evaluated
- [ ] Match rate and failure patterns written up
- [ ] Release R2 demo and Pre-Final progress report

References: Project Plan Section 8 | Depends on: FF-60, FF-67

## Sprint 7 (Weeks 15-16): Subscriptions, Reports, and Hardening

Period: Final | Sprint goal: The system is feature-complete, secure, and stable.

### FF-69: Subscription screens

Week: 15 | Sprint: 7 | Owner: FE Lead | Track: UI | Priority: S | Est: 8

Goal: Landlords and offices subscribe to a maintenance plan.

- [ ] Browse plans and subscribe a property
- [ ] View upcoming visits and invoice status
- [ ] Pause or cancel a subscription

References: REQ-CUS-12, REQ-SUB-02, REQ-SUB-05 | Depends on: FF-75

### FF-70: Landlord multi-property view

Week: 16 | Sprint: 7 | Owner: FE Lead | Track: UI | Priority: S | Est: 5

Goal: Landlords manage several properties in one place.

- [ ] Properties and units listed with job history for each
- [ ] Filter by property and status
- [ ] Only the owner's properties are visible

References: REQ-CUS-11 | Depends on: FF-69

### FF-71: Admin dashboard

Week: 15 | Sprint: 7 | Owner: FE Lead | Track: UI | Priority: S | Est: 5

Goal: The Admin sees business performance at a glance.

- [ ] Jobs by status, revenue, commission, average rating, repeat customers, and technician utilization
- [ ] Date range filter
- [ ] Visible to the Admin only

References: REQ-ADM-06 | Depends on: FF-77

### FF-72: Audit log viewer

Week: 15 | Sprint: 7 | Owner: Support Dev | Track: UI | Priority: M | Est: 3

Goal: The Admin reviews every critical change.

- [ ] Read-only table filterable by actor, action, and date
- [ ] No edit or delete controls
- [ ] Visible to the Admin only

References: REQ-ADM-05 | Depends on: FF-27

### FF-73: Admin settings for commission and fees

Week: 15 | Sprint: 7 | Owner: Support Dev | Track: UI | Priority: M | Est: 3

Goal: The Admin controls commission rates, fees, and strike limits.

- [ ] Set default and per-category commission, cancellation fee, and strike limit
- [ ] Every change is recorded in the audit log
- [ ] A new rate applies only to new jobs

References: REQ-ADM-04, REQ-PAY-04 | Depends on: FF-56

### FF-74: Email notifications

Week: 16 | Sprint: 7 | Owner: Support Dev | Track: Backend | Priority: S | Est: 5

Goal: Customers receive emails for key events.

- [ ] Emails for booking confirmation, assignment, and completion
- [ ] The email provider key is kept server-side
- [ ] An email failure does not block the booking

References: REQ-NTF-02 | Depends on: FF-46

### FF-75: Subscription tables and scheduled visits

Week: 15 | Sprint: 7 | Owner: BE Lead | Track: Database | Priority: S | Est: 8

Goal: Subscriptions generate visits automatically.

- [ ] Tables subscription_plans, subscriptions, and subscription_visits with RLS
- [ ] A scheduled job creates visits a set number of days in advance
- [ ] Created visits use normal dispatch; running twice creates no duplicates

References: REQ-SUB-01, REQ-SUB-02, REQ-SUB-03 | Depends on: FF-37

### FF-76: Invoice tagging and overdue pause

Week: 16 | Sprint: 7 | Owner: BE Lead | Track: Backend | Priority: S | Est: 5

Goal: Subscription billing status controls visits.

- [ ] The Coordinator tags invoices Paid or Overdue
- [ ] An overdue subscription pauses new visits
- [ ] Status changes are audit-logged

References: REQ-SUB-04 | Depends on: FF-75

### FF-77: Report queries and strike suspension

Week: 16 | Sprint: 7 | Owner: BE Lead | Track: Backend | Priority: S | Est: 5

Goal: Dashboard data is fast and repeated no-shows are handled automatically.

- [ ] Aggregated report queries run under 500 ms on seeded data
- [ ] A technician is suspended automatically at the strike limit
- [ ] The Coordinator is notified

References: REQ-ADM-06, REQ-COR-06, PER-02 | Depends on: FF-47

### FF-78: Security checklist, regression test, and feature freeze

Week: 16 | Sprint: 7 | Owner: PM | Track: Docs and Testing | Priority: M | Est: 5

Goal: Release R3 is verified and the feature freeze begins.

- [ ] RLS tested for every table and role; no secrets in the repository
- [ ] Regression test across all four roles
- [ ] Release R3 merged into main and the feature freeze announced

References: SEC-01 to 07 | Depends on: FF-69 to FF-77

## Sprint 8 (Weeks 17-18): UAT and Final Delivery

Period: Final | Sprint goal: The system is validated by real users and delivered.

### FF-79: UAT execution and bug log

Week: 17 | Sprint: 8 | Owner: PM | Track: Docs and Testing | Priority: M | Est: 8

Goal: Real users validate the system.

- [ ] At least 5 customers and 3 technicians complete guided scenarios
- [ ] Feedback form collected and bug log created
- [ ] UAT report written

References: Project Plan Section 8 | Depends on: FF-78

### FF-80: Bug fixes and performance tuning

Week: 17 | Sprint: 8 | Owner: FE Lead and BE Lead | Track: UI and Backend | Priority: M | Est: 8

Goal: Defects from UAT are fixed and performance targets are met.

- [ ] All Must-priority and high-severity bugs closed
- [ ] Page load under 2.5 seconds; queries under 500 ms
- [ ] Regression retested after the fixes

References: PER-01, PER-02 | Depends on: FF-79

### FF-81: Production deployment

Week: 18 | Sprint: 8 | Owner: BE Lead | Track: Backend | Priority: M | Est: 3

Goal: The final system is live and stable.

- [ ] Project Manager merges dev into main; live site verified
- [ ] Production environment variables checked and test data cleaned
- [ ] Database schema and seed backup saved

References: PER-04 | Depends on: FF-80

### FF-82: User manuals

Week: 18 | Sprint: 8 | Owner: PM | Track: Docs and Testing | Priority: M | Est: 5

Goal: Each role has a clear guide to using the system.

- [ ] One manual each for Customer, Technician, Coordinator, and Admin
- [ ] Screenshots from the live system
- [ ] Reviewed by a teammate

References: Project Plan Section 7 | Depends on: FF-81

### FF-83: Final report and technical documentation

Week: 18 | Sprint: 8 | Owner: PM | Track: Docs and Testing | Priority: M | Est: 5

Goal: The project is fully documented for evaluation.

- [ ] Final report covering requirements, design, testing, UAT, and AI evaluation
- [ ] Technical documentation: architecture, database, and deployment
- [ ] Links to the source code and live site

References: Project Plan Section 7 | Depends on: FF-79

### FF-84: Demo video and defense

Week: 18 | Sprint: 8 | Owner: PM | Track: Docs and Testing | Priority: M | Est: 3

Goal: The team presents the finished system.

- [ ] Demo video covering the main flow of each role
- [ ] Defense slides prepared and rehearsed by all members
- [ ] Final retrospective held

References: Project Plan Section 7 | Depends on: FF-82, FF-83

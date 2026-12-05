# Software Requirements Specification (SRS)

Project: FindFIX: Verified On-Demand Home and Tech Repair Concierge

Institution: Pamantasan ng Cabuyao (PnC) - BS Computer Science

Version: 1.1 (December 5, 2026; see Section 9) | Methodology: Agile (Scrum) | Duration: One semester (18 weeks)

## 1. Introduction

### 1.1 Purpose

This document specifies the functional and non-functional requirements of FindFIX, a web platform that connects homeowners, dorm tenants, landlords, and small offices with pre-vetted local technicians for standardized home and device services (aircon cleaning, plumbing, electrical repair, computer troubleshooting). It guides the development team and gives a clear baseline for the academic evaluation of the live prototype. The weekly delivery schedule is in the companion document, the Project Plan.

### 1.2 Scope

In scope (version 1, one pilot city):

- Online booking of standardized services at fixed, upfront prices.
- A curated, vetted roster of local technicians with schedules and service areas.
- Rule-based technician matching and dispatch.
- Digital job tracking from request to completion, with proof photos and a service warranty.
- Manually verified payments and an automatic per-job commission ledger.
- Recurring maintenance subscriptions for landlords and small offices.
- AI photo pre-assessment that suggests a service tier (advisory only).
- Ratings, warranty claims, notifications, an audit log, and admin reports.

Out of scope: major house construction, spare-parts e-commerce and delivery, property insurance claims, a payment gateway, native mobile apps, live GPS tracking, in-app chat or calls, SMS.

### 1.3 Definitions, Acronyms, and Abbreviations

| Term | Definition |
|---|---|
| RBAC | Role-Based Access Control: access is determined by the user's role. |
| RLS | Row Level Security: PostgreSQL feature that restricts which rows a user can read or modify. |
| BaaS | Backend-as-a-Service: hosted backend (Supabase) providing database, authentication, and storage. |
| 3NF | Third Normal Form: a normalization level that removes redundant and transitively dependent data. |
| Job / Booking | A single service request. Each has a unique tracking ticket. |
| Ticket | Unique tracking ID in the format FIX-YYYY-NNNNNN. |
| Service Tier | A fixed-price level of a service: Basic, Standard, or Complex. |
| Dispatch Offer | A time-limited job offer sent to a technician. |
| Change Order | An additional charge proposed by a technician that the customer must approve. |
| Commission | The platform's percentage of the job price. |
| Warranty Claim | A customer's complaint about work done within the warranty period. |
| MoSCoW | Priority: M = Must (MVP), S = Should, C = Could. |
| SRS | Software Requirements Specification. |

### 1.4 References

FindFIX Proposed Idea document and the FindFIX Project Plan.

## 2. System Overview

FindFIX is a cloud-native web application using Next.js (TypeScript) and Tailwind CSS for the frontend, Supabase (PostgreSQL, Auth, Storage, Realtime) for the backend, and Vercel for deployment. It digitizes booking, dispatch, job tracking, payment, and warranty so that pricing is transparent and every job is accountable.

### 2.1 User Classes

| User Class | Description |
|---|---|
| Customer | Household, tenant, landlord, or small office. Books services, approves extra charges, pays, rates, and files warranty claims. Has a customer type attribute (household, tenant, landlord, office). |
| Technician | Vetted service provider. Sets availability, accepts or declines offers, updates job status, uploads proof, and views earnings. |
| Coordinator | Operations staff. Vets technicians, handles manual dispatch, verifies payments and settlements, resolves disputes and warranty claims. |
| Admin | Manages accounts and roles, the service catalog and pricing, commission settings, subscription plans, reports, and the audit log. |

### 2.2 Modules and Components

| Module | Folder | Main Components |
|---|---|---|
| Auth and Accounts (shared) | app/(auth)/ | Login, registration, role routing, lockout, profile |
| Customer Portal | app/(modules)/customer/ | Service catalog, booking wizard, job tracker, change-order approval, payment submission, reviews, warranty, subscriptions |
| Technician Module | app/(modules)/technician/ | Application and vetting, availability calendar, offer inbox, job workflow, proof upload, earnings |
| Coordinator Module | app/(modules)/coordinator/ | Vetting queue, dispatch board, payment verification, settlement, dispute and warranty handling |
| Admin Module | app/(modules)/admin/ | Users and roles, catalog and pricing, commission rates, plans, reports, audit log |
| Dispatch Engine | lib/dispatch.ts | Rule-based matching, offer queue, timeout and escalation |
| AI Assist | app/api/ai/assess/ | Server-side photo and text pre-assessment with guardrails |
| Notifications | lib/notify.ts | In-app notifications, email (optional), Realtime updates |
| Shared UI | components/ui/ | Buttons, tables, forms, status badges, timeline |

### 2.3 Assumptions and Constraints

- The project is delivered within one semester (18 weeks) using Agile Scrum sprints.
- Stack: Next.js, TypeScript, Tailwind CSS, Supabase (PostgreSQL), Vercel, GitHub.
- No payment gateway: payments are recorded and verified manually (cash, or GCash/bank transfer with reference number).
- Pilot is limited to one city and a curated roster of at least 5 technicians (target 8 to 10).
- Service areas are barangay-based; no live GPS or map API is required.
- The AI feature uses an external vision-capable LLM API called only from the server. It is advisory and the system works fully without it.
- Users have internet access and a modern web browser (mobile-responsive web).
- Free or student tiers are used wherever possible.

### 2.4 External Interfaces

- User interface: Responsive web UI (Next.js and Tailwind CSS).
- Database, Auth, and Storage: Supabase client over HTTPS.
- AI interface: One server-side API route calling the LLM provider. The API key is stored only in server environment variables.
- Email (optional): Transactional email provider free tier.
- Hosting: Vercel continuous deployment from GitHub. Scheduled tasks use Vercel Cron or Supabase pg_cron.

## 3. Functional Requirements

Priority: M = Must, S = Should, C = Could.

### 3.1 Authentication and Accounts (shared)

- REQ-AUTH-01 (M): The system shall allow users to register (customers) and log in with email and password. Technician, Coordinator, and Admin accounts are created or approved by the Admin.
- REQ-AUTH-02 (M): After login, the system shall route each user to the module for their role.
- REQ-AUTH-03 (M): The system shall let users view and edit their own profile (name, phone, address or barangay).
- REQ-AUTH-04 (S): The system shall support password reset by email.

### 3.2 Customer Portal

- REQ-CUS-01 (M): The system shall display a service catalog by category with tier descriptions, inclusions, exclusions, fixed price, and warranty period.
- REQ-CUS-02 (M): The system shall let customers book a service by choosing service and tier, property or address, preferred date, and time slot.
- REQ-CUS-03 (M): The system shall lock the displayed price at booking time and show it on the booking summary.
- REQ-CUS-04 (M): The system shall generate a unique ticket for every booking.
- REQ-CUS-05 (M): The system shall show a real-time job tracker with status history, assigned technician name, and schedule.
- REQ-CUS-06 (M): The system shall let customers approve or reject change orders (additional charges) before extra work begins.
- REQ-CUS-07 (M): The system shall let customers cancel or reschedule a job according to the cancellation rules (BR-04).
- REQ-CUS-08 (M): The system shall let customers confirm job completion and rate the technician (1 to 5 stars with an optional comment).
- REQ-CUS-09 (M): The system shall let customers submit payment details (method and reference number or proof image).
- REQ-CUS-10 (M): The system shall let customers file a warranty claim on a completed job within the warranty period.
- REQ-CUS-11 (S): The system shall let customers save multiple properties or units and view a booking history per property.
- REQ-CUS-12 (S): The system shall let landlords and offices subscribe to a maintenance plan (see 3.8).

### 3.3 Technician Module

- REQ-TEC-01 (M): The system shall let technicians apply with skills, service areas, experience, and ID or certificate uploads.
- REQ-TEC-02 (M): The system shall let technicians set weekly availability and block specific dates.
- REQ-TEC-03 (M): The system shall show technicians their dispatch offers with a countdown and let them accept or decline.
- REQ-TEC-04 (M): The system shall let technicians update job status (En Route, Arrived, In Progress, Completed) with timestamps.
- REQ-TEC-05 (M): The system shall require technicians to upload before and after photos to mark a job Completed.
- REQ-TEC-06 (M): The system shall let technicians propose a change order with a reason, amount, and optional photo.
- REQ-TEC-07 (M): The system shall show technicians their jobs, ratings, earnings, commission deducted, and settlement status.
- REQ-TEC-08 (S): The system shall show the AI pre-assessment summary as a hint on the technician's job view.

### 3.4 Coordinator Module

- REQ-COR-01 (M): The system shall let Coordinators review, approve, or reject technician applications and set a technician to Active, Suspended, or Inactive.
- REQ-COR-02 (M): The system shall provide a dispatch board listing unassigned, escalated, and at-risk jobs, with manual assignment and reassignment.
- REQ-COR-03 (M): The system shall let Coordinators verify submitted payments and tag them Verified or Rejected.
- REQ-COR-04 (M): The system shall let Coordinators run a weekly settlement that groups verified jobs and marks technician payouts or commission remittances as Settled.
- REQ-COR-05 (M): The system shall let Coordinators review warranty claims and disputes, assign a rework technician, or close the claim with a note.
- REQ-COR-06 (S): The system shall record technician strikes (no-show, late cancellation) and suspend a technician automatically after the configured limit.

### 3.5 Admin Module

- REQ-ADM-01 (M): The system shall let the Admin create, update, and deactivate user accounts.
- REQ-ADM-02 (M): The system shall enforce strict RBAC with the roles Customer, Technician, Coordinator, and Admin.
- REQ-ADM-03 (M): The system shall let the Admin manage service categories, services, tiers, prices, inclusions, and warranty days.
- REQ-ADM-04 (M): The system shall let the Admin set the commission rate (default and per category) and cancellation fees.
- REQ-ADM-05 (M): The system shall maintain a read-only audit log of all critical data changes (price changes, role changes, status overrides, payment verification, commission changes).
- REQ-ADM-06 (S): The system shall provide a dashboard with jobs by status, revenue, commission earned, average rating, repeat customers, and technician utilization.
- REQ-ADM-07 (S): The system shall let the Admin manage service areas (barangays) and subscription plans.

### 3.6 Booking, Scheduling, and Dispatch

- REQ-BKG-01 (M): The system shall only offer time slots in which at least one eligible technician is available.
- REQ-BKG-02 (M): The system shall match a job to eligible technicians using the matching rules in BR-06.
- REQ-BKG-03 (M): The system shall send the offer to the top-ranked technician with an acceptance window (default 15 minutes); if declined or expired, the system shall offer it to the next technician.
- REQ-BKG-04 (M): After three failed offers, the system shall escalate the job to the Coordinator dispatch board.
- REQ-BKG-05 (M): The system shall prevent double-booking a technician in overlapping slots.
- REQ-BKG-06 (M): If an assigned technician cancels or does not arrive, the system shall re-dispatch the job and notify the customer.
- REQ-BKG-07 (S): The system shall show a technician's estimated arrival window based on the booked slot.

### 3.7 Payments and Commission

- REQ-PAY-01 (M): The system shall support payment methods Cash, GCash, and Bank Transfer, recorded manually (no gateway).
- REQ-PAY-02 (M): The system shall calculate the commission when a job is Closed as the price (including approved change orders) multiplied by the applicable rate, and store it in a commission ledger.
- REQ-PAY-03 (M): The system shall close a job only after the customer has confirmed completion and the Coordinator has verified payment.
- REQ-PAY-04 (M): The system shall store the price, rate, and commission as a snapshot on the job so later price changes do not alter past jobs.
- REQ-PAY-05 (S): The system shall generate a downloadable receipt (PDF or printable page) for each verified payment.

### 3.8 Maintenance Subscriptions

- REQ-SUB-01 (S): The system shall let the Admin define plans (for example, quarterly aircon care or monthly office IT check) with price, visit interval, and included services.
- REQ-SUB-02 (S): The system shall let landlords and offices subscribe a property or units to a plan.
- REQ-SUB-03 (S): The system shall automatically create scheduled jobs for each due visit a set number of days in advance and dispatch them using the normal flow.
- REQ-SUB-04 (S): The system shall record subscription invoices that the Coordinator tags Paid or Overdue, and pause visits when a subscription is overdue.
- REQ-SUB-05 (C): The system shall let subscribers pause or cancel a subscription.

### 3.9 AI Assist

- REQ-AI-01 (S): The system shall let customers attach up to 3 photos (JPG, PNG, or WebP, up to 5 MB each) and a short description when booking.
- REQ-AI-02 (S): The system shall send the photos and text from a server-side route to the AI provider and receive a structured result: suspected category, likely issue, suggested tier, confidence, safety flag, and follow-up questions.
- REQ-AI-03 (S): The system shall present the result as a suggestion, never a diagnosis, and let the customer accept or override the suggested tier. The final price is always the catalog price of the tier chosen.
- REQ-AI-04 (S): If confidence is low or the AI call fails or times out (20 seconds), the system shall fall back to manual tier selection and flag the job for Coordinator review when needed.
- REQ-AI-05 (S): If the safety flag is raised (for example exposed wiring, gas smell, active flooding), the system shall show safety advice and mark the job Urgent.
- REQ-AI-06 (S): The system shall log each AI assessment (input reference, output, accepted or overridden) for evaluation and audit.
- REQ-AI-07 (S): The system shall limit AI use per user (default 5 assessments per day) and provide an Admin kill switch.

### 3.10 Notifications, Ratings, and Warranty

- REQ-NTF-01 (M): The system shall create in-app notifications for key events (offer received, job assigned, status change, change order, payment verified, claim update).
- REQ-NTF-02 (S): The system shall send email for booking confirmation, assignment, and completion.
- REQ-NTF-03 (M): The system shall update job status and notifications in real time (Supabase Realtime or polling fallback).
- REQ-WAR-01 (M): The system shall attach a warranty period (by service tier) to every job when it is Confirmed and show its expiry.
- REQ-WAR-02 (M): A valid warranty claim shall create a linked ticket with the same technician or a reassigned one, at no extra charge to the customer.

## 4. Business Rules

- BR-01 Fixed pricing: The price of a tier is fixed and includes labor and standard trip. Spare parts are excluded unless stated in the tier. Any extra charge must be a change order approved by the customer in the app.
- BR-02 Commission: Default 15 percent of the final job price, configurable by the Admin per category. Subscriptions use the plan's commission rate. Commission on a job price is calculated when the job is Closed (Section 5). A cancellation fee is paid to the technician as trip compensation; commission on it is calculated at the category rate when the Coordinator verifies the fee payment.
- BR-03 Warranty: Default 7 days for Basic, 14 days for Standard, and 30 days for Complex (editable by the Admin).
- BR-04 Cancellation and reschedule: Free cancellation or reschedule at least 24 hours before the slot. Within 24 hours, a configurable cancellation fee applies to both. A customer no-show incurs the trip fee. Fees are recorded as a payment on the job and paid to the assigned technician. If no technician is assigned yet (Requested, Awaiting Assignment, or Escalated), the cancellation fee is waived.
- BR-05 Technician strikes: Late cancellation or no-show adds one strike. Three strikes within 30 days suspends the technician pending Coordinator review.
- BR-06 Matching: Matching runs in two steps (see the worked examples in Section 4.1).
  - Hard filters: the skill matches the service, the job's barangay is in the technician's service areas, the slot is free, and the technician is Active. A technician who fails any filter is never offered the job.
  - Ranking score = 0.40 P + 0.30 R + 0.20 W + 0.10 A, where each input is a number from 0 to 1:
    - P, proximity: 1.0 if the job's barangay is the technician's home barangay; 0.5 if it is a neighbor of the home barangay (barangay_adjacency); 0 otherwise.
    - R, rating: (average stars - 1) / 4, so 1 star = 0 and 5 stars = 1. A technician with fewer than 3 ratings gets R = 0.5 (3 stars).
    - W, workload: 1 - (jobs this week / weekly cap), never below 0. Jobs this week = the technician's jobs in Assigned or a later active status with a slot in the same Monday-to-Sunday week (Asia/Manila) as the requested slot; cancelled jobs do not count. The weekly cap is set in app_settings (default 10).
    - A, acceptance rate: accepted offers / all offers (accepted, declined, or expired) in the last 30 days. A technician with fewer than 5 offers in that period gets A = 1.0. Reason: newly vetted technicians start with a fair chance at work during the pilot, while rating (R) still favors proven technicians.
  - Ties (equal score to 4 decimal places): higher R wins, then fewer jobs this week, then the earlier approval date.
  - The top three are offered in order. The weights are fixed in this SRS; changing them requires an SRS change. No demographic data is used (ETH-04).
- BR-07 Closing a job: Completed, then customer confirms (auto-confirm after 48 hours), then payment verified, then Closed. A job under dispute cannot be closed.
- BR-08 AI advisory: AI output never sets the price or blocks a booking.
- BR-09 Time: All timestamps are stored in UTC. All business rules use Asia/Manila time.

### 4.1 BR-06 Worked Examples

Weekly cap = 10. These rows are the expected results for the matching function's unit tests (FF-36).

| # | Technician | P | R | W | A | Score |
|---|---|---|---|---|---|---|
| 1 | Home barangay, 4.5 stars (20 ratings), 2 jobs this week, 90% acceptance | 1.0 | 0.875 | 0.8 | 0.9 | 0.9125 |
| 2 | Neighboring barangay, 5 stars (15 ratings), 0 jobs, 100% acceptance | 0.5 | 1.0 | 1.0 | 1.0 | 0.8000 |
| 3 | New: home barangay, no ratings, 0 jobs, no offers | 1.0 | 0.5 | 1.0 | 1.0 | 0.8500 |
| 4 | Home barangay, 5 stars (30 ratings), 12 jobs (over the cap), 80% acceptance | 1.0 | 1.0 | 0 | 0.8 | 0.7800 |
| 5 | Home barangay, 4 stars (10 ratings), 5 jobs, 80% acceptance | 1.0 | 0.75 | 0.5 | 0.8 | 0.8050 |
| 6 | Home barangay, 3 stars (12 ratings), 1 job, 60% acceptance | 1.0 | 0.5 | 0.9 | 0.6 | 0.7900 |
| 7 | Service area but not home or neighbor, 5 stars (8 ratings), 0 jobs, 100% acceptance | 0 | 1.0 | 1.0 | 1.0 | 0.6000 |

Expected ranking if all seven pass the hard filters: 1, 3, 5, 2, 6, 4, 7. Only 1, 3, and 5 receive offers.

Tie example: technicians X and Y both score 0.8050. X has R = 0.75 and Y has R = 0.6, so X is offered first. If R were also equal, the one with fewer jobs this week goes first, then the earlier approval date.

## 5. Job Lifecycle

| Status | Meaning | Changed by |
|---|---|---|
| Requested | Booking submitted, ticket created | Customer |
| Awaiting Assignment | Dispatch offers in progress | System |
| Escalated | Dispatch failed, needs manual assignment | System |
| Assigned | Technician accepted | Technician or Coordinator |
| En Route / Arrived | Technician on the way or on site | Technician |
| In Progress | Work started | Technician |
| Pending Change Approval | Extra charge awaiting customer | Technician, Customer |
| Completed | Work done, proof uploaded | Technician |
| Confirmed | Customer accepted the work | Customer or System |
| Closed | Payment verified | Coordinator |
| Cancelled | Cancelled under BR-04 | Customer, Coordinator |
| Disputed / Warranty | Claim open | Customer, Coordinator |

Every transition is stored in job_status_history with timestamp and actor.

```mermaid
stateDiagram-v2
    [*] --> Requested: Customer books
    Requested --> AwaitingAssignment: System starts dispatch
    AwaitingAssignment --> Assigned: Technician accepts
    AwaitingAssignment --> Escalated: All offers declined or expired
    Escalated --> Assigned: Coordinator assigns
    Assigned --> AwaitingAssignment: Reschedule, technician not free
    Assigned --> EnRoute: Technician
    EnRoute --> Arrived: Technician
    Arrived --> InProgress: Technician starts work
    Assigned --> AwaitingAssignment: Technician cancels or no-show, re-dispatch
    EnRoute --> AwaitingAssignment: Technician cancels or no-show, re-dispatch
    Arrived --> AwaitingAssignment: Technician cancels, re-dispatch
    InProgress --> AwaitingAssignment: Technician abandons job, re-dispatch
    InProgress --> PendingChangeApproval: Technician requests change order
    PendingChangeApproval --> InProgress: Customer approves or rejects
    InProgress --> Completed: Technician uploads proof
    Completed --> Confirmed: Customer confirms, or auto after 48 hours
    Completed --> Disputed: Customer disputes
    Confirmed --> Closed: Coordinator verifies payment. Commission calculated here
    Confirmed --> Disputed: Customer disputes before closing
    Disputed --> Confirmed: Coordinator resolves, work accepted
    Disputed --> InProgress: Coordinator orders rework
    Disputed --> Cancelled: Coordinator refunds
    Closed --> Warranty: Valid warranty claim (linked ticket)
    Warranty --> Closed: Linked ticket closed, or claim rejected with a note
    Escalated --> Cancelled
    Requested --> Cancelled
    AwaitingAssignment --> Cancelled
    Assigned --> Cancelled
    Cancelled --> [*]
    Closed --> [*]
```

Lifecycle rules (v1.1):

- Reschedule: the job keeps its technician if that technician is free at the new slot (the job stays Assigned). Otherwise the job returns to Awaiting Assignment and matching runs again. The reason is logged in job_status_history. A reschedule less than 24 hours before the original slot carries the same fee as a cancellation (BR-04).
- Rejected change order: the job returns to In Progress at the original price.
- Technician cancels or does not arrive (REQ-BKG-06): from Assigned, En Route, Arrived, or In Progress the job returns to Awaiting Assignment, matching runs again without that technician, and the customer is notified. No cancellation fee is charged to the customer. Every non-terminal status has an exit, so no job can stay stuck (REL-01).
- Dispute outcomes (REQ-COR-05): the Coordinator accepts the work (Confirmed), orders rework (In Progress, same or another technician, no extra charge), or refunds (Cancelled, no commission).
- Commission is calculated once, when the job moves to Closed, on the final price including approved change orders (REQ-PAY-02). Before Closed, technician earnings show the amount as Pending. While a job is Disputed it cannot close, so no commission is recorded. A warranty claim after Closed creates a linked ticket at no charge and does not change the original commission. Commission on a cancellation fee is recorded when the fee payment is verified (BR-02).
- The warranty period starts when the job is Confirmed (REQ-WAR-01).
- All times are stored in UTC and all business rules (slots, the 24-hour rule, the 48-hour auto-confirm, weeks for BR-06) are applied in Asia/Manila time (BR-09).

## 6. Data Requirements

The database shall be designed in 3NF with 34 tables, listed below. A new table requires an SRS change, and RLS must be enabled on it before it is merged (SEC-02).

| Group | Main Tables |
|---|---|
| Identity | profiles, user_roles, customers, technicians |
| Technician | technician_skills, technician_service_areas, availability_slots, technician_documents, strikes |
| Catalog | service_categories, services, service_tiers, service_areas, barangay_adjacency |
| Jobs | properties, jobs, job_status_history, job_photos, change_orders, dispatch_offers |
| AI | ai_assessments |
| Money | payments, commission_ledger, settlements |
| Quality | reviews, warranty_claims |
| Subscriptions | subscription_plans, subscriptions, subscription_visits, subscription_invoices |
| System | notifications, audit_log, app_settings, login_attempts |

Tables and columns added in v1.1:

| Table or column | Purpose | Needed by |
|---|---|---|
| barangay_adjacency (area_id, neighbor_area_id) | Which service areas (barangays) are neighbors. Each pair is stored in both directions. | BR-06 proximity |
| technicians.home_area_id | The technician's home barangay, used for proximity. Must be one of the technician's service areas. | BR-06 proximity |
| subscription_invoices | One invoice per subscription billing period, tagged Unpaid, Paid, or Overdue. | REQ-SUB-04 |
| login_attempts | Failed login attempts per email and IP address, for exponential backoff. Login goes through a server route that checks this table before calling Supabase Auth. The backoff applies to the email and IP pair making the attempts, so another person cannot lock a user out by guessing from a different address. | SEC-03 |

Where settings are stored:

- service_categories.commission_rate: the commission rate for the category; empty means the default applies (BR-02).
- app_settings: default commission rate (15 percent), cancellation fee, trip fee, weekly job cap for BR-06 (10), auto-confirm hours (48), and the AI kill switch (REQ-AI-07).

RLS summary: Customers read and write only their own properties, jobs, and payments. Technicians see only jobs assigned or offered to them and their own earnings. Coordinators read operational data and update job, payment, and claim status but cannot edit catalog prices. Admins manage catalog, settings, and accounts. The audit log is insert-only by triggers and read-only for Admin. login_attempts has RLS enabled with no client policies: only server code can read or write it. barangay_adjacency is readable by all signed-in users and editable only by the Admin. Storage buckets for photos and documents are private, with access policies matching the job.

## 7. Non-Functional Requirements

### 7.1 Security

- SEC-01: Credentials shall use Supabase Auth (bcrypt). No plaintext passwords.
- SEC-02: RLS shall be enabled on every table and tested for each role. Backend developers must enable RLS on each new table.
- SEC-03: Exponential backoff on repeated failed logins, tracked per email and IP address. Attempts from one address shall not lock the account for the user on another address.
- SEC-04: API endpoints, especially the AI route, shall be rate-limited.
- SEC-05: All database access shall use parameterized queries via the Supabase client, and all input shall be validated server-side.
- SEC-06: The Supabase service_role key and the AI provider key shall never be used in frontend code or in NEXT_PUBLIC_ variables. .env.local shall never be committed.
- SEC-07: Uploaded files shall be type- and size-checked, stored in private buckets, and served through short-lived signed URLs.

### 7.2 Performance and Deployment

- PER-01: Pages shall load in under 2.5 seconds on standard broadband.
- PER-02: Booking, job, and status queries shall resolve in under 500 milliseconds.
- PER-03: The AI assessment shall return in under 20 seconds or fall back.
- PER-04: The app shall deploy continuously to Vercel on merge to main. Merges from dev to main are done by the Project Manager only.

### 7.3 Usability and Reliability

- USE-01: The UI shall be mobile-first, because most customers and technicians will use phones.
- USE-02: The primary booking flow shall be completable in 5 steps or fewer.
- REL-01: The system shall handle expired or declined offers and technician cancellations without leaving a job stuck in a non-terminal state.
- REL-02: The scheduled jobs (offer expiry, auto-confirm, subscription visit creation) shall be idempotent.

### 7.4 Data Privacy and Ethics

- ETH-01: The system shall comply with the Data Privacy Act of 2012: customer addresses, phone numbers, and photos are visible only to the parties involved in a job.
- ETH-02: Data minimization: collect only data necessary for booking, dispatch, payment, and warranty.
- ETH-03: Customers shall give consent before photos are sent to the AI provider. Personal identifiers shall not be sent in the prompt.
- ETH-04: Technician matching shall be transparent and rule-based, with no hidden demographic factors.

## 8. Traceability to Sprints

| Sprint (Weeks) | Requirements Delivered |
|---|---|
| S0 (1-2) | Planning and design: SRS, wireframes, ERD, use case diagram, DFD, product backlog |
| S1 (3-4) | REQ-AUTH-01 to 03, REQ-ADM-01, 02, SEC-01, 02, 05, 06 |
| S2 (5-6) | REQ-ADM-03, 05, 07, REQ-CUS-01 to 04, SEC-03, 04 |
| S3 (7-8) | REQ-TEC-01 to 03, REQ-COR-01, 02, REQ-BKG-01 to 05, SEC-07 |
| S4 (9-10) | REQ-TEC-04, 05, REQ-CUS-05, 07, REQ-BKG-06, 07, REQ-NTF-01, 03 |
| S5 (11-12) | REQ-TEC-06, 07, REQ-CUS-06, 09, REQ-COR-03, 04, REQ-PAY-01 to 05 |
| S6 (13-14) | REQ-CUS-08, 10, REQ-COR-05, REQ-WAR-01, 02, REQ-AI-01 to 07, REQ-TEC-08 |
| S7 (15-16) | REQ-CUS-11, REQ-SUB-01 to 05, REQ-CUS-12, REQ-ADM-04, 06, REQ-COR-06, REQ-NTF-02, REQ-AUTH-04 |
| S8 (17-18) | User acceptance testing, bug fixes, documentation, final deployment |

## 9. Revision History

| Version | Date | Changes |
|---|---|---|
| 1.0 | December 3, 2026 | Approved baseline. |
| 1.1 | December 5, 2026 | Section 6: added barangay_adjacency, subscription_invoices, login_attempts, and technicians.home_area_id; table count corrected to 34; settings storage defined. Review fixes (PR #88): Arrived status, technician cancel/no-show and dispute transitions, no dead-end states; commission on cancellation fees at fee verification; fee waived before assignment; SEC-03 backoff per email and IP. BR-06: inputs, defaults, ties, and worked examples (Section 4.1) defined. BR-02, BR-04, BR-07, new BR-09: commission at Closed, cancellation and reschedule fees, timezone. Section 5: state diagram and lifecycle rules. REQ-PAY-02 and REQ-WAR-01 wording aligned. From v1.1, docs/srs.md is the source of truth; the original .docx in docs/source/ is the v1.0 baseline. |

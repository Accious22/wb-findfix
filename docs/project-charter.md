# System Requirements & Project Documentation

Project Title: FindFIX: Verified On-Demand Home and Tech Repair Concierge

Institution: Pamantasan ng Cabuyao (PnC) - BS Computer Science

Project Manager: [Name]

Back-End Developer: [Name]

Front-End Developer: [Name]

Support Developer (Full-Stack): [Name]

Project Duration: 18 Weeks, One Semester (Agile Scrum, nine 2-week sprints)

Tech Stack: Next.js, Tailwind CSS, Supabase (PostgreSQL), Vercel, AI Vision API

## Part 1: Project Charter

### 1. Executive Summary

This project delivers a web-based home and tech repair marketplace that connects homeowners, dorm tenants, landlords, and small offices with pre-vetted local technicians. Customers book standardized services at fixed upfront prices, technicians are matched and scheduled automatically, and every job is tracked digitally from request to completion with proof photos, ratings, and a service warranty. The platform earns through per-job commissions and recurring maintenance subscriptions. The system uses a decoupled Backend-as-a-Service (BaaS) architecture and is built progressively in two-week Agile sprints, starting from the UI and database foundation and adding features until the system is complete.

### 2. Project Objectives

- Provide Transparent Pricing: Offer fixed-rate service tiers so customers know the price before booking, with any extra charge subject to customer approval.
- Automate Technician Matching: Match each booking to an available, vetted technician using rule-based dispatch by skill, service area, availability, rating, and workload.
- Ensure Accountability: Track every job with a unique ticket, status history, proof photos, ratings, a service warranty, and an audit log.
- Digitize Payments and Commission: Let the Coordinator verify payments and compute per-job commission and technician settlements automatically.
- Support Recurring Maintenance: Allow landlords and small offices to subscribe to maintenance plans with automatically scheduled visits.
- Assist Service Assessment with AI: Suggest a service tier from uploaded photos as an advisory aid, without replacing human control or catalog pricing.

### 3. Project Scope

In-Scope:

- Development of the core modules: Customer Portal, Technician, Coordinator, Admin, Booking and Dispatch, Payments and Commission, Subscriptions, and AI Assist.
- Service catalog with fixed-price tiers and warranty periods, as covered in the SRS.
- Rule-based technician matching, dispatch offers, and escalation.
- Job lifecycle tracking, change orders, cancellations, ratings, and warranty claims.
- Database design normalized to the Third Normal Form (3NF).
- Role-Based Access Control (RBAC) with four roles: Customer, Technician, Coordinator, and Admin.
- Security protocols: Row Level Security, Brute-Force Protection, Rate Limiting, SQL Injection prevention (parameterized queries), and private file storage.
- Live pilot deployment in one city through Vercel.

Out-of-Scope:

- Integration with external payment gateways; payments are verified manually by the Coordinator in this phase.
- Major house construction, spare-parts e-commerce and delivery, and property insurance claims.
- Native mobile apps, live GPS tracking, in-app chat or calls, and SMS notifications.
- Hardware procurement.

### 4. Team Structure and Roles

- Project Manager / Systems Analyst / Scrum Master (1): Oversees the Agile timeline and the GitHub Project board, designs the system models (DFD, Use Case, and Activity Diagrams), writes the Project Plan, Test Plan, and ethical analysis, coordinates UAT, compiles the final documentation in parallel with development, and is the only person who merges dev into main for deployment.
- Frontend Lead (1): Develops UI/UX wireframes and builds responsive Next.js and Tailwind CSS screens for the customer portal and shared components, using mock data (lib/mock-data.ts) until the backend is connected.
- Backend / Database Lead (1): Owns the ERD and 3NF PostgreSQL schema, configures Supabase Authentication, implements Row Level Security policies, the dispatch and matching logic, payments and commission, scheduled jobs, and the audit log.
- Support Developer, Full-Stack (1): Builds the Technician, Coordinator, and Admin screens, connects the UI to live data, builds the AI route and notifications, and supports both the Frontend and Backend leads.

> Ownership note: The PM reviews the ERD for consistency with the system diagrams, but the Backend Lead owns the ERD and 3NF tables so the work is not duplicated.

### 5. Deliverable Ownership

| Deliverable | Owner | Support |
|---|---|---|
| Project Charter and SRS | Project Manager | All members (review) |
| Project Plan and Sprint Reports | Project Manager | - |
| GitHub Project Board and Sprint Backlog | Project Manager | All members |
| DFD, Use Case, and Activity Diagrams | Project Manager | Backend Lead (review) |
| UI/UX Wireframes | Frontend Lead | Project Manager (review) |
| ERD and 3NF Tables | Backend Lead | Project Manager (review) |
| Customer Portal and Booking UI | Frontend Lead | Support Developer |
| Technician, Coordinator, and Admin UI | Support Developer | Frontend Lead |
| Database, RLS, Dispatch, Payments, and Commission | Backend Lead | Support Developer |
| AI Assist and Notifications | Support Developer | Backend Lead |
| Software Testing Plan, Test Cases, and UAT Report | Project Manager | All developers (tests for own modules) |
| Ethical and Data Privacy Analysis | Project Manager | All members (input) |
| Prototype and Live Deployment | Backend Lead and Project Manager | Frontend Lead, Support Developer |
| User Manuals, Final Report, and Demo | Project Manager | All members |
| IEEE References, Verification Reports, Team Monitoring Sheet | Project Manager | All members (peer evaluation) |

### 6. Milestone Schedule

| Phase | Description | Target |
|---|---|---|
| Phase 1 (Prelim) | Planning and design (SRS, Project Plan, DFD, Use Case, ERD, wireframes); UI and database foundation; login, role dashboards, service catalog, and booking that creates a ticket. Sprints 0 to 2. | Week 6 |
| Phase 2 (Midterm) | Technician onboarding and vetting; rule-based dispatch; job lifecycle with proof photos and real-time tracking; test cases and test report. Sprints 3 and 4. Release R1. | Week 10 |
| Phase 3 (Pre-Final) | Change orders, payments, commission ledger, and settlement; ratings and warranty; AI photo pre-assessment and evaluation. Sprints 5 and 6. Release R2. | Week 14 |
| Phase 4 (Final) | Subscriptions, admin reports, audit log viewer, security hardening, and regression testing; feature freeze. Sprint 7. Release R3. | Week 16 |
| Phase 5 (Final Delivery) | User acceptance testing, bug fixes, live deployment to Vercel (dev merged into main by the PM), user manuals, final report compilation, verification reports, Team Monitoring Sheet, and defense. Sprint 8. | Week 18 |

Phase 5 submission checklist: Title Page, Table of Contents, Project Charter, SRS, Project Plan (Agile), System Modeling Diagrams, UI/UX Designs, Database Design, Software Testing Plan and UAT Report, Ethical and Data Privacy Analysis, Prototype Link and GitHub Repository, User Manuals, IEEE References, Verification Reports (Plagiarism and AI Detector), Team Monitoring Sheet.

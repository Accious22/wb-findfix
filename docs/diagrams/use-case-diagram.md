# FindFIX Use Case Diagram

**Issue:** FF-04 | **Source:** SRS v1.1 Sections 2 and 3 | **Version:** 1.0 (December 6, 2026)

The diagram uses Mermaid, which GitHub renders on this page. Actors (rectangles) are outside the system box; use cases (rounded boxes, the Mermaid stand-in for UML ovals) are inside it. Each use case lists the requirements it covers in the table below.

## Overview

Each actor's use cases are drawn in its own diagram below so each stays readable. This overview shows the system boundary and the use case groups.

```mermaid
flowchart LR
    Customer["Customer"]
    Technician["Technician"]
    Coordinator["Coordinator"]
    Admin["Admin"]
    Scheduler["Scheduler<br/>(system time)"]
    AI["AI Provider"]
    Email["Email Provider"]
    subgraph FindFIX["FindFIX System"]
        ACC["Account<br/>UC-01 to UC-04"]
        CUS["Booking and service<br/>UC-05 to UC-15"]
        TEC["Technician work<br/>UC-16 to UC-21"]
        OPS["Operations<br/>UC-22 to UC-27"]
        ADM["Administration<br/>UC-28 to UC-32"]
        SYS["Automatic<br/>UC-33 to UC-37"]
    end
    Customer --- ACC
    Customer --- CUS
    Technician --- ACC
    Technician --- TEC
    Coordinator --- ACC
    Coordinator --- OPS
    Admin --- ACC
    Admin --- ADM
    Scheduler --- SYS
    CUS --- AI
    SYS --- Email
```

## Customer

```mermaid
flowchart LR
    Customer["Customer<br/>(homeowner, tenant,<br/>landlord, office)"]
    AI["AI Provider"]
    subgraph FindFIX["FindFIX System"]
        UC01("UC-01 Register")
        UC02("UC-02 Log in")
        UC03("UC-03 Manage own profile")
        UC04("UC-04 Reset password")
        UC05("UC-05 Browse service catalog")
        UC06("UC-06 Book a service")
        UC07("UC-07 Get AI tier suggestion")
        UC08("UC-08 Track job")
        UC09("UC-09 Approve or reject change order")
        UC10("UC-10 Cancel or reschedule job")
        UC11("UC-11 Confirm completion and rate")
        UC12("UC-12 Submit payment")
        UC13("UC-13 File warranty claim or dispute")
        UC14("UC-14 Manage properties")
        UC15("UC-15 Subscribe to maintenance plan")
        UC33("UC-33 Match and dispatch technician")
    end
    Customer --- UC01
    Customer --- UC02
    Customer --- UC03
    Customer --- UC04
    Customer --- UC05
    Customer --- UC06
    Customer --- UC08
    Customer --- UC09
    Customer --- UC10
    Customer --- UC11
    Customer --- UC12
    Customer --- UC13
    Customer --- UC14
    Customer --- UC15
    UC07 -.->|«extend»| UC06
    UC06 -.->|«include»| UC33
    UC10 -.->|«include»| UC33
    UC07 --- AI
```

## Technician

```mermaid
flowchart LR
    Technician["Technician"]
    subgraph FindFIX["FindFIX System"]
        UC02("UC-02 Log in")
        UC03("UC-03 Manage own profile")
        UC16("UC-16 Apply as technician")
        UC17("UC-17 Set availability")
        UC18("UC-18 Accept or decline offer")
        UC19("UC-19 Update job status with photos")
        UC20("UC-20 Propose change order")
        UC21("UC-21 View jobs and earnings")
        UC37("UC-37 Send notifications")
    end
    Technician --- UC02
    Technician --- UC03
    Technician --- UC16
    Technician --- UC17
    Technician --- UC18
    Technician --- UC19
    Technician --- UC20
    Technician --- UC21
    UC18 -.->|«include»| UC37
    UC19 -.->|«include»| UC37
```

## Coordinator and Admin

```mermaid
flowchart LR
    Coordinator["Coordinator"]
    Admin["Admin"]
    subgraph FindFIX["FindFIX System"]
        UC02("UC-02 Log in")
        UC22("UC-22 Vet technicians")
        UC23("UC-23 Dispatch board and manual assignment")
        UC24("UC-24 Verify payments")
        UC25("UC-25 Run weekly settlement")
        UC26("UC-26 Resolve claims and disputes")
        UC27("UC-27 Tag subscription invoices")
        UC28("UC-28 Manage user accounts")
        UC29("UC-29 Manage catalog and prices")
        UC30("UC-30 Manage areas and plans")
        UC31("UC-31 Configure commission, fees, settings")
        UC32("UC-32 View dashboard and audit log")
    end
    Coordinator --- UC02
    Coordinator --- UC22
    Coordinator --- UC23
    Coordinator --- UC24
    Coordinator --- UC25
    Coordinator --- UC26
    Coordinator --- UC27
    Admin --- UC02
    Admin --- UC28
    Admin --- UC29
    Admin --- UC30
    Admin --- UC31
    Admin --- UC32
```

## Automatic (Scheduler and system)

```mermaid
flowchart LR
    Scheduler["Scheduler<br/>(system time)"]
    Email["Email Provider"]
    subgraph FindFIX["FindFIX System"]
        UC33("UC-33 Match and dispatch technician")
        UC34("UC-34 Expire offers and escalate")
        UC35("UC-35 Auto-confirm after 48 hours")
        UC36("UC-36 Generate subscription visits")
        UC37("UC-37 Send notifications")
    end
    Scheduler --- UC34
    Scheduler --- UC35
    Scheduler --- UC36
    UC34 -.->|«include»| UC33
    UC36 -.->|«include»| UC33
    UC33 -.->|«include»| UC37
    UC37 --- Email
```

**Notation:** a solid line links an actor to a use case it starts. `«include»` means the use case always runs the other one (booking always runs matching). `«extend»` means it optionally adds to it (the AI suggestion is optional during booking). Coordinator and Admin also log in and manage their profile (UC-02, UC-03); UC-03 is shown in the Customer and Technician diagrams and applies to all roles.

## Actors

| Actor | Type | Description |
|---|---|---|
| Customer | Primary | Homeowner, dorm tenant, landlord, or small office. Registers on their own. Landlords and offices can also subscribe to plans. |
| Technician | Primary | Vetted local technician. Applies, then is approved by the Coordinator. |
| Coordinator | Primary | Operations staff: vetting, dispatch, payments, settlements, claims. |
| Admin | Primary | Manages accounts, catalog, prices, settings, and reports. |
| Scheduler | Secondary (system) | Time-based triggers: offer expiry (15 min), auto-confirm (48 h), subscription visits. Runs on Vercel Cron or Supabase pg_cron (SRS 2.4). |
| AI Provider | Secondary (external) | LLM called from one server-side route for the advisory tier suggestion. |
| Email Provider | Secondary (external) | Free-tier transactional email for booking, assignment, completion, and password reset. |

## Use case list

| ID | Use case | Actor(s) | Requirements | Priority |
|---|---|---|---|---|
| UC-01 | Register | Customer | REQ-AUTH-01 | M |
| UC-02 | Log in (routed to own module) | All four roles | REQ-AUTH-01, 02, SEC-03 | M |
| UC-03 | Manage own profile | All four roles | REQ-AUTH-03 | M |
| UC-04 | Reset password | Customer (any role) | REQ-AUTH-04 | S |
| UC-05 | Browse service catalog | Customer | REQ-CUS-01 | M |
| UC-06 | Book a service (ticket, locked price) | Customer | REQ-CUS-02 to 04, REQ-BKG-01, USE-02 | M |
| UC-07 | Get AI tier suggestion | Customer, AI Provider | REQ-AI-01 to 07, BR-08, ETH-03 | S |
| UC-08 | Track job | Customer | REQ-CUS-05, REQ-BKG-07, REQ-NTF-03 | M |
| UC-09 | Approve or reject change order | Customer | REQ-CUS-06 | M |
| UC-10 | Cancel or reschedule job | Customer | REQ-CUS-07, BR-04 | M |
| UC-11 | Confirm completion and rate | Customer | REQ-CUS-08 | M |
| UC-12 | Submit payment | Customer | REQ-CUS-09, REQ-PAY-01 | M |
| UC-13 | File warranty claim or dispute | Customer | REQ-CUS-10, REQ-WAR-01 | M |
| UC-14 | Manage properties | Customer | REQ-CUS-11 | S |
| UC-15 | Subscribe to maintenance plan | Customer (landlord, office) | REQ-CUS-12, REQ-SUB-02, 05 | S |
| UC-16 | Apply as technician | Technician | REQ-TEC-01 | M |
| UC-17 | Set availability | Technician | REQ-TEC-02 | M |
| UC-18 | Accept or decline offer | Technician | REQ-TEC-03 | M |
| UC-19 | Update job status with photos | Technician | REQ-TEC-04, 05 | M |
| UC-20 | Propose change order | Technician | REQ-TEC-06 | M |
| UC-21 | View jobs, earnings, AI hint | Technician | REQ-TEC-07, 08 | M |
| UC-22 | Vet technicians | Coordinator | REQ-COR-01, 06 | M |
| UC-23 | Dispatch board and manual assignment | Coordinator | REQ-COR-02, REQ-BKG-04 | M |
| UC-24 | Verify payments (receipt) | Coordinator | REQ-COR-03, REQ-PAY-03, 05 | M |
| UC-25 | Run weekly settlement | Coordinator | REQ-COR-04 | M |
| UC-26 | Resolve claims and disputes | Coordinator | REQ-COR-05, REQ-WAR-02 | M |
| UC-27 | Tag subscription invoices | Coordinator | REQ-SUB-04 | S |
| UC-28 | Manage user accounts | Admin | REQ-ADM-01, 02 | M |
| UC-29 | Manage catalog and prices | Admin | REQ-ADM-03 | M |
| UC-30 | Manage areas and plans | Admin | REQ-ADM-07, REQ-SUB-01 | M |
| UC-31 | Configure commission, fees, settings | Admin | REQ-ADM-04, REQ-AI-07 | M |
| UC-32 | View dashboard and audit log | Admin | REQ-ADM-05, 06 | M |
| UC-33 | Match and dispatch technician | System | REQ-BKG-02, 03, 05, 06, BR-06 | M |
| UC-34 | Expire offers and escalate | Scheduler | REQ-BKG-03, 04 | M |
| UC-35 | Auto-confirm after 48 hours | Scheduler | BR-07 | M |
| UC-36 | Generate subscription visits | Scheduler | REQ-SUB-03 | S |
| UC-37 | Send notifications | System, Email Provider | REQ-NTF-01, 02 | M |

## Main use case descriptions

### UC-06 Book a service
- **Actor:** Customer. **Precondition:** logged in.
- **Main flow:** 1. Choose service and tier. 2. Choose property or address. 3. Optionally attach photos for an AI suggestion (UC-07). 4. Choose date and an available slot. 5. Review the summary with the locked price and submit. The system creates a ticket `FIX-YYYY-NNNNNN` and starts matching (UC-33).
- **Alternative:** no available slot on the chosen date: the system shows the next available dates.
- **Postcondition:** job in Requested, then Awaiting Assignment.

### UC-33 Match and dispatch technician
- **Actor:** System (started by UC-06, UC-10, UC-36, or a technician cancellation).
- **Main flow:** 1. Apply the hard filters (skill, area, free slot, Active). 2. Rank by BR-06. 3. Offer to the top technician for 15 minutes. 4. On accept, assign and notify the customer.
- **Alternative:** declined or expired: offer to the next. After three failed offers: Escalated, shown on the Coordinator dispatch board (UC-23, UC-34).

### UC-24 Verify payments
- **Actor:** Coordinator. **Precondition:** customer submitted payment (UC-12) for a Confirmed job.
- **Main flow:** 1. Open the payment, check the method, reference number, or proof. 2. Tag Verified. The job moves to Closed, commission is recorded (REQ-PAY-02), and a receipt is generated.
- **Alternative:** Rejected with a reason; the customer is notified and can resubmit.

# FindFIX Data Flow Diagrams (DFD)

**Issue:** FF-04 | **Source:** SRS v1.1 Sections 2, 3, 5, and 6 | **Version:** 1.0 (December 6, 2026)

Notation (Yourdon/DeMarco style, drawn in Mermaid so GitHub renders it):

| Symbol | Meaning |
|---|---|
| Rectangle | External entity (outside the system) |
| Rounded box with a number | Process |
| Cylinder labelled D*n* | Data store (maps to the tables in SRS Section 6) |
| Arrow with a label | Data flow |

## Level 0: Context diagram

The whole system is one process. Only data that crosses the system boundary is shown.

```mermaid
flowchart LR
    C[Customer]
    T[Technician]
    K[Coordinator]
    A[Admin]
    AI[AI Provider]
    E[Email Provider]

    P0(("0<br/>FindFIX<br/>System"))

    C -- "registration, login, booking request,<br/>photos, change-order decision, cancellation,<br/>payment details, rating, warranty claim" --> P0
    P0 -- "catalog and prices, available slots, ticket,<br/>job status, change-order request,<br/>receipt, notifications" --> C

    T -- "application and documents, availability,<br/>offer accept or decline, status updates,<br/>job photos, change-order proposal" --> P0
    P0 -- "dispatch offers, job details and AI hint,<br/>earnings and settlements" --> T

    K -- "vetting decision, manual assignment,<br/>payment verification, settlement run,<br/>claim resolution, invoice tags" --> P0
    P0 -- "applications, dispatch board,<br/>submitted payments, claims, invoices" --> K

    A -- "user accounts, catalog and prices,<br/>areas and plans, commission and settings" --> P0
    P0 -- "dashboard reports, audit log" --> A

    P0 -- "photos and description (no personal data)" --> AI
    AI -- "suggested tier, confidence, safety flag" --> P0
    P0 -- "booking, assignment, completion,<br/>password reset emails" --> E
```

## Level 1: Booking, dispatch, and payment

Level 1 opens process 0 for the three core flows named in FF-04. Supporting processes (accounts, catalog administration, warranty, subscriptions, reports) appear only where they feed these flows.

```mermaid
flowchart TB
    C[Customer]
    T[Technician]
    K[Coordinator]
    A[Admin]
    AI[AI Provider]
    E[Email Provider]

    P1("1.0<br/>Book Service")
    P2("2.0<br/>Match and<br/>Dispatch")
    P3("3.0<br/>Perform Job")
    P4("4.0<br/>Process Payment<br/>and Commission")
    P5("5.0<br/>Notify")

    D1[("D1 Accounts<br/>profiles, user_roles, customers")]
    D2[("D2 Catalog<br/>service_categories, services,<br/>service_tiers, service_areas,<br/>barangay_adjacency")]
    D3[("D3 Technicians<br/>technicians, skills, service areas,<br/>availability_slots, strikes")]
    D4[("D4 Jobs<br/>properties, jobs, job_status_history,<br/>job_photos, change_orders")]
    D5[("D5 Dispatch Offers<br/>dispatch_offers")]
    D6[("D6 Money<br/>payments, commission_ledger,<br/>settlements")]
    D7[("D7 AI Assessments<br/>ai_assessments")]
    D8[("D8 System<br/>notifications, audit_log,<br/>app_settings")]

    %% 1.0 Book Service
    C -- "service, tier, property, slot, photos" --> P1
    D2 -- "services, tiers, prices" --> P1
    D3 -- "available slots" --> P1
    P1 -- "photos, description" --> AI
    AI -- "suggested tier, safety flag" --> P1
    P1 -- "assessment record" --> D7
    P1 -- "new job, ticket, locked price" --> D4
    P1 -- "ticket and booking summary" --> C
    P1 -- "job to dispatch" --> P2

    %% 2.0 Match and Dispatch
    D3 -- "eligible technicians, workload, ratings" --> P2
    D2 -- "barangay neighbors" --> P2
    D8 -- "weekly cap, offer window" --> P2
    P2 -- "offer with expiry" --> D5
    P2 -- "dispatch offer" --> T
    T -- "accept or decline" --> P2
    P2 -- "assigned technician, status Assigned" --> D4
    P2 -- "escalated job" --> K
    K -- "manual assignment" --> P2

    %% 3.0 Perform Job
    T -- "status updates, before and after photos,<br/>change-order proposal" --> P3
    P3 -- "status history, photos, change orders" --> D4
    P3 -- "change-order request" --> C
    C -- "approve or reject, confirm, rating" --> P3
    P3 -- "technician cancelled: re-dispatch" --> P2

    %% 4.0 Process Payment and Commission
    C -- "method, reference number, proof" --> P4
    D4 -- "confirmed job, final price" --> P4
    P4 -- "submitted payment" --> K
    K -- "verified or rejected, settlement run" --> P4
    D8 -- "commission rates, fees" --> P4
    P4 -- "payment, commission entry, settlement" --> D6
    P4 -- "status Closed" --> D4
    P4 -- "receipt" --> C
    P4 -- "earnings, settlement status" --> T
    P4 -- "audit entry" --> D8

    %% 5.0 Notify
    P2 -- "event" --> P5
    P3 -- "event" --> P5
    P4 -- "event" --> P5
    P5 -- "in-app notification" --> D8
    P5 -- "email" --> E

    %% Admin maintains reference data
    A -- "catalog, prices, areas" --> D2
    A -- "commission, fees, settings" --> D8
    D1 -- "customer and technician identity" --> P1
```

The arrow from Admin straight to D2 and D8 is shorthand for the administration processes (SRS 3.5), which are outside the scope of this level 1 diagram.

## Process descriptions

| No. | Process | Input | Output | Rules | Requirements |
|---|---|---|---|---|---|
| 1.0 | Book Service | Service, tier, property, slot, optional photos | Job with ticket `FIX-YYYY-NNNNNN` and locked price | Only slots with an eligible technician; AI result is advisory (BR-08); price locked at booking | REQ-CUS-02 to 04, REQ-BKG-01, REQ-AI-01 to 06 |
| 2.0 | Match and Dispatch | Job to dispatch | Offer, then Assigned job or Escalated job | Hard filters and score (BR-06); 15-minute offers, three tries then escalate; no double booking | REQ-BKG-02 to 06, REQ-COR-02 |
| 3.0 | Perform Job | Status updates, photos, change orders | Status history; Completed and Confirmed job | Photos required to complete; extra charges only through approved change orders (BR-01); auto-confirm after 48 hours (BR-07) | REQ-TEC-04 to 06, REQ-CUS-06, 08 |
| 4.0 | Process Payment and Commission | Payment details, Coordinator verification | Closed job, commission entry, receipt, settlement | Close only after confirmation and verified payment; commission at Closed on the snapshot price (BR-02, REQ-PAY-04) | REQ-CUS-09, REQ-PAY-01 to 05, REQ-COR-03, 04 |
| 5.0 | Notify | Events from 2.0, 3.0, 4.0 | In-app notifications, emails | Real time with polling fallback | REQ-NTF-01 to 03 |

## Data store mapping

| Store | Tables (SRS Section 6) | Written by | Read by |
|---|---|---|---|
| D1 Accounts | profiles, user_roles, customers | Registration, Admin | 1.0 |
| D2 Catalog | service_categories, services, service_tiers, service_areas, barangay_adjacency | Admin | 1.0, 2.0 |
| D3 Technicians | technicians, technician_skills, technician_service_areas, availability_slots, strikes | Technician, Coordinator | 1.0, 2.0 |
| D4 Jobs | properties, jobs, job_status_history, job_photos, change_orders | 1.0, 2.0, 3.0, 4.0 | 3.0, 4.0 |
| D5 Dispatch Offers | dispatch_offers | 2.0 | 2.0 |
| D6 Money | payments, commission_ledger, settlements | 4.0 | 4.0, Technician earnings |
| D7 AI Assessments | ai_assessments | 1.0 | Technician job view, audit |
| D8 System | notifications, audit_log, app_settings | 4.0, 5.0, Admin | 2.0, 4.0 |

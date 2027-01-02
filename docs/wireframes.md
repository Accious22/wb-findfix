# FindFIX core screen wireframes (FF-05)

Figma file: https://www.figma.com/design/G5FJ1z8VyJM1kSYPh2YfHm

Each screen has a mobile (360 px) and a desktop (1440 px) frame.

| # | Screen | Role |
|---|--------|------|
| 1 | Login | All |
| 2 | Register | Customer, Technician |
| 3 | Catalog | Customer |
| 4 | Booking wizard | Customer |
| 5 | Customer job list | Customer |
| 6 | Technician offer inbox | Technician |
| 7 | Coordinator dispatch board | Coordinator |
| 8 | Admin catalog | Admin |

References: REQ-CUS-01, REQ-CUS-02, REQ-TEC-03, REQ-COR-02, REQ-ADM-03

## Remaining screens (FF-29)

Low-fidelity text wireframes for the screens not yet in the Figma file, one per SRS requirement that needs a screen. They fix the content, order, and main actions of each screen; the Figma frames (mobile 360 px and desktop 1440 px) follow the same layout and are added to the file by the FE Lead. Screens built since FF-05 are listed with their route, because the running app is now their reference.

Shared layout for every signed-in screen (FF-10): top bar with the logo, page title, and user menu; role navigation (bottom bar on mobile, side list on desktop); page content in one column on mobile and up to three columns on desktop. Every action button is at least 44 px tall, and every status change is announced (`role="status"`).

### Built since FF-05
| # | Screen | Role | Route | Requirement |
|---|---|---|---|---|
| 9 | Service detail with tiers | Customer | `/customer/services/[id]` | REQ-CUS-01 |
| 10 | Booking detail with status history | Customer | `/customer/jobs/[id]` | REQ-CUS-04, REQ-CUS-05 (partial) |
| 11 | Profile | All | `/profile` | REQ-AUTH-03 |
| 12 | Admin user management | Admin | `/admin/users` | REQ-ADM-01, REQ-ADM-02 |
| 13 | Admin service areas and neighbors | Admin | `/admin/areas` | REQ-ADM-07 |

### To build (Sprints 3 to 7)
| # | Screen | Role | Requirement | Sprint |
|---|---|---|---|---|
| 14 | Technician application | Technician | REQ-TEC-01 | 3 |
| 15 | Weekly availability and blocked dates | Technician | REQ-TEC-02 | 3 |
| 16 | Application review | Coordinator | REQ-COR-01 | 3 |
| 17 | Job tracker | Customer | REQ-CUS-05, REQ-NTF-03 | 4 |
| 18 | Technician job view and status update | Technician | REQ-TEC-04, REQ-TEC-05, REQ-TEC-08 | 4 |
| 19 | Change order: propose and approve | Technician, Customer | REQ-TEC-06, REQ-CUS-06 | 4 |
| 20 | Cancel and reschedule | Customer | REQ-CUS-07 | 4 |
| 21 | Notifications | All | REQ-NTF-01 | 4 |
| 22 | Confirm completion and rate | Customer | REQ-CUS-08 | 5 |
| 23 | Payment submission and receipt | Customer | REQ-CUS-09, REQ-PAY-05 | 5 |
| 24 | Payment verification and weekly settlement | Coordinator | REQ-COR-03, REQ-COR-04 | 5 |
| 25 | Technician earnings | Technician | REQ-TEC-07 | 5 |
| 26 | Warranty claim and claim review | Customer, Coordinator | REQ-CUS-10, REQ-COR-05 | 6 |
| 27 | AI photo assessment in booking | Customer | REQ-AI-01 to REQ-AI-05 | 6 |
| 28 | Admin settings, audit log, and dashboard | Admin | REQ-ADM-04, REQ-ADM-05, REQ-ADM-06 | 6-7 |
| 29 | Properties and subscription plans | Customer (landlord, office) | REQ-CUS-11, REQ-CUS-12, REQ-SUB-01 to 05 | 7 |

### Wireframes
**14. Technician application.** Steps: (1) personal details: name, phone, barangay; (2) skills: one checkbox per service category, years of experience; (3) service areas: barangay checklist; (4) uploads: government ID and certificates (JPG, PNG, PDF), each with a preview and remove button; (5) review and submit. After submitting: "Application received", with status Pending, Approved, or Rejected and the Coordinator's note.

**15. Availability.** A week grid (Mon to Sun rows, 08:00 to 17:00 columns) where the technician taps to add or remove working windows. Below it: a calendar to block specific dates, with the list of blocked dates and a remove button each. Save button; booked jobs shown greyed so they are not blocked by mistake.

**16. Application review.** A list of pending applications (name, skills, barangays, submitted date). Detail panel: documents with a viewer, skills, areas. Actions: Approve (sets the technician Active), Reject with a required reason. Filter: Pending, Approved, Rejected.

**17. Job tracker.** Header: ticket, service and tier, price. A vertical timeline of the status history (Requested, Assigned, En Route, Arrived, In Progress, Completed) with times. Technician card: name, photo, rating. Schedule and estimated arrival window (REQ-BKG-07). Updates live; a "Last updated" time shows when it falls back to polling.

**18. Technician job view.** Job card: customer first name, address and barangay, slot, tier with inclusions. AI pre-assessment shown as a hint, never a diagnosis (REQ-TEC-08). One large button for the next status (En Route, Arrived, Start, Complete). Complete asks for before and after photos first (REQ-TEC-05). Button to propose a change order.

**19. Change order.** Technician form: reason, added amount, optional photo, send. Customer view: the reason, photo, amount, new total, and Approve or Reject; work on the extra stops until approved (REQ-CUS-06).

**20. Cancel and reschedule.** From the booking detail: Cancel shows the fee under BR-04 before confirming, with a reason list. Reschedule reuses the wizard's date and time step for the same address, then shows the old and new slot to confirm.

**21. Notifications.** A bell with an unread count in the top bar. The list shows the event, the ticket, and the time; tapping opens the job. Mark one or all as read.

**22. Confirm completion and rate.** Shows the after photos and the final amount. Confirm button, then 1 to 5 stars and an optional comment. A "Something is wrong" link opens a dispute instead.

**23. Payment.** Choose Cash, GCash, or Bank Transfer; for GCash and bank, a reference number and a proof image. After submitting: status Submitted, Verified, or Rejected. Verified payments have a printable receipt (REQ-PAY-05).

**24. Payment verification and settlement.** Coordinator list of submitted payments with the proof image and Verify or Reject (reason). Settlement tab: verified jobs for the week grouped by technician, with gross, commission, and net, and a "Mark paid" button per technician.

**25. Technician earnings.** Totals for the week and month: gross, commission deducted, net, settlement status. A list of jobs with the same columns and the rating received.

**26. Warranty claim.** Customer: on a job within its warranty, a form with the problem, photos, and submit; then the claim status. Coordinator: a claims list; detail with the original job, photos, and actions: assign a rework technician, or close with a reason.

**27. AI photo assessment.** In the booking wizard's first step: add up to 3 photos and a short description, then "Get a suggestion". The result shows the suggested tier with a "suggestion, not a diagnosis" label, and buttons to accept or choose another tier. A safety flag shows safety advice and marks the job Urgent. If the AI fails or times out, the normal tier choice stays.

**28. Admin settings, audit log, and dashboard.** Settings: default commission and cancellation fees, with the AI kill switch and daily AI limit. Audit log: a read-only table (time, actor, action, record, old and new value) with filters. Dashboard: jobs by status, revenue, commission earned, average rating, repeat customers.

**29. Properties and subscriptions.** Customer: a list of saved properties with booking history per property; add, rename, or remove. Plans: the plan list (visits, price), subscribe a property, and the subscription with its next visit, invoices, and pause or cancel.

References: REQ-TEC-01 to 08, REQ-COR-01 to 05, REQ-CUS-05 to 12, REQ-PAY-05, REQ-AI-01 to 05, REQ-ADM-04 to 06, REQ-SUB-01 to 05, REQ-NTF-01, REQ-NTF-03, BR-04

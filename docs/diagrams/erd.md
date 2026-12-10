# FindFIX Entity Relationship Diagram (ERD) v1

**Issue:** FF-06 | **Source:** SRS v1.1 Sections 3 to 6 | **Version:** 1.0 (December 11, 2026)

The ERD covers all 34 tables in SRS Section 6, including the v1.1 additions: `barangay_adjacency`, `subscription_invoices`, `login_attempts`, and `technicians.home_area_id`. It is drawn in Mermaid so GitHub renders it. The FF-14 schema migrations are written from this document.

Notation:

| Mark | Meaning |
|---|---|
| `PK` | Primary key |
| `FK` | Foreign key |
| `UK` | Unique |
| `\|\|--o{` | One to zero or more |
| `\|\|--\|{` | One to one or more |
| `\|o--o{` | Zero or one to zero or more (optional foreign key) |
| `\|\|--o\|` | One to zero or one |

Conventions:

- Primary keys are `uuid` (`gen_random_uuid()`), except where the key is another table's key (`profile_id`) or a pair of foreign keys (link tables).
- Status and type columns use Postgres enums, listed in [Enums](#enums).
- Times are `timestamptz` in UTC; business rules use Asia/Manila time (BR-09). `scheduled_date` and slot times are Manila local values.
- Money is `numeric(10,2)` in pesos. Rates are `numeric(5,4)` fractions (0.15 = 15 percent).
- Every table has RLS enabled (SEC-02). The RLS summary is in SRS Section 6.
- Files (photos, documents, payment proof) live in private Supabase Storage buckets; tables store only the object path.

## Overview: all 34 tables

Relationships only. Columns are in the group diagrams below.

```mermaid
erDiagram
    profiles ||--|| user_roles : has
    profiles ||--o| customers : "is a"
    profiles ||--o| technicians : "is a"
    service_areas |o--o{ profiles : "lives in"
    service_areas ||--o{ technicians : "home area"

    technicians ||--o{ technician_skills : has
    service_categories ||--o{ technician_skills : "skill in"
    technicians ||--|{ technician_service_areas : serves
    service_areas ||--o{ technician_service_areas : "served by"
    technicians ||--o{ availability_slots : sets
    technicians ||--o{ technician_documents : uploads
    technicians ||--o{ strikes : receives

    service_categories ||--o{ services : groups
    services ||--|{ service_tiers : "priced as"
    service_areas ||--o{ barangay_adjacency : "neighbors of"

    customers ||--o{ properties : owns
    service_areas ||--o{ properties : "located in"
    customers ||--o{ jobs : books
    properties ||--o{ jobs : "work at"
    service_tiers ||--o{ jobs : "booked as"
    technicians |o--o{ jobs : "assigned to"
    jobs ||--o{ job_status_history : logs
    jobs ||--o{ job_photos : has
    jobs ||--o{ change_orders : has
    jobs ||--o{ dispatch_offers : "offered via"
    technicians ||--o{ dispatch_offers : receives
    jobs |o--o{ strikes : "caused"

    profiles ||--o{ ai_assessments : requests
    jobs |o--o{ ai_assessments : "assessed by"

    jobs ||--o{ payments : "paid by"
    jobs ||--o{ commission_ledger : earns
    payments |o--o| commission_ledger : "fee commission"
    technicians ||--o{ settlements : "settled in"
    settlements |o--o{ commission_ledger : groups

    jobs ||--o| reviews : "rated by"
    jobs ||--o{ warranty_claims : "claimed on"
    jobs |o--o| warranty_claims : "linked ticket"

    service_tiers ||--o{ subscription_plans : includes
    subscription_plans ||--o{ subscriptions : "subscribed as"
    properties ||--o{ subscriptions : covers
    subscriptions ||--o{ subscription_visits : schedules
    jobs |o--o| subscription_visits : "fulfils"
    subscriptions ||--o{ subscription_invoices : bills

    profiles ||--o{ notifications : receives
    profiles |o--o{ audit_log : "acted in"
    profiles |o--o{ app_settings : "last updated"
```

`login_attempts` has no relationships on purpose: it stores the email as typed, including emails with no account (SEC-03).

## Identity (4 tables)

```mermaid
erDiagram
    profiles {
        uuid id PK, FK "auth.users.id"
        text full_name "1 to 120 chars"
        text email
        text phone "nullable, +639XXXXXXXXX"
        uuid area_id FK "nullable, service_areas.id"
        boolean is_active "REQ-ADM-01"
        timestamptz created_at
        timestamptz updated_at
    }
    user_roles {
        uuid user_id PK, FK "profiles.id"
        app_role role "default customer"
        uuid assigned_by FK "nullable, profiles.id"
        timestamptz assigned_at
    }
    customers {
        uuid profile_id PK, FK "profiles.id"
        customer_type customer_type
        timestamptz created_at
    }
    technicians {
        uuid profile_id PK, FK "profiles.id"
        technician_status status "default pending"
        uuid home_area_id FK "service_areas.id, BR-06"
        int experience_years ">= 0"
        text bio "nullable"
        uuid approved_by FK "nullable, profiles.id"
        timestamptz approved_at "nullable, BR-06 tie-break"
        timestamptz created_at
    }
    profiles ||--|| user_roles : has
    profiles ||--o| customers : "is a"
    profiles ||--o| technicians : "is a"
    service_areas |o--o{ profiles : "lives in"
    service_areas ||--o{ technicians : "home area"
```

- `profiles` and `user_roles` already exist (FF-15, `supabase/migrations/0001_identity_profiles_and_roles.sql`). The foreign key `profiles.area_id` to `service_areas` is added in the FF-14 catalog migration.
- One role per user: `user_roles.user_id` is the primary key (REQ-ADM-02). Only `handle_new_user()` and `assign_role()` write it.
- `technicians.home_area_id` must be one of the technician's service areas. Enforced by a composite foreign key `(profile_id, home_area_id)` to `technician_service_areas (technician_id, area_id)`, deferrable so the application and its areas can be saved in one transaction.

## Technician (5 tables)

```mermaid
erDiagram
    technician_skills {
        uuid technician_id PK, FK "technicians.profile_id"
        uuid category_id PK, FK "service_categories.id"
    }
    technician_service_areas {
        uuid technician_id PK, FK "technicians.profile_id"
        uuid area_id PK, FK "service_areas.id"
    }
    availability_slots {
        uuid id PK
        uuid technician_id FK "technicians.profile_id"
        smallint day_of_week "nullable, 0 Sunday to 6 Saturday"
        date specific_date "nullable"
        time start_time
        time end_time "after start_time"
        boolean is_blocked "true blocks the date"
    }
    technician_documents {
        uuid id PK
        uuid technician_id FK "technicians.profile_id"
        document_type doc_type
        text storage_path UK "private bucket"
        uuid reviewed_by FK "nullable, profiles.id"
        timestamptz reviewed_at "nullable"
        timestamptz uploaded_at
    }
    strikes {
        uuid id PK
        uuid technician_id FK "technicians.profile_id"
        uuid job_id FK "nullable, jobs.id"
        strike_reason reason
        uuid recorded_by FK "nullable, profiles.id"
        timestamptz created_at
    }
    technicians ||--o{ technician_skills : has
    service_categories ||--o{ technician_skills : "skill in"
    technicians ||--|{ technician_service_areas : serves
    service_areas ||--o{ technician_service_areas : "served by"
    technicians ||--o{ availability_slots : sets
    technicians ||--o{ technician_documents : uploads
    technicians ||--o{ strikes : receives
    jobs |o--o{ strikes : caused
```

- `availability_slots` holds both weekly availability (`day_of_week` set) and date-specific rows (`specific_date` set), never both (check constraint). A date row with `is_blocked = true` blocks that date (REQ-TEC-02).
- Three strikes within 30 days suspends the technician (BR-05, REQ-COR-06). The count is a query on `strikes`, not a stored column.

## Catalog (5 tables)

```mermaid
erDiagram
    service_areas {
        uuid id PK
        text name UK "with city"
        text city UK "with name"
        boolean is_active
    }
    barangay_adjacency {
        uuid area_id PK, FK "service_areas.id"
        uuid neighbor_area_id PK, FK "service_areas.id"
    }
    service_categories {
        uuid id PK
        text name UK
        text description
        numeric commission_rate "nullable, null uses default, BR-02"
        boolean is_active
    }
    services {
        uuid id PK
        uuid category_id FK "service_categories.id"
        text name UK "with category_id"
        text description
        boolean is_active
    }
    service_tiers {
        uuid id PK
        uuid service_id FK "services.id"
        tier_level level UK "with service_id"
        numeric price "> 0, BR-01"
        text_array inclusions
        text_array exclusions
        int warranty_days "BR-03 defaults 7, 14, 30"
    }
    service_areas ||--o{ barangay_adjacency : "area"
    service_areas ||--o{ barangay_adjacency : "neighbor"
    service_categories ||--o{ services : groups
    services ||--|{ service_tiers : "priced as"
```

- `barangay_adjacency` stores each pair in both directions, with a check `area_id <> neighbor_area_id` (BR-06 proximity).
- A service has at most three tiers, one per level: unique `(service_id, level)` (BR-03).
- Price changes create an `audit_log` row (REQ-ADM-05). Past jobs keep their own snapshot (see Jobs).

## Jobs (6 tables)

```mermaid
erDiagram
    properties {
        uuid id PK
        uuid customer_id FK "customers.profile_id"
        text label "Home, Unit 2B"
        text address_line
        uuid area_id FK "service_areas.id"
        timestamptz created_at
    }
    jobs {
        uuid id PK
        text ticket UK "FIX-YYYY-NNNNNN, REQ-CUS-04"
        uuid customer_id FK "customers.profile_id"
        uuid property_id FK "properties.id"
        uuid service_tier_id FK "service_tiers.id"
        uuid technician_id FK "nullable, technicians.profile_id"
        job_status status
        date scheduled_date "Manila date"
        time slot_start "Manila time"
        time slot_end
        numeric price_snapshot "locked at booking, REQ-CUS-03"
        numeric commission_rate_snapshot "REQ-PAY-04"
        timestamptz warranty_expires_at "nullable, set at Confirmed"
        boolean is_urgent "AI safety flag, REQ-AI-05"
        boolean needs_review "AI fallback, REQ-AI-04"
        text description "nullable"
        timestamptz created_at
        timestamptz updated_at
    }
    job_status_history {
        uuid id PK
        uuid job_id FK "jobs.id"
        job_status from_status "nullable on create"
        job_status to_status
        uuid actor_id FK "nullable, null is System"
        text note "nullable, reason"
        timestamptz created_at
    }
    job_photos {
        uuid id PK
        uuid job_id FK "jobs.id"
        uuid uploaded_by FK "profiles.id"
        photo_kind kind "booking, before, after"
        text storage_path UK "private bucket"
        timestamptz created_at
    }
    change_orders {
        uuid id PK
        uuid job_id FK "jobs.id"
        uuid proposed_by FK "technicians.profile_id"
        text reason
        numeric amount "> 0"
        text photo_path "nullable"
        change_order_status status
        timestamptz decided_at "nullable"
        timestamptz created_at
    }
    dispatch_offers {
        uuid id PK
        uuid job_id FK "jobs.id"
        uuid technician_id FK "technicians.profile_id"
        smallint attempt "1 to 3, REQ-BKG-04"
        numeric score "BR-06, 4 decimals"
        offer_status status
        timestamptz offered_at
        timestamptz expires_at "offered_at plus window"
        timestamptz responded_at "nullable"
    }
    customers ||--o{ properties : owns
    service_areas ||--o{ properties : "located in"
    customers ||--o{ jobs : books
    properties ||--o{ jobs : "work at"
    service_tiers ||--o{ jobs : "booked as"
    technicians |o--o{ jobs : "assigned to"
    jobs ||--o{ job_status_history : logs
    profiles |o--o{ job_status_history : "changed by"
    jobs ||--o{ job_photos : has
    profiles ||--o{ job_photos : uploads
    jobs ||--o{ change_orders : has
    technicians ||--o{ change_orders : proposes
    jobs ||--o{ dispatch_offers : "offered via"
    technicians ||--o{ dispatch_offers : receives
```

- Every status change inserts a `job_status_history` row with time and actor (SRS Section 5).
- No double booking (REQ-BKG-05): an exclusion constraint on `jobs` blocks two active jobs for one technician with overlapping `(scheduled_date, slot_start, slot_end)`. Cancelled and Closed jobs are excluded. Needs the `btree_gist` extension (FF-14).
- Completing a job requires at least one `before` and one `after` photo (REQ-TEC-05). This is checked by the status-change function, not by a column.
- The final price is `price_snapshot` plus approved `change_orders.amount`. It is computed, not stored (see 3NF check).
- A job is offered to one technician at a time; unique `(job_id, technician_id)` stops repeat offers to the same technician for one dispatch round.

## AI (1 table)

```mermaid
erDiagram
    ai_assessments {
        uuid id PK
        uuid requested_by FK "profiles.id"
        uuid job_id FK "nullable, set when booked"
        text description
        text input_ref "storage folder of the photos"
        uuid suspected_category_id FK "nullable"
        text likely_issue "nullable"
        tier_level suggested_tier "nullable"
        numeric confidence "nullable, 0 to 1"
        boolean safety_flag
        jsonb follow_up_questions "nullable"
        ai_outcome outcome "accepted, overridden, failed"
        text model "provider model name"
        timestamptz created_at
    }
    profiles ||--o{ ai_assessments : requests
    jobs |o--o{ ai_assessments : "assessed by"
    service_categories |o--o{ ai_assessments : suspected
```

- An assessment can exist before a job does; `job_id` is set when the booking is submitted. Abandoned assessments keep `job_id` empty.
- The daily limit (REQ-AI-07, default 5) is a count of the user's rows for the Manila day. The kill switch is in `app_settings`.
- No personal data is sent to the provider (ETH-03); `description` is the customer's own problem text.

## Money (3 tables)

```mermaid
erDiagram
    payments {
        uuid id PK
        uuid job_id FK "jobs.id"
        payment_kind kind "job, cancellation_fee, no_show_fee"
        payment_method method "cash, gcash, bank_transfer"
        numeric amount "> 0"
        text reference_no "nullable"
        text proof_path "nullable, private bucket"
        payment_status status "submitted, verified, rejected"
        text rejection_reason "nullable"
        uuid verified_by FK "nullable, profiles.id"
        timestamptz verified_at "nullable"
        text receipt_no UK "nullable, set when verified"
        timestamptz created_at
    }
    commission_ledger {
        uuid id PK
        uuid job_id FK "jobs.id"
        uuid payment_id FK "nullable, UK, fee payments"
        uuid technician_id FK "technicians.profile_id"
        numeric base_amount "final price or fee"
        numeric rate "rate applied"
        numeric commission_amount "generated, base times rate"
        uuid settlement_id FK "nullable, settlements.id"
        timestamptz created_at
    }
    settlements {
        uuid id PK
        uuid technician_id FK "technicians.profile_id"
        date period_start UK "with technician_id, Monday"
        date period_end "Sunday"
        settlement_status status "pending, settled"
        uuid settled_by FK "nullable, profiles.id"
        timestamptz settled_at "nullable"
        timestamptz created_at
    }
    jobs ||--o{ payments : "paid by"
    profiles |o--o{ payments : verifies
    jobs ||--o{ commission_ledger : earns
    payments |o--o| commission_ledger : "fee commission"
    technicians ||--o{ commission_ledger : "earned by"
    technicians ||--o{ settlements : "settled in"
    settlements |o--o{ commission_ledger : groups
```

- One commission row per closed job (unique partial index on `job_id` where `payment_id` is null), written when the job moves to Closed (REQ-PAY-02). One row per verified fee payment (unique `payment_id`) (BR-02).
- `commission_amount` is a generated column (`round(base_amount * rate, 2)`), so it cannot disagree with its inputs.
- Settlement totals and technician payouts are sums over `commission_ledger`, not stored columns.
- Payment verification and commission rows create `audit_log` entries (REQ-ADM-05).

## Quality (2 tables)

```mermaid
erDiagram
    reviews {
        uuid id PK
        uuid job_id FK, UK "jobs.id, one review per job"
        smallint stars "1 to 5"
        text comment "nullable"
        timestamptz created_at
    }
    warranty_claims {
        uuid id PK
        uuid job_id FK "original job"
        claim_kind kind "warranty, dispute"
        text description
        claim_status status "open, resolved, rejected"
        claim_resolution resolution "nullable: accepted, rework, refund"
        text resolution_note "nullable"
        uuid linked_job_id FK, UK "nullable, rework ticket"
        uuid resolved_by FK "nullable, profiles.id"
        timestamptz resolved_at "nullable"
        timestamptz created_at
    }
    jobs ||--o| reviews : "rated by"
    jobs ||--o{ warranty_claims : "claimed on"
    jobs |o--o| warranty_claims : "linked ticket"
```

- A warranty claim is accepted only before `jobs.warranty_expires_at` (REQ-CUS-10, REQ-WAR-01).
- A valid claim creates a linked job at no charge (`price_snapshot = 0`) and stores it in `linked_job_id` (REQ-WAR-02). The original job's commission does not change.
- A technician's average rating is a query over `reviews` joined to `jobs`, not a stored column.

## Subscriptions (4 tables)

```mermaid
erDiagram
    subscription_plans {
        uuid id PK
        text name UK
        text description
        uuid service_tier_id FK "service_tiers.id, visit service"
        numeric price "per billing period"
        int visit_interval_days "> 0"
        numeric commission_rate "plan rate, BR-02"
        boolean is_active
    }
    subscriptions {
        uuid id PK
        uuid plan_id FK "subscription_plans.id"
        uuid property_id FK "properties.id"
        subscription_status status "active, paused, cancelled"
        date started_on
        date next_visit_on
        timestamptz created_at
    }
    subscription_visits {
        uuid id PK
        uuid subscription_id FK "subscriptions.id"
        date due_date UK "with subscription_id"
        uuid job_id FK, UK "nullable, created job"
        visit_status status "scheduled, created, skipped"
        timestamptz created_at
    }
    subscription_invoices {
        uuid id PK
        uuid subscription_id FK "subscriptions.id"
        date period_start UK "with subscription_id"
        date period_end
        numeric amount "plan price at billing"
        date due_date
        invoice_status status "unpaid, paid, overdue"
        uuid tagged_by FK "nullable, profiles.id"
        timestamptz tagged_at "nullable"
    }
    service_tiers ||--o{ subscription_plans : includes
    subscription_plans ||--o{ subscriptions : "subscribed as"
    properties ||--o{ subscriptions : covers
    subscriptions ||--o{ subscription_visits : schedules
    jobs |o--o| subscription_visits : fulfils
    subscriptions ||--o{ subscription_invoices : bills
```

- The subscriber is the owner of the property (`properties.customer_id`), so `subscriptions` has no `customer_id` of its own.
- Visits are created a set number of days ahead (`app_settings`) and dispatched through the normal flow (REQ-SUB-03). A subscription with an `overdue` invoice gets no new visits (REQ-SUB-04).
- v1 has one visit service per plan (`service_tier_id`). Plans with several services would need a link table, which is an SRS change.

## System (4 tables)

```mermaid
erDiagram
    notifications {
        uuid id PK
        uuid recipient_id FK "profiles.id"
        uuid job_id FK "nullable, jobs.id"
        notification_type type
        text title
        text body
        timestamptz read_at "nullable"
        timestamptz created_at
    }
    audit_log {
        bigint id PK "identity"
        uuid actor_id FK "nullable, null is System"
        text action "price_change, role_change, ..."
        text table_name
        uuid record_id "nullable"
        jsonb old_data "nullable"
        jsonb new_data "nullable"
        timestamptz created_at
    }
    app_settings {
        text key PK "default_commission_rate, ..."
        jsonb value
        uuid updated_by FK "nullable, profiles.id"
        timestamptz updated_at
    }
    login_attempts {
        bigint id PK "identity"
        text email "lowercased, not a FK"
        inet ip_address
        timestamptz attempted_at
    }
    profiles ||--o{ notifications : receives
    jobs |o--o{ notifications : about
    profiles |o--o{ audit_log : "acted in"
    profiles |o--o{ app_settings : "last updated"
```

- `app_settings` keys (SRS Section 6): `default_commission_rate` (0.15), `cancellation_fee`, `trip_fee`, `weekly_job_cap` (10), `auto_confirm_hours` (48), `offer_window_minutes` (15), `ai_enabled`, `ai_daily_limit` (5), `subscription_lead_days`.
- `audit_log` is insert-only, written by triggers, and readable only by the Admin.
- `login_attempts` has RLS with no client policies; only server code reads or writes it. Index on `(email, ip_address, attempted_at)` for the backoff check (SEC-03).

## Enums

| Enum | Values |
|---|---|
| app_role | customer, technician, coordinator, admin |
| customer_type | household, tenant, landlord, office |
| technician_status | pending, rejected, active, suspended, inactive |
| document_type | government_id, certificate, other |
| strike_reason | no_show, late_cancellation |
| tier_level | basic, standard, complex |
| job_status | requested, awaiting_assignment, escalated, assigned, en_route, arrived, in_progress, pending_change_approval, completed, confirmed, closed, cancelled, disputed, warranty |
| photo_kind | booking, before, after |
| change_order_status | pending, approved, rejected |
| offer_status | pending, accepted, declined, expired |
| ai_outcome | accepted, overridden, failed |
| payment_kind | job, cancellation_fee, no_show_fee |
| payment_method | cash, gcash, bank_transfer |
| payment_status | submitted, verified, rejected |
| settlement_status | pending, settled |
| claim_kind | warranty, dispute |
| claim_status | open, resolved, rejected |
| claim_resolution | accepted, rework, refund |
| subscription_status | active, paused, cancelled |
| visit_status | scheduled, created, skipped |
| invoice_status | unpaid, paid, overdue |
| notification_type | offer_received, job_assigned, status_changed, change_order, payment_verified, claim_update |

`job_status`, `app_role`, `customer_type`, `technician_status`, and `tier_level` match `types/` (FF-12).

## 3NF check

Method: for each table, list its key, confirm every column holds one value (1NF), depends on the whole key (2NF), and depends on nothing but the key (3NF).

| Table | Key | Result |
|---|---|---|
| profiles, user_roles, customers, technicians | id / user_id / profile_id | 3NF. One-column keys, so 2NF holds. Role is in its own table, not repeated on profiles. |
| technician_skills, technician_service_areas, barangay_adjacency | Two-column key | 3NF. Link tables with no extra columns. |
| availability_slots, technician_documents, strikes | id | 3NF. |
| service_areas, service_categories, services | id | 3NF. |
| service_tiers | id (unique service_id, level) | 3NF. `inclusions` and `exclusions` are a documented exception to strict 1NF; see decision 6. |
| properties, job_status_history, job_photos, change_orders, dispatch_offers | id | 3NF. |
| jobs | id (unique ticket) | 3NF with one documented redundancy; see decision 1. |
| ai_assessments | id | 3NF. `follow_up_questions` is the provider's answer stored as one value for audit (REQ-AI-06). |
| payments, commission_ledger, settlements | id | 3NF. `commission_amount` is generated; totals are not stored. |
| reviews, warranty_claims | id | 3NF. |
| subscription_plans, subscriptions, subscription_visits, subscription_invoices | id | 3NF. |
| notifications, audit_log, app_settings, login_attempts | id / key | 3NF. `audit_log.old_data` and `new_data` are row snapshots, not facts the system edits. |

### Design decisions

1. **`jobs.customer_id` is kept, although `property_id` also leads to the customer.** This is the one transitive dependency in the schema. It stays because the RLS policy on the busiest table checks `customer_id = auth.uid()` without a join (PERF), and the booking customer is a fact of the booking. The two cannot disagree: a composite foreign key `(property_id, customer_id)` references `properties (id, customer_id)`.
2. **Snapshots are not redundancy.** `jobs.price_snapshot`, `jobs.commission_rate_snapshot`, `commission_ledger.rate`, `subscription_invoices.amount`, and `dispatch_offers.expires_at` record the value at that moment. The catalog or settings can change later, so these columns do not depend on the current catalog row (REQ-PAY-04).
3. **Derived values are computed, not stored:** final price (snapshot plus approved change orders), settlement totals, technician payout, average rating, acceptance rate, jobs this week, strike count, and overdue status. The one stored calculation, `commission_amount`, is a generated column.
4. **Columns removed to stay in 3NF:** `payments.customer_id`, `reviews.technician_id`, `subscriptions.customer_id`, `settlements.total`, and `jobs.parent_job_id`. Each is reachable through a foreign key; the linked warranty ticket is stored once in `warranty_claims.linked_job_id`.
5. **`commission_ledger.technician_id` is stored** because it is the technician who earned the amount at Closed or fee verification. `jobs.technician_id` can change on re-dispatch, so it is a historical fact, not a copy.
6. **`service_tiers.inclusions` and `exclusions` are `text[]`.** They are display lines, always read and saved as a whole, and never searched, joined, or referenced. Normalizing them would need a 35th table, which is an SRS change. **Open for team review:** keep the arrays, or ask for the SRS change.

## Sync notes for the team

- **FF-14 (schema):** write the migrations from this document, group by group, with RLS in the same migration as each table (SEC-02).
- **FF-12 (types):** `types/` already matches the identity, catalog, and job columns. Add `needs_review`, `warranty_expires_at`, and `updated_at` to `Job`, and `approved_by` and `created_at` to `Technician`, when FF-14 lands.
- **SRS:** no change needed. All 34 tables in Section 6 are here, and no table was added.

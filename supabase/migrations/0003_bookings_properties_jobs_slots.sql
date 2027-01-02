-- 0003_bookings_properties_jobs_slots.sql
-- FF-24 (Tables for properties, jobs, slots, and history).
-- Tables: properties, jobs, availability_slots, job_status_history.
-- Source: ERD v1 (docs/diagrams/erd.md, Jobs and Technician groups), SRS v1.1 Sections 5 and 6.
-- Requirements: REQ-CUS-02, REQ-CUS-03, REQ-CUS-04, REQ-CUS-05, REQ-CUS-11, REQ-TEC-02,
-- REQ-PAY-04, BR-01, BR-09, SEC-02.
--
-- PM decisions for Sprint 2 (2027-01-01):
-- * customers and technicians do not exist until FF-35, so the customer and technician foreign
--   keys point at profiles(id). FF-35 moves them in a new migration.
-- * Snapshots on jobs are price and commission rate only (the ERD columns). FF-25 fills them and
--   the ticket at insert.
-- * scheduled_date and slot times are Manila wall-clock values (ERD, BR-09). Every timestamptz
--   is stored in UTC.
--
-- Rules enforced here:
-- * A job's property belongs to the job's customer: composite foreign key
--   (property_id, customer_id) -> properties (id, customer_id) (ERD design decision 1).
-- * Tickets are unique and match FIX-YYYY-NNNNNN (REQ-CUS-04). FF-25 generates them.
-- * Price snapshots are above zero (BR-01); commission rates are fractions below 1 (REQ-PAY-04).
-- * A slot ends after it starts. An availability row is either weekly (day_of_week) or for one
--   date (specific_date), never both; only a dated row can block a date (REQ-TEC-02).
-- * Every job insert and status change writes job_status_history with the acting user, or null
--   for the System (REQ-CUS-05, SRS Section 5). History is written only by that trigger. A
--   checked function records a reason by setting app.status_note for its transaction
--   (set_config('app.status_note', '<reason>', true)) before changing the status (FF-45, FF-47).
-- * A property's address and barangay cannot change while it has a job that is not Closed or
--   Cancelled: jobs keep no address snapshot, so the job's location must not move after booking
--   (REQ-CUS-03, REQ-COR-02). A new barangay must be active; the label can always change.
-- * Rows that jobs point at are not deleted: foreign keys to jobs' parents are ON DELETE RESTRICT.
--   Accounts are deactivated, not deleted (REQ-ADM-01).
--
-- Access (RLS on every table, SEC-02; SRS Section 6 RLS summary):
-- * Customers read and write their own properties (new ones in active barangays) and read their
--   own jobs.
-- * Technicians read jobs assigned to them and those jobs' properties, and manage their own
--   availability. Offered jobs become readable with dispatch_offers (FF-37).
-- * Coordinators and Admins read all properties, jobs, availability, and history, and update a
--   job's status and technician only (SRS Section 6: Coordinators update job status; manual
--   assignment, REQ-COR-02). The assigned user must be an active technician. FF-45 adds the
--   transition rules of Section 5 on top of this.
-- * History is readable by anyone who can read its job. Nobody writes it directly.
-- * Customers and technicians do not write jobs directly: booking (FF-26), offers (FF-37),
--   technician status updates (FF-45), and cancellation (FF-47) come through checked functions.
-- * anon has no access.
-- * Space for FF-38: jobs_technician_schedule_idx supports the double-booking guard.
--
-- Rollback (reverse order):
--   drop trigger if exists properties_guard_location on public.properties;
--   drop function if exists public.properties_guard_location();
--   drop trigger if exists jobs_log_status on public.jobs;
--   drop function if exists public.jobs_log_status();
--   drop table if exists public.job_status_history;
--   drop table if exists public.availability_slots;
--   drop table if exists public.jobs;
--   drop table if exists public.properties;
--   drop type if exists public.job_status;

-- ---------------------------------------------------------------- Types

-- Matches JobStatus in types/job.ts and the SRS v1.1 Section 5 state diagram.
create type public.job_status as enum (
  'requested',
  'awaiting_assignment',
  'escalated',
  'assigned',
  'en_route',
  'arrived',
  'in_progress',
  'pending_change_approval',
  'completed',
  'confirmed',
  'closed',
  'cancelled',
  'disputed',
  'warranty'
);

-- ---------------------------------------------------------------- Properties

create table public.properties (
  id uuid primary key default gen_random_uuid(),
  -- PM decision: profiles(id) until FF-35 adds customers.
  customer_id uuid not null references public.profiles (id) on delete cascade,
  label text not null check (char_length(label) between 1 and 60),
  address_line text not null check (char_length(address_line) between 1 and 200),
  area_id uuid not null references public.service_areas (id) on delete restrict,
  created_at timestamptz not null default now(),
  -- Target of the jobs composite foreign key (ERD design decision 1).
  constraint properties_id_customer_id_key unique (id, customer_id)
);

comment on table public.properties is 'A customer''s saved address or unit (REQ-CUS-11).';

create index properties_customer_id_idx on public.properties (customer_id);
create index properties_area_id_idx on public.properties (area_id);

-- ---------------------------------------------------------------- Jobs

create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  -- REQ-CUS-04. Generated at insert by FF-25.
  ticket text not null check (ticket ~ '^FIX-[0-9]{4}-[0-9]{6}$'),
  -- PM decision: profiles(id) until FF-35 adds customers and technicians.
  customer_id uuid not null references public.profiles (id) on delete restrict,
  property_id uuid not null,
  service_tier_id uuid not null references public.service_tiers (id) on delete restrict,
  technician_id uuid references public.profiles (id) on delete restrict,
  status public.job_status not null default 'requested',
  -- Manila wall-clock date and slot (BR-09).
  scheduled_date date not null,
  slot_start time not null,
  slot_end time not null,
  -- REQ-CUS-03 and BR-01: the tier price locked at booking (filled by FF-25).
  price_snapshot numeric(10,2) not null check (price_snapshot > 0),
  -- REQ-PAY-04: same range as service_categories.commission_rate.
  commission_rate_snapshot numeric(5,4) not null
    check (commission_rate_snapshot >= 0 and commission_rate_snapshot < 1),
  -- Set when the customer confirms (BR-03, FF-64).
  warranty_expires_at timestamptz,
  -- REQ-AI-05 and REQ-AI-04.
  is_urgent boolean not null default false,
  needs_review boolean not null default false,
  description text check (description is null or char_length(description) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint jobs_ticket_key unique (ticket),
  constraint jobs_slot_order check (slot_end > slot_start),
  constraint jobs_property_customer_fkey foreign key (property_id, customer_id)
    references public.properties (id, customer_id) on delete restrict
);

comment on table public.jobs is 'One booking with its ticket (SRS v1.1 Sections 5 and 6).';
comment on column public.jobs.scheduled_date is 'Manila date of the slot (BR-09).';
comment on column public.jobs.price_snapshot is 'Tier price locked at booking (REQ-CUS-03, BR-01).';

create index jobs_customer_id_idx on public.jobs (customer_id);
create index jobs_property_customer_idx on public.jobs (property_id, customer_id);
create index jobs_service_tier_id_idx on public.jobs (service_tier_id);
create index jobs_status_idx on public.jobs (status);
-- Technician schedule lookups (FF-26 availability, FF-36 workload, FF-38 double-booking guard).
create index jobs_technician_schedule_idx on public.jobs (technician_id, scheduled_date)
  where technician_id is not null;

create trigger jobs_set_updated_at
before update on public.jobs
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------- Availability

create table public.availability_slots (
  id uuid primary key default gen_random_uuid(),
  -- PM decision: profiles(id) until FF-35 adds technicians.
  technician_id uuid not null references public.profiles (id) on delete cascade,
  -- 0 Sunday to 6 Saturday (ERD).
  day_of_week smallint check (day_of_week between 0 and 6),
  specific_date date,
  start_time time not null,
  end_time time not null,
  -- True blocks the window on specific_date (REQ-TEC-02).
  is_blocked boolean not null default false,
  constraint availability_slots_time_order check (end_time > start_time),
  constraint availability_slots_weekly_or_dated
    check ((day_of_week is null) <> (specific_date is null)),
  constraint availability_slots_block_needs_date
    check (not is_blocked or specific_date is not null)
);

comment on table public.availability_slots is
  'Technician weekly windows and dated windows or blocks (REQ-TEC-02). Times are Manila time.';

create index availability_slots_technician_id_idx on public.availability_slots (technician_id);
create index availability_slots_specific_date_idx on public.availability_slots (specific_date)
  where specific_date is not null;

-- ---------------------------------------------------------------- Status history

create table public.job_status_history (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs (id) on delete cascade,
  -- Null on the first row (job created).
  from_status public.job_status,
  to_status public.job_status not null,
  -- Null means the System (scheduled jobs, service role).
  actor_id uuid references public.profiles (id) on delete set null,
  note text check (note is null or char_length(note) <= 500),
  created_at timestamptz not null default now()
);

comment on table public.job_status_history is
  'Every job status change with its time and actor (REQ-CUS-05, SRS Section 5). Written only by jobs_log_status().';

create index job_status_history_job_id_idx on public.job_status_history (job_id, created_at);
create index job_status_history_actor_id_idx on public.job_status_history (actor_id);

-- Writes the history row for a new job and for every status change. SECURITY DEFINER because
-- clients have no insert grant on job_status_history.
create function public.jobs_log_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.job_status_history (job_id, from_status, to_status, actor_id, note)
    values (new.id, null, new.status, (select auth.uid()), nullif(current_setting('app.status_note', true), ''));
  elsif new.status is distinct from old.status then
    insert into public.job_status_history (job_id, from_status, to_status, actor_id, note)
    values (new.id, old.status, new.status, (select auth.uid()), nullif(current_setting('app.status_note', true), ''));
  end if;
  return null;
end;
$$;

create trigger jobs_log_status
after insert or update of status on public.jobs
for each row execute function public.jobs_log_status();

-- Keeps a booked job's location fixed and new barangays active. A trigger, not a policy,
-- because only a trigger sees the old row: renaming a property in a barangay that was later
-- deactivated still works. SECURITY DEFINER so the checks see every job and area row.
create function public.properties_guard_location()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (new.address_line is distinct from old.address_line or new.area_id is distinct from old.area_id)
     and exists (
       select 1 from public.jobs j
       where j.property_id = old.id and j.status not in ('closed', 'cancelled')
     ) then
    raise exception 'This property has an open booking; its address cannot change until the job is closed or cancelled.'
      using errcode = '23514';
  end if;
  if new.area_id is distinct from old.area_id
     and not exists (select 1 from public.service_areas a where a.id = new.area_id and a.is_active) then
    raise exception 'The selected barangay is not served.' using errcode = '23514';
  end if;
  return new;
end;
$$;

revoke execute on function public.properties_guard_location() from public, anon, authenticated;

create trigger properties_guard_location
before update of address_line, area_id on public.properties
for each row execute function public.properties_guard_location();

-- ---------------------------------------------------------------- Grants

revoke all on public.properties, public.jobs, public.availability_slots, public.job_status_history
  from anon, authenticated;

grant select, insert, delete on public.properties to authenticated;
-- The owner never changes.
grant update (label, address_line, area_id) on public.properties to authenticated;

grant select on public.jobs, public.job_status_history to authenticated;
-- Row access is limited to Coordinators and Admins by policy.
grant update (status, technician_id) on public.jobs to authenticated;

grant select, insert, delete on public.availability_slots to authenticated;
grant update (day_of_week, specific_date, start_time, end_time, is_blocked)
  on public.availability_slots to authenticated;

revoke execute on function public.jobs_log_status() from public, anon, authenticated;

-- ---------------------------------------------------------------- RLS

alter table public.properties enable row level security;
alter table public.jobs enable row level security;
alter table public.availability_slots enable row level security;
alter table public.job_status_history enable row level security;

-- properties

create policy "properties: customers read own"
on public.properties for select to authenticated
using (customer_id = (select auth.uid()));

create policy "properties: technicians read those of their assigned jobs"
on public.properties for select to authenticated
using (
  public.current_app_role() = 'technician'
  and exists (
    select 1 from public.jobs j
    where j.property_id = properties.id
      and j.technician_id = (select auth.uid())
  )
);

create policy "properties: coordinators and admins read all"
on public.properties for select to authenticated
using (public.current_app_role() in ('coordinator', 'admin'));

-- The area check reads service_areas under the caller's RLS, which shows customers only
-- active barangays.
create policy "properties: customers insert own in an active barangay"
on public.properties for insert to authenticated
with check (
  customer_id = (select auth.uid())
  and public.current_app_role() = 'customer'
  and exists (select 1 from public.service_areas a where a.id = properties.area_id and a.is_active)
);

-- The barangay and open-booking checks are in properties_guard_location().
create policy "properties: customers update own"
on public.properties for update to authenticated
using (customer_id = (select auth.uid()) and public.current_app_role() = 'customer')
with check (customer_id = (select auth.uid()));

-- A property with jobs cannot be deleted (jobs_property_customer_fkey is RESTRICT).
create policy "properties: customers delete own"
on public.properties for delete to authenticated
using (customer_id = (select auth.uid()) and public.current_app_role() = 'customer');

-- jobs

create policy "jobs: customers read own"
on public.jobs for select to authenticated
using (customer_id = (select auth.uid()));

create policy "jobs: technicians read assigned"
on public.jobs for select to authenticated
using (technician_id = (select auth.uid()) and public.current_app_role() = 'technician');

create policy "jobs: coordinators and admins read all"
on public.jobs for select to authenticated
using (public.current_app_role() in ('coordinator', 'admin'));

-- REQ-COR-02 manual assignment and status updates. The technician check reads user_roles and
-- profiles under the caller's RLS; Coordinators and Admins can read both.
create policy "jobs: coordinators and admins update status and technician"
on public.jobs for update to authenticated
using (public.current_app_role() in ('coordinator', 'admin'))
with check (
  public.current_app_role() in ('coordinator', 'admin')
  and (
    technician_id is null
    or exists (
      select 1
      from public.user_roles ur
      join public.profiles p on p.id = ur.user_id
      where ur.user_id = jobs.technician_id
        and ur.role = 'technician'
        and p.is_active
    )
  )
);

-- availability_slots

create policy "availability_slots: technicians read own"
on public.availability_slots for select to authenticated
using (technician_id = (select auth.uid()));

create policy "availability_slots: coordinators and admins read all"
on public.availability_slots for select to authenticated
using (public.current_app_role() in ('coordinator', 'admin'));

create policy "availability_slots: technicians insert own"
on public.availability_slots for insert to authenticated
with check (technician_id = (select auth.uid()) and public.current_app_role() = 'technician');

create policy "availability_slots: technicians update own"
on public.availability_slots for update to authenticated
using (technician_id = (select auth.uid()) and public.current_app_role() = 'technician')
with check (technician_id = (select auth.uid()));

create policy "availability_slots: technicians delete own"
on public.availability_slots for delete to authenticated
using (technician_id = (select auth.uid()) and public.current_app_role() = 'technician');

-- job_status_history: visible exactly when its job is visible to the caller (jobs RLS applies
-- inside the subquery).
create policy "job_status_history: read with the job"
on public.job_status_history for select to authenticated
using (exists (select 1 from public.jobs j where j.id = job_status_history.job_id));

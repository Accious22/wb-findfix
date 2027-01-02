-- 0006_booking_functions.sql
-- FF-26 (Booking logic and slot availability).
-- Functions: booking_slots(), available_slots(), create_booking(). SRS v1.1: REQ-CUS-02,
-- REQ-BKG-01, REQ-BKG-05, REQ-TEC-02, BR-06 (hard filters), BR-09, SEC-05, ETH-02.
--
-- Rules:
-- * Slots: four two-hour slots a day, 08:00-10:00, 10:00-12:00, 13:00-15:00, 15:00-17:00, Asia/Manila
--   time, bookable from tomorrow up to 14 days ahead (Manila dates). Same grid as the booking wizard
--   (FF-20). Change both together.
-- * A technician can take a slot when (BR-06 hard filters, Sprint 2 part):
--   - the account has the technician role and is active;
--   - a weekly window (day_of_week, 0 = Sunday) or a dated window on that date covers the whole slot
--     (one window must cover it; the availability screen of FF-32 saves touching windows as one);
--   - no blocked row exists on that date (ERD: a blocked date row blocks that date, REQ-TEC-02);
--   - no job of theirs that is not Cancelled or Closed overlaps the slot (REQ-BKG-05): true interval
--     overlap, start < other end and other start < end, never equal start times.
--   Skill and service-area filters arrive with FF-35/FF-36 (PM decision 3, 2027-01-01). The weekly
--   cap is not a filter: BR-06 uses it only in the workload score (W), which FF-36 ranks by.
-- * A slot is offered only while free technicians outnumber the unassigned open jobs (Requested,
--   Awaiting Assignment, Escalated) already booked into an overlapping slot that day. Otherwise two
--   customers could book the last technician (REQ-BKG-01).
-- * create_booking checks everything again on the server (SEC-05): the caller is an active customer,
--   the property is theirs and in an active barangay, the tier's service and category are active
--   (tiers have no flag of their own),
--   the date and slot are on the grid, and the slot is still available. Bookings for one date are
--   serialized with a transaction lock, so the availability check and the insert cannot race.
--   The job starts as Requested (Section 5); FF-25 sets the ticket and price, FF-24 logs history.
-- * Results never include technician IDs (ETH-02): customers see slots, not people.
-- * Errors use SQLSTATE P0001 with a stable code in the message (not_customer, property_not_found,
--   area_inactive, tier_unavailable, invalid_slot, slot_unavailable, description_too_long), so
--   lib/booking-server.ts can show a friendly message.
--
-- Rollback (reverse order):
--   drop function if exists public.create_booking(uuid, uuid, date, time, text);
--   drop function if exists public.available_slots(uuid, date);
--   drop function if exists public.slot_is_available(date, time, time, uuid);
--   drop function if exists public.booking_slots();

-- ---------------------------------------------------------------- Slot grid

create function public.booking_slots()
returns table (slot_start time, slot_end time)
language sql
immutable
set search_path = ''
as $$
  values (time '08:00', time '10:00'), (time '10:00', time '12:00'),
         (time '13:00', time '15:00'), (time '15:00', time '17:00');
$$;

comment on function public.booking_slots() is 'The daily two-hour booking slots, Asia/Manila time (FF-26).';

-- ---------------------------------------------------------------- Availability

-- True when the slot has more free technicians than unassigned open jobs overlapping it.
-- p_ignore_job is for reschedules (FF-47): the job being moved does not count against itself.
-- Internal: no client can call it directly.
create function public.slot_is_available(p_date date, p_start time, p_end time, p_ignore_job uuid default null)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  with free_technicians as (
    select ur.user_id
    from public.user_roles ur
    join public.profiles p on p.id = ur.user_id and p.is_active
    where ur.role = 'technician'
      -- a window covers the whole slot
      and exists (
        select 1 from public.availability_slots w
        where w.technician_id = ur.user_id
          and not w.is_blocked
          and (w.day_of_week = extract(dow from p_date) or w.specific_date = p_date)
          and w.start_time <= p_start and w.end_time >= p_end
      )
      -- the date is not blocked
      and not exists (
        select 1 from public.availability_slots b
        where b.technician_id = ur.user_id and b.is_blocked and b.specific_date = p_date
      )
      -- no overlapping job (REQ-BKG-05)
      and not exists (
        select 1 from public.jobs j
        where j.technician_id = ur.user_id
          and j.scheduled_date = p_date
          and j.status not in ('cancelled', 'closed')
          and j.slot_start < p_end and p_start < j.slot_end
          and j.id is distinct from p_ignore_job
      )
  ),
  waiting_jobs as (
    select j.id
    from public.jobs j
    where j.technician_id is null
      and j.scheduled_date = p_date
      and j.status in ('requested', 'awaiting_assignment', 'escalated')
      and j.slot_start < p_end and p_start < j.slot_end
      and j.id is distinct from p_ignore_job
  )
  select (select count(*) from free_technicians) > (select count(*) from waiting_jobs);
$$;

revoke execute on function public.slot_is_available(date, time, time, uuid) from public, anon, authenticated;

-- Bookable slots for an area and date (REQ-BKG-01). Empty outside the booking window or for an
-- inactive barangay. Returns slot times only (ETH-02).
create function public.available_slots(p_area uuid, p_date date)
returns table (slot_start time, slot_end time)
language sql
stable
security definer
set search_path = ''
as $$
  select s.slot_start, s.slot_end
  from public.booking_slots() s
  where public.current_app_role() = 'customer'
    and exists (select 1 from public.service_areas a where a.id = p_area and a.is_active)
    and p_date between (now() at time zone 'Asia/Manila')::date + 1
                   and (now() at time zone 'Asia/Manila')::date + 14
    and public.slot_is_available(p_date, s.slot_start, s.slot_end)
  order by s.slot_start;
$$;

-- ---------------------------------------------------------------- Booking

create function public.create_booking(
  p_tier uuid,
  p_property uuid,
  p_date date,
  p_slot_start time,
  p_description text default null
)
returns table (job_id uuid, ticket text, price_snapshot numeric, status public.job_status)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_customer uuid := (select auth.uid());
  v_slot_end time;
  v_description text := nullif(btrim(coalesce(p_description, '')), '');
  v_job public.jobs;
begin
  if public.current_app_role() is distinct from 'customer' then
    raise exception 'not_customer' using errcode = 'P0001', detail = 'Only an active customer can book.';
  end if;

  if not exists (
    select 1 from public.properties pr where pr.id = p_property and pr.customer_id = v_customer
  ) then
    raise exception 'property_not_found' using errcode = 'P0001', detail = 'Pick one of your saved properties.';
  end if;

  if not exists (
    select 1 from public.properties pr
    join public.service_areas a on a.id = pr.area_id
    where pr.id = p_property and a.is_active
  ) then
    raise exception 'area_inactive' using errcode = 'P0001', detail = 'This barangay is not served yet.';
  end if;

  if not exists (
    select 1 from public.service_tiers t
    join public.services sv on sv.id = t.service_id
    join public.service_categories c on c.id = sv.category_id
    where t.id = p_tier and sv.is_active and c.is_active
  ) then
    raise exception 'tier_unavailable' using errcode = 'P0001', detail = 'This service option is not offered.';
  end if;

  if v_description is not null and char_length(v_description) > 1000 then
    raise exception 'description_too_long' using errcode = 'P0001', detail = 'Keep the notes under 1000 characters.';
  end if;

  select s.slot_end into v_slot_end from public.booking_slots() s where s.slot_start = p_slot_start;
  if v_slot_end is null
     or p_date is null
     or p_date not between (now() at time zone 'Asia/Manila')::date + 1
                       and (now() at time zone 'Asia/Manila')::date + 14 then
    raise exception 'invalid_slot' using errcode = 'P0001', detail = 'Pick a date and time from the list.';
  end if;

  -- One booking per date at a time, so the check below and the insert cannot race.
  -- The key is the day number, which does not depend on the session's date format.
  perform pg_advisory_xact_lock(hashtext('findfix.booking'), p_date - date '2000-01-01');

  if not public.slot_is_available(p_date, p_slot_start, v_slot_end) then
    raise exception 'slot_unavailable' using errcode = 'P0001', detail = 'That time was just taken. Please pick another slot.';
  end if;

  -- Ticket, price, and commission are set by jobs_set_ticket_and_snapshot() (FF-25).
  insert into public.jobs (
    ticket, customer_id, property_id, service_tier_id, status,
    scheduled_date, slot_start, slot_end, price_snapshot, commission_rate_snapshot, description
  )
  values (
    'FIX-0000-000000', v_customer, p_property, p_tier, 'requested',
    p_date, p_slot_start, v_slot_end, 1, 0, v_description
  )
  returning * into v_job;

  return query select v_job.id, v_job.ticket, v_job.price_snapshot, v_job.status;
end;
$$;

revoke execute on function public.booking_slots() from public, anon;
revoke execute on function public.available_slots(uuid, date) from public, anon;
revoke execute on function public.create_booking(uuid, uuid, date, time, text) from public, anon;
grant execute on function public.booking_slots() to authenticated;
grant execute on function public.available_slots(uuid, date) to authenticated;
grant execute on function public.create_booking(uuid, uuid, date, time, text) to authenticated;

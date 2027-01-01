-- 0004_job_tickets_and_snapshots.sql
-- FF-25 (Ticket generation and price snapshot). Depends on 0003 (FF-24).
-- Table: app_settings (the minimal part needed now; FF-73 adds the Admin settings screen).
-- SRS v1.1: REQ-CUS-03, REQ-CUS-04, REQ-PAY-04, BR-01, BR-02, BR-09, SEC-02. ERD v1 (System group).
--
-- Rules:
-- * Every job gets a ticket FIX-YYYY-NNNNNN on insert (REQ-CUS-04). YYYY is the booking year in
--   Asia/Manila time (BR-09); NNNNNN is one global counter that never resets (PM decision,
--   2027-01-01). A sequence can skip numbers after a failed insert; tickets stay unique
--   (jobs_ticket_key from 0003). The counter stops at 999999 (six digits): after that, inserts
--   fail. Never switch the sequence to CYCLE, which would repeat tickets; a later migration
--   widens the format instead.
-- * At insert the job copies the tier's current price and the commission rate: the category rate,
--   or app_settings.default_commission_rate when the category has none (BR-02, REQ-PAY-04).
--   Values sent by the client are ignored, so the price cannot come from the browser (SEC-05).
--   This trigger does not check that the tier, service, and category are active: the booking
--   function of FF-26 rejects inactive catalog rows before it inserts (SEC-05), and warranty
--   tickets (REQ-WAR-02, FF-66) may still need a tier that was retired later.
-- * Once stored, the ticket, tier, price snapshot, and commission snapshot never change
--   (REQ-CUS-03). A later catalog price change does not alter existing jobs. Extra charges are
--   change orders (BR-01, FF-54), not edits to the snapshot.
-- * app_settings holds one JSON value per key (SRS Section 6). This migration adds the two keys
--   Sprint 2 needs: default_commission_rate (0.15) and weekly_job_cap (10). FF-73 adds the rest.
--   A check constraint validates each known key's value, so a wrong entry (15 for 15 percent, a
--   zero job cap) is refused instead of breaking every booking. FF-73 extends it for new keys.
--
-- Access (RLS, SEC-02; SRS Section 6: Admins manage settings):
-- * Signed-in users with an active role read settings (none are secret).
-- * Only an Admin changes a value; updated_by and updated_at are set by a trigger.
-- * No client inserts or deletes keys; migrations do. anon has no access.
--
-- Rollback (reverse order):
--   drop trigger if exists jobs_lock_snapshot on public.jobs;
--   drop function if exists public.jobs_lock_snapshot();
--   drop trigger if exists jobs_set_ticket_and_snapshot on public.jobs;
--   drop function if exists public.jobs_set_ticket_and_snapshot();
--   drop sequence if exists public.jobs_ticket_seq;
--   drop trigger if exists app_settings_stamp on public.app_settings;
--   drop function if exists public.app_settings_stamp();
--   drop table if exists public.app_settings;

-- ---------------------------------------------------------------- app_settings

create table public.app_settings (
  key text primary key check (key ~ '^[a-z][a-z0-9_]*$'),
  value jsonb not null,
  updated_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  -- CASE keeps each cast behind its type test.
  constraint app_settings_value_valid check (
    case
      when key = 'default_commission_rate' then
        case when jsonb_typeof(value) <> 'number' then false
             else (value #>> '{}')::numeric >= 0 and (value #>> '{}')::numeric < 1
                  and scale((value #>> '{}')::numeric) <= 4  -- fits commission_rate_snapshot
        end
      when key = 'weekly_job_cap' then
        case when jsonb_typeof(value) <> 'number' then false
             else (value #>> '{}')::numeric >= 1
                  and (value #>> '{}')::numeric = trunc((value #>> '{}')::numeric)
        end
      else true
    end
  )
);

comment on table public.app_settings is 'System settings, one JSON value per key (SRS v1.1 Section 6).';

create index app_settings_updated_by_idx on public.app_settings (updated_by);

insert into public.app_settings (key, value) values
  ('default_commission_rate', '0.15'::jsonb),  -- BR-02
  ('weekly_job_cap', '10'::jsonb);             -- BR-06 workload

-- Records who changed a setting and when.
create function public.app_settings_stamp()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_by := (select auth.uid());
  new.updated_at := now();
  return new;
end;
$$;

revoke execute on function public.app_settings_stamp() from public, anon, authenticated;

create trigger app_settings_stamp
before update on public.app_settings
for each row execute function public.app_settings_stamp();

revoke all on public.app_settings from anon, authenticated;
grant select on public.app_settings to authenticated;
grant update (value) on public.app_settings to authenticated;

alter table public.app_settings enable row level security;

create policy "app_settings: signed-in users read"
on public.app_settings for select to authenticated
using (public.current_app_role() is not null);

create policy "app_settings: admins update"
on public.app_settings for update to authenticated
using (public.is_admin())
with check (public.is_admin());

-- ---------------------------------------------------------------- Ticket and snapshot

create sequence public.jobs_ticket_seq as bigint minvalue 1 maxvalue 999999 no cycle;

revoke all on sequence public.jobs_ticket_seq from public, anon, authenticated;

-- SECURITY DEFINER: reads the tier, category, and settings whatever the caller's RLS, and uses
-- the sequence, which clients cannot.
create function public.jobs_set_ticket_and_snapshot()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_price numeric(10,2);
  v_rate numeric(5,4);
begin
  select t.price, coalesce(c.commission_rate, (select (s.value #>> '{}')::numeric
                                                from public.app_settings s
                                                where s.key = 'default_commission_rate'))
    into v_price, v_rate
  from public.service_tiers t
  join public.services sv on sv.id = t.service_id
  join public.service_categories c on c.id = sv.category_id
  where t.id = new.service_tier_id;

  if v_price is null then
    raise exception 'Unknown service tier.' using errcode = '23503';
  end if;
  if v_rate is null then
    raise exception 'app_settings.default_commission_rate is missing.' using errcode = '23502';
  end if;

  new.ticket := 'FIX-' || to_char(now() at time zone 'Asia/Manila', 'YYYY') || '-'
                || lpad(nextval('public.jobs_ticket_seq')::text, 6, '0');
  new.price_snapshot := v_price;
  new.commission_rate_snapshot := v_rate;
  return new;
end;
$$;

revoke execute on function public.jobs_set_ticket_and_snapshot() from public, anon, authenticated;

create trigger jobs_set_ticket_and_snapshot
before insert on public.jobs
for each row execute function public.jobs_set_ticket_and_snapshot();

-- Blocks any change to what was locked at booking, for every caller including the service role.
create function public.jobs_lock_snapshot()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.ticket is distinct from old.ticket
     or new.service_tier_id is distinct from old.service_tier_id
     or new.price_snapshot is distinct from old.price_snapshot
     or new.commission_rate_snapshot is distinct from old.commission_rate_snapshot then
    raise exception 'The ticket, tier, and price of a job are locked at booking (REQ-CUS-03).'
      using errcode = '23514';
  end if;
  return new;
end;
$$;

revoke execute on function public.jobs_lock_snapshot() from public, anon, authenticated;

create trigger jobs_lock_snapshot
before update of ticket, service_tier_id, price_snapshot, commission_rate_snapshot on public.jobs
for each row execute function public.jobs_lock_snapshot();

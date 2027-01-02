-- 0005_audit_log.sql
-- FF-27 (Audit log table and triggers).
-- Table: audit_log. Source: ERD v1 (docs/diagrams/erd.md, System group), SRS v1.1 Section 6.
-- Requirements: REQ-ADM-05, SEC-02.
--
-- Rules:
-- * REQ-ADM-05: critical changes are recorded and cannot be edited. This migration audits:
--     price_change             service_tiers.price                     (Admin, BR-01)
--     commission_change        service_categories.commission_rate      (Admin, BR-02)
--     role_change              user_roles.role                         (Admin, assign_role())
--     account_status_change    profiles.is_active                      (Admin, FF-85)
--     status_change            jobs.status                             (status overrides)
--     setting_change           app_settings.value                      (Admin, e.g. default commission)
--   Payment verification is audited when the payments table lands (FF-55), with the same
--   function: create trigger ... execute function public.audit_column_change('payment_verification', 'status').
-- * Only an UPDATE that really changes the column is logged; inserts are not (a new job's first
--   status is already in job_status_history, a new account's role comes from sign-up).
-- * Each record stores the actor (auth.uid(); null is the System, which includes changes made
--   with the secret key or in the SQL Editor), the action, the table, the row id, the old and
--   new value of the audited column, and the time. app_settings rows carry their key instead of
--   an id, so record_id is null and the key is in old_data and new_data.
-- * audit_log is insert-only through the trigger function and read-only for active Admins
--   (SRS Section 6 RLS summary). No client role can insert, update, or delete. A trigger also
--   refuses UPDATE, DELETE, and TRUNCATE for every role, including the secret key.
-- * One exception keeps accounts deletable: when a profile is deleted, the foreign key sets
--   actor_id to null on that user's records (ON DELETE SET NULL). The guard allows exactly that
--   change and nothing else. SRS practice is to deactivate accounts, not delete them (FF-85).
--
-- Rollback (reverse order):
--   drop trigger if exists audit_app_settings_value on public.app_settings;
--   drop trigger if exists audit_jobs_status on public.jobs;
--   drop trigger if exists audit_profiles_is_active on public.profiles;
--   drop trigger if exists audit_user_roles_role on public.user_roles;
--   drop trigger if exists audit_service_categories_commission on public.service_categories;
--   drop trigger if exists audit_service_tiers_price on public.service_tiers;
--   drop function if exists public.audit_column_change();
--   drop trigger if exists audit_log_no_truncate on public.audit_log;
--   drop trigger if exists audit_log_immutable on public.audit_log;
--   drop function if exists public.audit_log_guard();
--   drop table if exists public.audit_log;

create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null check (action ~ '^[a-z_]{3,40}$'),
  table_name text not null,
  record_id uuid,
  old_data jsonb,
  new_data jsonb,
  created_at timestamptz not null default now()
);

comment on table public.audit_log is 'Insert-only record of critical changes (REQ-ADM-05). Written by audit_column_change(); read by Admins only.';
comment on column public.audit_log.actor_id is 'auth.uid() of the user who made the change; null is the System.';

create index audit_log_created_at_idx on public.audit_log (created_at desc);
create index audit_log_record_idx on public.audit_log (table_name, record_id);
create index audit_log_actor_id_idx on public.audit_log (actor_id);

-- ---------------------------------------------------------------- Immutability

-- SECURITY DEFINER so the profile check below sees every profile, whatever the caller's RLS.
create function public.audit_log_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- The only allowed change: the profile foreign key nulls the actor of a deleted account. The
  -- profile must already be gone, so nobody can blank the actor of a live account by hand.
  if tg_op = 'UPDATE'
     and old.actor_id is not null and new.actor_id is null
     and not exists (select 1 from public.profiles p where p.id = old.actor_id)
     and (new.id, new.action, new.table_name, new.record_id, new.old_data, new.new_data, new.created_at)
         is not distinct from
         (old.id, old.action, old.table_name, old.record_id, old.old_data, old.new_data, old.created_at) then
    return new;
  end if;
  raise exception 'The audit log is read-only (REQ-ADM-05).' using errcode = '42501';
end;
$$;

revoke execute on function public.audit_log_guard() from public, anon, authenticated;

create trigger audit_log_immutable
before update or delete on public.audit_log
for each row execute function public.audit_log_guard();

create trigger audit_log_no_truncate
before truncate on public.audit_log
for each statement execute function public.audit_log_guard();

-- ---------------------------------------------------------------- Writer

-- Generic AFTER UPDATE OF <column> trigger. Arguments: action, column.
-- SECURITY DEFINER so it can insert although no client role may.
create function public.audit_column_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  act text := tg_argv[0];
  col text := tg_argv[1];
  o jsonb := to_jsonb(old);
  n jsonb := to_jsonb(new);
  old_data jsonb;
  new_data jsonb;
begin
  if (o -> col) is not distinct from (n -> col) then
    return null;
  end if;

  old_data := jsonb_build_object(col, o -> col);
  new_data := jsonb_build_object(col, n -> col);
  if n ? 'key' then
    old_data := old_data || jsonb_build_object('key', o -> 'key');
    new_data := new_data || jsonb_build_object('key', n -> 'key');
  end if;

  insert into public.audit_log (actor_id, action, table_name, record_id, old_data, new_data)
  values (
    (select auth.uid()),
    act,
    tg_table_name,
    coalesce(n ->> 'id', n ->> 'user_id')::uuid,
    old_data,
    new_data
  );
  return null;
end;
$$;

revoke execute on function public.audit_column_change() from public, anon, authenticated;

create trigger audit_service_tiers_price
after update of price on public.service_tiers
for each row execute function public.audit_column_change('price_change', 'price');

create trigger audit_service_categories_commission
after update of commission_rate on public.service_categories
for each row execute function public.audit_column_change('commission_change', 'commission_rate');

create trigger audit_user_roles_role
after update of role on public.user_roles
for each row execute function public.audit_column_change('role_change', 'role');

create trigger audit_profiles_is_active
after update of is_active on public.profiles
for each row execute function public.audit_column_change('account_status_change', 'is_active');

create trigger audit_jobs_status
after update of status on public.jobs
for each row execute function public.audit_column_change('status_change', 'status');

create trigger audit_app_settings_value
after update of value on public.app_settings
for each row execute function public.audit_column_change('setting_change', 'value');

-- ---------------------------------------------------------------- Grants and RLS

-- service_role too: Supabase grants it everything on new tables and it bypasses RLS, so without
-- this the secret key could insert made-up records. Records come only from the SECURITY DEFINER
-- trigger function, which runs as the owner.
revoke all on public.audit_log from anon, authenticated, service_role;
grant select on public.audit_log to service_role;
grant select on public.audit_log to authenticated;

alter table public.audit_log enable row level security;

-- SRS Section 6: the audit log is read-only for Admin. is_admin() is false for a deactivated
-- Admin (0001).
create policy "audit_log: admins read"
on public.audit_log for select to authenticated
using (public.is_admin());

-- 0001_identity_profiles_and_roles.sql
-- FF-15 (Supabase Auth and role-based access) and the identity part of FF-14.
-- Tables: profiles, user_roles. SRS v1.1: REQ-AUTH-01, REQ-AUTH-03, REQ-ADM-02, SEC-01, SEC-02.
--
-- Rules enforced here:
-- * Every account gets a profile and exactly one role (user_roles.user_id is the primary key).
-- * Registration always creates the Customer role. The role is never read from sign-up data,
--   because raw_user_meta_data is supplied by the client.
-- * Only an Admin changes a role, through public.assign_role(). No client can write user_roles.
-- * Users read their own profile and role and edit only name, phone, and barangay.
--   Coordinators and Admins read all profiles and roles.
-- * RLS is on for both tables; anon has no access.
--
-- First Admin (run once in the SQL editor as the project owner, after that person signs up):
--   update public.user_roles set role = 'admin'
--   where user_id = (select id from auth.users where email = '<admin email>');
--
-- Rollback (reverse order):
--   drop trigger if exists on_auth_user_created on auth.users;
--   drop function if exists public.handle_new_user();
--   drop function if exists public.assign_role(uuid, public.app_role);
--   drop table if exists public.user_roles;
--   drop table if exists public.profiles;
--   drop function if exists public.is_admin();
--   drop function if exists public.current_app_role();
--   drop function if exists public.set_updated_at();
--   drop type if exists public.app_role;

-- ---------------------------------------------------------------- Types

create type public.app_role as enum ('customer', 'technician', 'coordinator', 'admin');

-- ---------------------------------------------------------------- Tables

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (char_length(full_name) between 1 and 120),
  email text not null,
  phone text check (phone is null or char_length(phone) <= 20),
  -- The user's barangay. The foreign key to service_areas is added in the FF-14 catalog migration.
  area_id uuid,
  -- REQ-ADM-01: a deactivated account cannot act (checked by is_admin and later policies).
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is 'One row per account (SRS v1.1 Section 6, Identity).';

create table public.user_roles (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  role public.app_role not null default 'customer',
  assigned_by uuid references public.profiles (id) on delete set null,
  assigned_at timestamptz not null default now()
);

comment on table public.user_roles is 'Exactly one role per user (REQ-ADM-02). Written only by handle_new_user() and assign_role().';

-- ---------------------------------------------------------------- Helper functions

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

-- The signed-in user's role, or null. SECURITY DEFINER so policies can call it without
-- recursing into user_roles RLS.
create function public.current_app_role()
returns public.app_role
language sql
stable
security definer
set search_path = ''
as $$
  select ur.role
  from public.user_roles ur
  join public.profiles p on p.id = ur.user_id
  where ur.user_id = (select auth.uid())
    and p.is_active;
$$;

create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.current_app_role() = 'admin', false);
$$;

-- ---------------------------------------------------------------- Registration

-- Creates the profile and the Customer role for every new auth user.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(coalesce(new.email, ''), '@', 1), 'New user'), 120),
    coalesce(new.email, '')
  );
  insert into public.user_roles (user_id, role) values (new.id, 'customer');
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------- Role assignment (Admin only)

create function public.assign_role(target_user uuid, new_role public.app_role)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only an Admin can assign roles' using errcode = '42501';
  end if;
  if target_user = (select auth.uid()) then
    raise exception 'An Admin cannot change their own role' using errcode = '42501';
  end if;

  update public.user_roles
  set role = new_role, assigned_by = (select auth.uid()), assigned_at = now()
  where user_id = target_user;

  if not found then
    raise exception 'User not found' using errcode = 'P0002';
  end if;
end;
$$;

-- ---------------------------------------------------------------- Privileges

-- New tables are exposed to the API by default; start from nothing and grant only what is needed.
revoke all on public.profiles, public.user_roles from anon, authenticated;
grant select on public.profiles, public.user_roles to authenticated;
-- REQ-AUTH-03: users edit only name, phone, and barangay. Email, is_active, and role are not editable.
grant update (full_name, phone, area_id) on public.profiles to authenticated;

revoke execute on function public.current_app_role() from public, anon;
revoke execute on function public.is_admin() from public, anon;
revoke execute on function public.assign_role(uuid, public.app_role) from public, anon;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.set_updated_at() from public, anon, authenticated;
grant execute on function public.current_app_role() to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.assign_role(uuid, public.app_role) to authenticated;

-- ---------------------------------------------------------------- Row Level Security (SEC-02)

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;

create policy "profiles: read own"
on public.profiles for select to authenticated
using (id = (select auth.uid()));

create policy "profiles: coordinators and admins read all"
on public.profiles for select to authenticated
using (public.current_app_role() in ('coordinator', 'admin'));

create policy "profiles: update own"
on public.profiles for update to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

create policy "user_roles: read own"
on public.user_roles for select to authenticated
using (user_id = (select auth.uid()));

create policy "user_roles: coordinators and admins read all"
on public.user_roles for select to authenticated
using (public.current_app_role() in ('coordinator', 'admin'));

-- 0002_catalog_and_service_areas.sql
-- FF-14 (Database schema v1): the catalog part. The identity part (profiles, user_roles) is in 0001.
-- Tables: service_areas, barangay_adjacency, service_categories, services, service_tiers.
-- Source: ERD v1 (docs/diagrams/erd.md, FF-06), SRS v1.1 Section 6. Requirements: REQ-CUS-01,
-- REQ-ADM-03, REQ-ADM-04, REQ-ADM-07, BR-01, BR-02, BR-03, BR-06, SEC-02.
--
-- Rules enforced here:
-- * profiles.area_id now references service_areas (the foreign key promised in 0001).
-- * barangay_adjacency keeps each neighbor pair in both directions (BR-06 proximity): inserting
--   (A, B) also inserts (B, A), and deleting one direction deletes the other. A barangay is never
--   its own neighbor.
-- * service_categories.commission_rate is a fraction (0.15 = 15 percent). Null means the default
--   rate applies (app_settings.default_commission_rate, BR-02).
-- * A service has at most one tier per level: basic, standard, complex (BR-03).
-- * Tier prices are above zero (BR-01). When warranty_days is not given, it defaults by level:
--   basic 7, standard 14, complex 30 (BR-03). The Admin can change it.
-- * Catalog rows are deactivated (is_active = false), not deleted, once anything uses them.
--   Foreign keys inside the catalog are ON DELETE RESTRICT for that reason.
--
-- Access (RLS on every table, SEC-02; tested per role in FF-16):
-- * Signed-in users read active areas, categories, and services, all tiers, and all adjacency rows.
-- * Coordinators and Admins also read inactive rows (old jobs still point at them).
-- * Only the Admin inserts, updates, or deletes catalog rows (REQ-ADM-03, REQ-ADM-07).
--   Coordinators cannot edit catalog prices (SRS Section 6, RLS summary).
-- * anon has no access.
--
-- Rollback (reverse order):
--   alter table public.profiles drop constraint if exists profiles_area_id_fkey;
--   drop index if exists public.profiles_area_id_idx;
--   update public.profiles set area_id = null where area_id is not null;  -- the areas are dropped below
--   drop table if exists public.service_tiers;
--   drop table if exists public.services;
--   drop table if exists public.service_categories;
--   drop table if exists public.barangay_adjacency;
--   drop table if exists public.service_areas;
--   drop function if exists public.service_tiers_default_warranty();
--   drop function if exists public.barangay_adjacency_mirror();
--   drop type if exists public.tier_level;

-- ---------------------------------------------------------------- Types

-- Matches TierLevel in types/catalog.ts.
create type public.tier_level as enum ('basic', 'standard', 'complex');

-- ---------------------------------------------------------------- Service areas (barangays)

create table public.service_areas (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 100),
  city text not null check (char_length(btrim(city)) between 1 and 100),
  is_active boolean not null default true,
  constraint service_areas_name_city_key unique (name, city)
);

comment on table public.service_areas is 'One row per barangay served in the pilot city (REQ-ADM-07).';

-- The foreign key promised in 0001. Removing an area clears the user's barangay instead of
-- blocking the delete; in practice areas are deactivated, not deleted.
alter table public.profiles
  add constraint profiles_area_id_fkey
  foreign key (area_id) references public.service_areas (id) on delete set null;

create index profiles_area_id_idx on public.profiles (area_id);

create table public.barangay_adjacency (
  area_id uuid not null references public.service_areas (id) on delete cascade,
  neighbor_area_id uuid not null references public.service_areas (id) on delete cascade,
  primary key (area_id, neighbor_area_id),
  constraint barangay_adjacency_not_self check (area_id <> neighbor_area_id)
);

comment on table public.barangay_adjacency is 'Neighboring barangays, stored in both directions (BR-06 proximity).';

-- The primary key covers lookups by area_id; this one covers neighbor_area_id (and its foreign key).
create index barangay_adjacency_neighbor_idx on public.barangay_adjacency (neighbor_area_id);

-- Keeps both directions in step. Runs as the caller, so RLS still decides who may write.
-- It stops after one hop: the mirrored insert hits ON CONFLICT, the mirrored delete finds no row.
create function public.barangay_adjacency_mirror()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.barangay_adjacency (area_id, neighbor_area_id)
    values (new.neighbor_area_id, new.area_id)
    on conflict do nothing;
    return new;
  else
    delete from public.barangay_adjacency
    where area_id = old.neighbor_area_id and neighbor_area_id = old.area_id;
    return old;
  end if;
end;
$$;

create trigger barangay_adjacency_mirror
after insert or delete on public.barangay_adjacency
for each row execute function public.barangay_adjacency_mirror();

-- ---------------------------------------------------------------- Categories, services, tiers

create table public.service_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(btrim(name)) between 1 and 100),
  description text not null default '' check (char_length(description) <= 1000),
  -- BR-02: null means the default rate in app_settings applies.
  commission_rate numeric(5,4) check (commission_rate is null or (commission_rate >= 0 and commission_rate < 1)),
  is_active boolean not null default true
);

comment on table public.service_categories is 'Service categories, for example Aircon Cleaning (REQ-ADM-03).';
comment on column public.service_categories.commission_rate is
  'Commission as a fraction (0.15 = 15 percent). Null means app_settings.default_commission_rate applies (BR-02).';

create table public.services (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.service_categories (id) on delete restrict,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  description text not null default '' check (char_length(description) <= 1000),
  is_active boolean not null default true,
  -- Also serves as the index on category_id.
  constraint services_category_id_name_key unique (category_id, name)
);

comment on table public.services is 'A standardized service within a category (REQ-ADM-03).';

create table public.service_tiers (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references public.services (id) on delete restrict,
  level public.tier_level not null,
  -- BR-01: a fixed price in pesos that includes labor and standard trip.
  price numeric(10,2) not null check (price > 0),
  inclusions text[] not null default '{}',
  exclusions text[] not null default '{}',
  -- BR-03: filled by service_tiers_default_warranty() when not given.
  warranty_days integer not null check (warranty_days between 1 and 365),
  -- BR-03: one tier per level. Also serves as the index on service_id.
  constraint service_tiers_service_id_level_key unique (service_id, level)
);

comment on table public.service_tiers is 'Fixed-price tiers of a service, at most one per level (REQ-CUS-01, BR-01, BR-03).';
comment on column public.service_tiers.inclusions is 'Display lines, read and saved as a whole (ERD decision 6).';

-- BR-03 defaults. A BEFORE trigger runs before the NOT NULL check, so an omitted value is filled in.
create function public.service_tiers_default_warranty()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.warranty_days is null then
    new.warranty_days := case new.level
      when 'basic' then 7
      when 'standard' then 14
      when 'complex' then 30
    end;
  end if;
  return new;
end;
$$;

create trigger service_tiers_default_warranty
before insert or update on public.service_tiers
for each row execute function public.service_tiers_default_warranty();

-- ---------------------------------------------------------------- Privileges

-- Start from nothing and grant only what is needed; RLS below narrows writes to the Admin.
revoke all on public.service_areas, public.barangay_adjacency, public.service_categories,
  public.services, public.service_tiers from anon, authenticated;

grant select, insert, update, delete
  on public.service_areas, public.service_categories, public.services, public.service_tiers
  to authenticated;
-- An adjacency row is a pair of keys: it is added or removed, never edited.
grant select, insert, delete on public.barangay_adjacency to authenticated;

revoke execute on function public.barangay_adjacency_mirror() from public, anon, authenticated;
revoke execute on function public.service_tiers_default_warranty() from public, anon, authenticated;

-- ---------------------------------------------------------------- Row Level Security (SEC-02)

alter table public.service_areas enable row level security;
alter table public.barangay_adjacency enable row level security;
alter table public.service_categories enable row level security;
alter table public.services enable row level security;
alter table public.service_tiers enable row level security;

-- service_areas
create policy "service_areas: signed-in users read active"
on public.service_areas for select to authenticated
using (is_active);

create policy "service_areas: coordinators and admins read all"
on public.service_areas for select to authenticated
using (public.current_app_role() in ('coordinator', 'admin'));

create policy "service_areas: admin inserts"
on public.service_areas for insert to authenticated
with check (public.is_admin());

create policy "service_areas: admin updates"
on public.service_areas for update to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "service_areas: admin deletes"
on public.service_areas for delete to authenticated
using (public.is_admin());

-- barangay_adjacency: readable by all signed-in users, editable only by the Admin (SRS Section 6).
create policy "barangay_adjacency: signed-in users read"
on public.barangay_adjacency for select to authenticated
using (true);

create policy "barangay_adjacency: admin inserts"
on public.barangay_adjacency for insert to authenticated
with check (public.is_admin());

create policy "barangay_adjacency: admin deletes"
on public.barangay_adjacency for delete to authenticated
using (public.is_admin());

-- service_categories
create policy "service_categories: signed-in users read active"
on public.service_categories for select to authenticated
using (is_active);

create policy "service_categories: coordinators and admins read all"
on public.service_categories for select to authenticated
using (public.current_app_role() in ('coordinator', 'admin'));

create policy "service_categories: admin inserts"
on public.service_categories for insert to authenticated
with check (public.is_admin());

create policy "service_categories: admin updates"
on public.service_categories for update to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "service_categories: admin deletes"
on public.service_categories for delete to authenticated
using (public.is_admin());

-- services
create policy "services: signed-in users read active"
on public.services for select to authenticated
using (is_active);

create policy "services: coordinators and admins read all"
on public.services for select to authenticated
using (public.current_app_role() in ('coordinator', 'admin'));

create policy "services: admin inserts"
on public.services for insert to authenticated
with check (public.is_admin());

create policy "services: admin updates"
on public.services for update to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "services: admin deletes"
on public.services for delete to authenticated
using (public.is_admin());

-- service_tiers: prices are public to signed-in users (REQ-CUS-01); a tier of an inactive
-- service is unreachable from the catalog because the service itself is hidden.
create policy "service_tiers: signed-in users read"
on public.service_tiers for select to authenticated
using (true);

create policy "service_tiers: admin inserts"
on public.service_tiers for insert to authenticated
with check (public.is_admin());

create policy "service_tiers: admin updates"
on public.service_tiers for update to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "service_tiers: admin deletes"
on public.service_tiers for delete to authenticated
using (public.is_admin());

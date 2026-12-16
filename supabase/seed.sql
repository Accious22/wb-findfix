-- seed.sql
-- FF-17 (Seed data and test accounts): the seed data part. The test accounts are created by
-- scripts/supabase/seed-test-accounts.mjs, because accounts need the Supabase Auth API.
-- Fills the catalog tables from migration 0002: service_areas, barangay_adjacency,
-- service_categories, services, service_tiers.
--
-- How to run: Supabase dashboard, SQL Editor, paste this whole file, Run. Needs 0001 and 0002.
-- See docs/testing/test-accounts-and-seed-data.md.
--
-- For development and test projects. Categories, services, and prices are the same as
-- lib/mock-data.ts so screens show the same catalog before and after they switch to live
-- data. They are placeholders until the Admin sets the real catalog (FF-22).
--
-- Safe to run more than once: every insert skips rows that already exist (matched by name),
-- so it never overwrites a change the Admin made in the app.
--
-- Undo (removes only the seeded rows; fails if a job already uses them, which is intended):
--   delete from public.service_tiers t using public.services s
--     where t.service_id = s.id and s.name in ('Split-type Aircon Cleaning', 'Leak Repair',
--       'Outlet and Switch Repair', 'Computer Diagnosis and Repair');
--   delete from public.services where name in ('Split-type Aircon Cleaning', 'Leak Repair',
--     'Outlet and Switch Repair', 'Computer Diagnosis and Repair');
--   delete from public.service_categories where name in ('Aircon Cleaning', 'Plumbing',
--     'Electrical Repair', 'Computer Troubleshooting');
--   update public.profiles set area_id = null where area_id in
--     (select id from public.service_areas where city = 'Cabuyao');
--   delete from public.service_areas where city = 'Cabuyao';  -- also removes their adjacency rows

begin;

-- ---------------------------------------------------------------- Service areas (barangays)

-- The 18 barangays of Cabuyao, Laguna (the assumed pilot city).
-- TO CONFIRM by the team: the list and the spelling of each name.
insert into public.service_areas (name, city)
values
  ('Baclaran', 'Cabuyao'),
  ('Banay-Banay', 'Cabuyao'),
  ('Banlic', 'Cabuyao'),
  ('Bigaa', 'Cabuyao'),
  ('Butong', 'Cabuyao'),
  ('Casile', 'Cabuyao'),
  ('Diezmo', 'Cabuyao'),
  ('Gulod', 'Cabuyao'),
  ('Mamatid', 'Cabuyao'),
  ('Marinig', 'Cabuyao'),
  ('Niugan', 'Cabuyao'),
  ('Pittland', 'Cabuyao'),
  ('Pulo', 'Cabuyao'),
  ('Sala', 'Cabuyao'),
  ('San Isidro', 'Cabuyao'),
  ('Poblacion Uno', 'Cabuyao'),
  ('Poblacion Dos', 'Cabuyao'),
  ('Poblacion Tres', 'Cabuyao')
on conflict (name, city) do nothing;

-- Neighboring barangays for BR-06 proximity. Write each pair once: the trigger from 0002
-- stores the other direction. A name that is not in the list above stops the whole seed.
--
-- TO CONFIRM by the team: the list is empty on purpose. A wrong pair gives a technician a
-- proximity score they should not have, so add only pairs someone has checked on a map.
-- Add lines like:   array['Pulo', 'Banlic'],
do $$
declare
  pairs text[][] := array[
    -- array['Pulo', 'Banlic'],
    array[null, null]
  ]::text[][];
  pair text[];
  a uuid;
  b uuid;
begin
  foreach pair slice 1 in array pairs loop
    continue when pair[1] is null;
    select id into a from public.service_areas where city = 'Cabuyao' and name = pair[1];
    select id into b from public.service_areas where city = 'Cabuyao' and name = pair[2];
    if a is null or b is null then
      raise exception 'Unknown barangay in adjacency pair (%, %)', pair[1], pair[2];
    end if;
    insert into public.barangay_adjacency (area_id, neighbor_area_id)
    values (a, b)
    on conflict do nothing;
  end loop;
end;
$$;

-- ---------------------------------------------------------------- Categories

-- commission_rate null = the default rate applies (BR-02). Electrical uses 18 percent, as in
-- the mock data, so both cases can be tested.
insert into public.service_categories (name, description, commission_rate)
values
  ('Aircon Cleaning', 'Window and split-type aircon care.', null),
  ('Plumbing', 'Leaks, clogs, and fixture repair.', null),
  ('Electrical Repair', 'Outlets, switches, and wiring faults.', 0.18),
  ('Computer Troubleshooting', 'Laptop and desktop diagnosis and repair.', null)
on conflict (name) do nothing;

-- ---------------------------------------------------------------- Services

insert into public.services (category_id, name, description)
select c.id, v.name, v.description
from (
  values
    ('Aircon Cleaning', 'Split-type Aircon Cleaning', 'Indoor and outdoor unit cleaning.'),
    ('Plumbing', 'Leak Repair', 'Faucet, pipe, and toilet leaks.'),
    ('Electrical Repair', 'Outlet and Switch Repair', 'Replace or repair outlets and switches.'),
    ('Computer Troubleshooting', 'Computer Diagnosis and Repair', 'Slow, crashing, or non-booting computers.')
) as v (category, name, description)
join public.service_categories c on c.name = v.category
on conflict (category_id, name) do nothing;

-- ---------------------------------------------------------------- Tiers

-- warranty_days is left out, so 0002 fills the BR-03 defaults: basic 7, standard 14, complex 30.
insert into public.service_tiers (service_id, level, price, inclusions, exclusions)
select s.id, v.level::public.tier_level, v.price, v.inclusions, v.exclusions
from (
  values
    ('Split-type Aircon Cleaning', 'basic', 800.00,
      array['Filter and cover cleaning', 'Visual check'], array['Freon refill', 'Parts']),
    ('Split-type Aircon Cleaning', 'standard', 1500.00,
      array['Chemical wash of indoor unit', 'Outdoor unit cleaning', 'Drain line flush'], array['Freon refill', 'Parts']),
    ('Split-type Aircon Cleaning', 'complex', 2800.00,
      array['Full overhaul of indoor and outdoor units', 'Pressure check'], array['Parts']),
    ('Leak Repair', 'basic', 500.00,
      array['One faucet or fitting', 'Washer replacement'], array['Pipe replacement', 'Parts over 200 pesos']),
    ('Leak Repair', 'standard', 1200.00,
      array['Up to three fixtures', 'Exposed pipe repair'], array['Concealed pipes', 'Parts']),
    ('Outlet and Switch Repair', 'basic', 500.00,
      array['One outlet or switch'], array['Rewiring', 'Parts']),
    ('Outlet and Switch Repair', 'standard', 1100.00,
      array['Up to four outlets or switches', 'Circuit test'], array['Panel work', 'Parts']),
    ('Computer Diagnosis and Repair', 'basic', 400.00,
      array['Diagnosis', 'Software cleanup'], array['Data recovery', 'Parts']),
    ('Computer Diagnosis and Repair', 'standard', 900.00,
      array['Diagnosis', 'OS reinstall with driver setup'], array['Data recovery', 'Parts'])
) as v (service, level, price, inclusions, exclusions)
join public.services s on s.name = v.service
on conflict (service_id, level) do nothing;

commit;

-- ---------------------------------------------------------------- Check

-- Expected after the first run: 18 areas, 4 categories, 4 services, 9 tiers.
select
  (select count(*) from public.service_areas where city = 'Cabuyao') as areas,
  (select count(*) from public.barangay_adjacency) as adjacency_rows,
  (select count(*) from public.service_categories) as categories,
  (select count(*) from public.services) as services,
  (select count(*) from public.service_tiers) as tiers;

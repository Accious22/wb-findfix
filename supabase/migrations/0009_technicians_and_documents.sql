-- FF-35: technician tables and private document storage (SRS v1.1 Section 6; REQ-TEC-01,
-- REQ-COR-01, BR-06, SEC-02, SEC-05, SEC-07).
--
-- * technicians (one row per applicant or technician, keyed by profile), technician_skills,
--   technician_service_areas, and technician_documents, as in docs/diagrams/erd.md.
-- * A technician is an applicant until a Coordinator or Admin approves them. Applicants keep the
--   Customer role (registration never sets a role, 0001); approval gives them the Technician role.
-- * BR-06 proximity: home_area_id is always one of the technician's service areas. Setting the
--   home barangay adds it to the service areas, and the home barangay cannot be removed from them.
-- * Writes go through two checked functions: submit_technician_application() for applicants
--   (FF-30) and set_technician_status() for Coordinators and Admins (FF-31). Documents are
--   recorded by the owner after uploading to the private bucket.
-- * status_reason (not in the ERD) holds the Coordinator's reason for a rejection, suspension,
--   or deactivation, shown to the technician (REQ-COR-01).
-- * Storage: private bucket technician-documents, JPG, PNG, or PDF up to 5 MB, one folder per
--   technician (<profile id>/...). Files are read through short-lived signed URLs (SEC-07).
-- * PM decision (January 2, 2027): jobs.technician_id and availability_slots.technician_id now
--   point to technicians(profile_id) instead of profiles(id). Existing technician accounts get an
--   Active record first, serving every active barangay and category, which is what they did
--   before matching existed (FF-36).
-- * Technician status changes are audit-logged (REQ-ADM-05). audit_column_change() now also
--   reads profile_id as the record id.
-- * Approval is a second way a role changes (besides assign_role() in 0001): it promotes a
--   Customer applicant to Technician, and never touches a Coordinator or Admin account.
--   assign_role(x, 'technician') still works for the Admin (FF-85 screen), but such an account
--   has no technicians row, so it gets no availability, jobs, or offers until it is approved
--   through an application. Approval is the normal path.
-- * Suspension and deactivation keep the Technician role (they still read their own jobs), so
--   slot_is_available() from 0006 is replaced to count only Active technicians.
-- * Assigning a job checks the new technician in a trigger, only when technician_id changes, so a
--   Coordinator can still cancel or re-status a suspended technician's existing jobs.
--
-- Rollback (in this order):
--   alter table public.jobs drop constraint jobs_technician_id_fkey;
--   alter table public.jobs add constraint jobs_technician_id_fkey foreign key (technician_id)
--     references public.profiles (id) on delete restrict;
--   alter table public.availability_slots drop constraint availability_slots_technician_id_fkey;
--   alter table public.availability_slots add constraint availability_slots_technician_id_fkey
--     foreign key (technician_id) references public.profiles (id) on delete cascade;
--   restore the 0003 policy "jobs: coordinators and admins update status and technician";
--   drop trigger jobs_technician_must_be_active on public.jobs;
--   drop function public.jobs_technician_must_be_active();
--   re-create slot_is_available() from 0006;
--   drop policy "technician documents: ..." on storage.objects (all four below);
--   delete from storage.buckets where id = 'technician-documents';  -- only when empty
--   drop function public.set_technician_status(uuid, public.technician_status, text);
--   drop function public.submit_technician_application(uuid, uuid[], uuid[], integer, text);
--   drop table public.technician_documents, public.technician_service_areas,
--     public.technician_skills, public.technicians;
--   drop function public.technician_home_area_in_areas(), public.technician_keep_home_area(),
--     public.technician_documents_reviewed();
--   drop type public.document_type, public.technician_status;
--   re-create audit_column_change() from 0005.

create type public.technician_status as enum ('pending', 'rejected', 'active', 'suspended', 'inactive');
create type public.document_type as enum ('government_id', 'certificate', 'other');

create table public.technicians (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  status public.technician_status not null default 'pending',
  home_area_id uuid not null references public.service_areas (id) on delete restrict,
  experience_years smallint not null default 0 check (experience_years between 0 and 60),
  bio text check (char_length(bio) <= 1000),
  status_reason text check (char_length(status_reason) <= 500),
  approved_by uuid references public.profiles (id) on delete set null,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.technicians is 'Technician applicants and vetted technicians (REQ-TEC-01, REQ-COR-01). Only Active technicians are matched (BR-06).';
comment on column public.technicians.home_area_id is 'Home barangay for BR-06 proximity; always one of the technician''s service areas.';
comment on column public.technicians.approved_at is 'First approval; BR-06 tie-break (earlier approval first).';

create index technicians_status_idx on public.technicians (status);
create index technicians_home_area_id_idx on public.technicians (home_area_id);

create table public.technician_skills (
  technician_id uuid not null references public.technicians (profile_id) on delete cascade,
  category_id uuid not null references public.service_categories (id) on delete restrict,
  primary key (technician_id, category_id)
);

create index technician_skills_category_id_idx on public.technician_skills (category_id);

create table public.technician_service_areas (
  technician_id uuid not null references public.technicians (profile_id) on delete cascade,
  area_id uuid not null references public.service_areas (id) on delete restrict,
  primary key (technician_id, area_id)
);

create index technician_service_areas_area_id_idx on public.technician_service_areas (area_id);

create table public.technician_documents (
  id uuid primary key default gen_random_uuid(),
  technician_id uuid not null references public.technicians (profile_id) on delete cascade,
  doc_type public.document_type not null,
  -- The object path in the technician-documents bucket, inside the technician's own folder.
  storage_path text not null unique
    check (char_length(storage_path) <= 300 and storage_path like technician_id::text || '/%'),
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  uploaded_at timestamptz not null default now()
);

create index technician_documents_technician_id_idx on public.technician_documents (technician_id);

create trigger technicians_set_updated_at
before update on public.technicians
for each row execute function public.set_updated_at();

-- BR-06: setting a home barangay adds it to the service areas.
create function public.technician_home_area_in_areas()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.technician_service_areas (technician_id, area_id)
  values (new.profile_id, new.home_area_id)
  on conflict do nothing;
  return null;
end;
$$;

create trigger technicians_home_area_in_areas
after insert or update of home_area_id on public.technicians
for each row execute function public.technician_home_area_in_areas();

-- BR-06: the home barangay cannot be removed from the service areas while it is home. When the
-- technician row itself is being deleted, the cascade no longer sees it and is allowed.
create function public.technician_keep_home_area()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.technicians t
    where t.profile_id = old.technician_id and t.home_area_id = old.area_id
  ) then
    raise exception 'The home barangay must stay in the service areas' using errcode = '23514';
  end if;
  return old;
end;
$$;

create trigger technician_service_areas_keep_home
before delete on public.technician_service_areas
for each row execute function public.technician_keep_home_area();

create trigger technician_service_areas_no_update
before update on public.technician_service_areas
for each row execute function public.technician_keep_home_area();

-- Reviewing a document records who reviewed it.
create function public.technician_documents_reviewed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.reviewed_at is distinct from old.reviewed_at then
    new.reviewed_by := (select auth.uid());
  end if;
  return new;
end;
$$;

create trigger technician_documents_reviewed
before update on public.technician_documents
for each row execute function public.technician_documents_reviewed();

-- Row-level security (SEC-02).
alter table public.technicians enable row level security;
alter table public.technician_skills enable row level security;
alter table public.technician_service_areas enable row level security;
alter table public.technician_documents enable row level security;

revoke all on public.technicians, public.technician_skills, public.technician_service_areas,
  public.technician_documents from anon, authenticated;
grant select on public.technicians, public.technician_skills, public.technician_service_areas,
  public.technician_documents to authenticated;
grant insert, delete on public.technician_documents to authenticated;
grant update (reviewed_at) on public.technician_documents to authenticated;
grant all on public.technicians, public.technician_skills, public.technician_service_areas,
  public.technician_documents to service_role;

create policy "technicians: read own"
on public.technicians for select to authenticated
using (profile_id = (select auth.uid()));

create policy "technicians: coordinators and admins read all"
on public.technicians for select to authenticated
using (public.current_app_role() in ('coordinator', 'admin'));

create policy "technician_skills: read own"
on public.technician_skills for select to authenticated
using (technician_id = (select auth.uid()));

create policy "technician_skills: coordinators and admins read all"
on public.technician_skills for select to authenticated
using (public.current_app_role() in ('coordinator', 'admin'));

create policy "technician_service_areas: read own"
on public.technician_service_areas for select to authenticated
using (technician_id = (select auth.uid()));

create policy "technician_service_areas: coordinators and admins read all"
on public.technician_service_areas for select to authenticated
using (public.current_app_role() in ('coordinator', 'admin'));

create policy "technician_documents: read own"
on public.technician_documents for select to authenticated
using (technician_id = (select auth.uid()));

create policy "technician_documents: coordinators and admins read all"
on public.technician_documents for select to authenticated
using (public.current_app_role() in ('coordinator', 'admin'));

create policy "technician_documents: owner records own upload"
on public.technician_documents for insert to authenticated
with check (technician_id = (select auth.uid()) and reviewed_at is null);

create policy "technician_documents: owner removes unreviewed"
on public.technician_documents for delete to authenticated
using (technician_id = (select auth.uid()) and reviewed_at is null);

create policy "technician_documents: coordinators and admins review"
on public.technician_documents for update to authenticated
using (public.current_app_role() in ('coordinator', 'admin'))
with check (public.current_app_role() in ('coordinator', 'admin'));

-- REQ-TEC-01: an applicant submits or re-submits (after a rejection) their application. The
-- caller is the applicant; skills and areas replace any earlier ones.
create function public.submit_technician_application(
  p_home_area uuid,
  p_areas uuid[],
  p_skills uuid[],
  p_experience_years integer,
  p_bio text default null
)
returns public.technician_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
  current_status public.technician_status;
  all_areas uuid[];
begin
  if public.current_app_role() is null or public.current_app_role() not in ('customer', 'technician') then
    raise exception 'not_applicant' using errcode = 'P0001', detail = 'Only a customer or technician account can apply.';
  end if;

  select t.status into current_status from public.technicians t where t.profile_id = caller for update;
  if current_status in ('active', 'suspended', 'inactive') then
    raise exception 'already_technician' using errcode = 'P0001', detail = 'This account is already a technician.';
  end if;

  all_areas := array(select distinct a from unnest(coalesce(p_areas, '{}') || p_home_area) a where a is not null);
  if p_home_area is null or cardinality(all_areas) = 0 or cardinality(all_areas) > 30
    or exists (
      select 1 from unnest(all_areas) a
      where not exists (select 1 from public.service_areas s where s.id = a and s.is_active)
    ) then
    raise exception 'invalid_areas' using errcode = 'P0001', detail = 'Choose active barangays, including your home barangay.';
  end if;

  if coalesce(cardinality(p_skills), 0) = 0 or cardinality(p_skills) > 20
    or exists (
      select 1 from unnest(p_skills) c
      where not exists (select 1 from public.service_categories s where s.id = c and s.is_active)
    ) then
    raise exception 'invalid_skills' using errcode = 'P0001', detail = 'Choose at least one active service category.';
  end if;

  if p_experience_years is null or p_experience_years not between 0 and 60 then
    raise exception 'invalid_experience' using errcode = 'P0001', detail = 'Years of experience must be 0 to 60.';
  end if;

  if char_length(coalesce(p_bio, '')) > 1000 then
    raise exception 'bio_too_long' using errcode = 'P0001', detail = 'Keep the description under 1000 characters.';
  end if;

  insert into public.technicians (profile_id, status, home_area_id, experience_years, bio)
  values (caller, 'pending', p_home_area, p_experience_years, nullif(btrim(p_bio), ''))
  on conflict (profile_id) do update
    set status = 'pending',
        home_area_id = excluded.home_area_id,
        experience_years = excluded.experience_years,
        bio = excluded.bio,
        status_reason = null
    -- Never send an approved technician back to pending (a resubmit racing an approval).
    where public.technicians.status in ('pending', 'rejected');
  if not found then
    raise exception 'already_technician' using errcode = 'P0001', detail = 'This account is already a technician.';
  end if;

  delete from public.technician_service_areas
  where technician_id = caller and area_id <> p_home_area and area_id <> all (all_areas);
  insert into public.technician_service_areas (technician_id, area_id)
  select caller, a from unnest(all_areas) a
  on conflict do nothing;

  delete from public.technician_skills where technician_id = caller;
  insert into public.technician_skills (technician_id, category_id)
  select distinct caller, c from unnest(p_skills) c;

  return 'pending';
end;
$$;

-- REQ-COR-01: a Coordinator or Admin approves or rejects an application, or sets a technician
-- Active, Suspended, or Inactive. A reason is required for rejecting, suspending, and
-- deactivating. The first approval records who approved and gives the account the Technician role.
create function public.set_technician_status(
  p_technician uuid,
  p_status public.technician_status,
  p_reason text default null
)
returns public.technician_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
  current_status public.technician_status;
  first_approval boolean;
  reason text := nullif(btrim(coalesce(p_reason, '')), '');
begin
  if public.current_app_role() is null or public.current_app_role() not in ('coordinator', 'admin') then
    raise exception 'not_staff' using errcode = '42501', detail = 'Only a Coordinator or Admin can change a technician''s status.';
  end if;
  if p_technician = caller then
    raise exception 'own_record' using errcode = '42501', detail = 'You cannot change your own technician status.';
  end if;

  select t.status, t.approved_at is null into current_status, first_approval
  from public.technicians t where t.profile_id = p_technician
  for update;
  if not found then
    raise exception 'technician_not_found' using errcode = 'P0002';
  end if;

  if not (
    (current_status = 'pending' and p_status in ('active', 'rejected'))
    or (current_status = 'active' and p_status in ('suspended', 'inactive'))
    or (current_status = 'suspended' and p_status in ('active', 'inactive'))
    or (current_status = 'inactive' and p_status = 'active')
  ) then
    raise exception 'invalid_transition' using errcode = 'P0001',
      detail = format('A %s technician cannot be set to %s.', current_status, p_status);
  end if;

  -- Approval must never demote staff (REQ-ADM-02: only the Admin changes staff roles).
  if p_status = 'active' and exists (
    select 1 from public.user_roles ur
    where ur.user_id = p_technician and ur.role in ('coordinator', 'admin')
  ) then
    raise exception 'staff_account' using errcode = 'P0001',
      detail = 'This account is a Coordinator or Admin. Change its role first.';
  end if;
  if p_status = 'active' and not exists (
    select 1 from public.profiles p where p.id = p_technician and p.is_active
  ) then
    raise exception 'account_inactive' using errcode = 'P0001',
      detail = 'This account is deactivated. Reactivate it in Admin > Users first.';
  end if;

  if p_status in ('rejected', 'suspended', 'inactive') and reason is null then
    raise exception 'reason_required' using errcode = 'P0001', detail = 'Give a reason.';
  end if;
  if char_length(coalesce(reason, '')) > 500 then
    raise exception 'reason_too_long' using errcode = 'P0001', detail = 'Keep the reason under 500 characters.';
  end if;

  update public.technicians
  set status = p_status,
      status_reason = case when p_status = 'active' then null else reason end,
      approved_by = case when p_status = 'active' and first_approval then caller else approved_by end,
      approved_at = case when p_status = 'active' and first_approval then now() else approved_at end
  where profile_id = p_technician;

  if p_status = 'active' then
    update public.user_roles
    set role = 'technician', assigned_by = caller, assigned_at = now()
    where user_id = p_technician and role = 'customer';
  end if;

  return p_status;
end;
$$;

revoke execute on function public.submit_technician_application(uuid, uuid[], uuid[], integer, text) from public, anon;
revoke execute on function public.set_technician_status(uuid, public.technician_status, text) from public, anon;
grant execute on function public.submit_technician_application(uuid, uuid[], uuid[], integer, text) to authenticated;
grant execute on function public.set_technician_status(uuid, public.technician_status, text) to authenticated;
revoke execute on function public.technician_home_area_in_areas() from public, anon, authenticated;
revoke execute on function public.technician_keep_home_area() from public, anon, authenticated;
revoke execute on function public.technician_documents_reviewed() from public, anon, authenticated;

-- Audit: record_id falls back to profile_id for tables keyed by profile (technicians).
create or replace function public.audit_column_change()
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
    coalesce(n ->> 'id', n ->> 'user_id', n ->> 'profile_id')::uuid,
    old_data,
    new_data
  );
  return null;
end;
$$;

revoke execute on function public.audit_column_change() from public, anon, authenticated;

create trigger audit_technicians_status
after update of status on public.technicians
for each row execute function public.audit_column_change('technician_status_change', 'status');

-- Private document bucket (SEC-07): JPG, PNG, or PDF, at most 5 MB.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('technician-documents', 'technician-documents', false, 5242880,
        array['image/jpeg', 'image/png', 'application/pdf'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Each technician uses only their own folder; Coordinators and Admins can read every file.
create policy "technician documents: owner uploads to own folder"
on storage.objects for insert to authenticated
with check (bucket_id = 'technician-documents' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "technician documents: owner reads own"
on storage.objects for select to authenticated
using (bucket_id = 'technician-documents' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- A reviewed document's file stays, like its record (technician_documents delete policy).
create policy "technician documents: owner deletes own"
on storage.objects for delete to authenticated
using (
  bucket_id = 'technician-documents'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and not exists (
    select 1 from public.technician_documents d
    where d.storage_path = storage.objects.name and d.reviewed_at is not null
  )
);

create policy "technician documents: coordinators and admins read"
on storage.objects for select to authenticated
using (bucket_id = 'technician-documents' and public.current_app_role() in ('coordinator', 'admin'));

-- Existing technician accounts become Active technicians serving every active barangay and
-- category, as they did before matching existed, so no job or availability row is left behind.
-- Home barangay: their profile barangay if active, else the first active barangay by name.
insert into public.technicians (profile_id, status, home_area_id, approved_at)
select ur.user_id, 'active',
       coalesce(
         (select s.id from public.service_areas s where s.id = p.area_id and s.is_active),
         (select s.id from public.service_areas s where s.is_active order by s.name, s.id limit 1)
       ),
       now()
from public.user_roles ur
join public.profiles p on p.id = ur.user_id
where ur.role = 'technician'
  and exists (select 1 from public.service_areas s where s.is_active)
on conflict (profile_id) do nothing;

insert into public.technician_service_areas (technician_id, area_id)
select t.profile_id, s.id
from public.technicians t cross join public.service_areas s
where s.is_active
on conflict do nothing;

insert into public.technician_skills (technician_id, category_id)
select t.profile_id, c.id
from public.technicians t cross join public.service_categories c
where c.is_active
on conflict do nothing;

-- PM decision (January 2, 2027): technician foreign keys point to technicians. Fails here, with
-- the row named, if a job or availability row belongs to a user who is not a technician.
alter table public.jobs drop constraint jobs_technician_id_fkey;
alter table public.jobs add constraint jobs_technician_id_fkey
  foreign key (technician_id) references public.technicians (profile_id) on delete restrict;

alter table public.availability_slots drop constraint availability_slots_technician_id_fkey;
alter table public.availability_slots add constraint availability_slots_technician_id_fkey
  foreign key (technician_id) references public.technicians (profile_id) on delete cascade;

-- REQ-COR-02: manual assignment only to an Active technician with an active account.
drop policy "jobs: coordinators and admins update status and technician" on public.jobs;
create policy "jobs: coordinators and admins update status and technician"
on public.jobs for update to authenticated
using (public.current_app_role() in ('coordinator', 'admin'))
with check (public.current_app_role() in ('coordinator', 'admin'));

-- The new technician must be Active with an active account. Checked only when technician_id
-- changes, so a suspended technician's existing jobs can still be cancelled or re-statused.
create function public.jobs_technician_must_be_active()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.technician_id is not null
    and (tg_op = 'INSERT' or new.technician_id is distinct from old.technician_id)
    and not exists (
      select 1
      from public.technicians t
      join public.profiles p on p.id = t.profile_id
      where t.profile_id = new.technician_id and t.status = 'active' and p.is_active
    ) then
    raise exception 'technician_not_active' using errcode = '23514',
      detail = 'Jobs can be assigned only to an Active technician.';
  end if;
  return new;
end;
$$;

revoke execute on function public.jobs_technician_must_be_active() from public, anon, authenticated;

create trigger jobs_technician_must_be_active
before insert or update of technician_id on public.jobs
for each row execute function public.jobs_technician_must_be_active();

-- 0006 counted every user with the Technician role. Suspended and inactive technicians keep that
-- role, so count only Active technicians; otherwise slots open that nobody can be assigned.
-- Skill and barangay filters come with matching (FF-36).
create or replace function public.slot_is_available(p_date date, p_start time, p_end time, p_ignore_job uuid default null)
returns boolean
language sql
stable
security definer
set search_path = ''
as $fn$
  with free_technicians as (
    select t.profile_id as user_id
    from public.technicians t
    join public.profiles p on p.id = t.profile_id and p.is_active
    where t.status = 'active'
      -- a window covers the whole slot
      and exists (
        select 1 from public.availability_slots w
        where w.technician_id = t.profile_id
          and not w.is_blocked
          and (w.day_of_week = extract(dow from p_date) or w.specific_date = p_date)
          and w.start_time <= p_start and w.end_time >= p_end
      )
      -- the date is not blocked
      and not exists (
        select 1 from public.availability_slots b
        where b.technician_id = t.profile_id and b.is_blocked and b.specific_date = p_date
      )
      -- no overlapping job (REQ-BKG-05)
      and not exists (
        select 1 from public.jobs j
        where j.technician_id = t.profile_id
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
$fn$;

revoke execute on function public.slot_is_available(date, time, time, uuid) from public, anon, authenticated;

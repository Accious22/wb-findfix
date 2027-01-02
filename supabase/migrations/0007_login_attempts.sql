-- 0007_login_attempts.sql
-- FF-28 (Login lockout and rate limiting): the login_attempts table.
-- SRS v1.1: SEC-03 (exponential backoff per email and IP address), Section 6 (login_attempts has
-- RLS enabled with no client policies: only server code reads or writes it). ERD v1 login_attempts.
--
-- Design notes:
-- * One row per failed sign-in: the email (lowercased, not a foreign key, so unknown emails are
--   tracked too and the table does not reveal which accounts exist) and the client IP address.
-- * The backoff is computed in server code (lib/login-lockout.ts) from the failures of one
--   email + IP pair, so failures from one address never lock the user out on another (SEC-03).
--   A successful sign-in deletes that pair's rows.
-- * No client role can read or write the table, not even a signed-in Admin. Server code uses
--   the secret key (lib/supabase-admin.ts, SEC-06).
-- * Rows older than 24 hours no longer count (lib/login-lockout.ts). They may be deleted at any
--   time; the index keeps the per-pair lookup fast either way (PER-02).
--
-- Rollback:
--   drop table if exists public.login_attempts;

create table public.login_attempts (
  id bigint generated always as identity primary key,
  email text not null check (email = lower(email) and char_length(email) between 3 and 320),
  ip_address inet not null,
  attempted_at timestamptz not null default now()
);

comment on table public.login_attempts is
  'Failed sign-ins per email and IP address for the SEC-03 backoff. Server code only.';

create index login_attempts_email_ip_time_idx
on public.login_attempts (email, ip_address, attempted_at desc);

alter table public.login_attempts enable row level security;

-- No policies: anon and authenticated get nothing. The secret key (service_role) bypasses RLS.
revoke all on public.login_attempts from anon, authenticated;

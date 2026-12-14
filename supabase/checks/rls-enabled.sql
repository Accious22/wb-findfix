-- FF-16: RLS check for schema v1 (SEC-02). Read-only: it changes nothing.
-- Run in the Supabase SQL Editor after applying the migrations.
--
-- Query 1 lists every table in the public schema with its RLS status and policy count.
-- Pass: every row shows rls_enabled = true, and every table except login_attempts has at
-- least one policy (login_attempts is server-only by design, SRS Section 6).

select
  c.relname as table_name,
  c.relrowsecurity as rls_enabled,
  count(p.polname) as policies
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
left join pg_policy p on p.polrelid = c.oid
where n.nspname = 'public'
  and c.relkind = 'r'
group by c.relname, c.relrowsecurity
order by c.relrowsecurity, c.relname;

-- Query 2: tables WITHOUT RLS. Pass: no rows.
select c.relname as table_without_rls
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relkind = 'r'
  and not c.relrowsecurity;

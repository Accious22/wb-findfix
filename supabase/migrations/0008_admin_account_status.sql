-- 0008_admin_account_status.sql
-- FF-85 (Admin user management). SRS v1.1: REQ-ADM-01 (the Admin creates, updates, and
-- deactivates accounts), REQ-ADM-02, REQ-ADM-05 (audit), SEC-02.
--
-- Design notes:
-- * set_account_active() is the only way to deactivate or reactivate an account. Only an active
--   Admin may call it, never on their own account, so at least one active Admin always remains.
-- * It runs with the Admin's own session, so the audit trigger of 0005 (account_status_change)
--   records the Admin as the actor. Role changes keep using assign_role() from 0001, which is
--   audited the same way (role_change).
-- * A deactivated account loses every role-based permission at once: current_app_role() and
--   is_admin() return null and false for it (0001), and the proxy treats it as signed out.
--   The server action also bans the account in Supabase Auth, so it cannot sign in at all
--   (app/(modules)/admin/users/actions.ts).
--
-- Rollback:
--   drop function if exists public.set_account_active(uuid, boolean);

create function public.set_account_active(target_user uuid, active boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only an Admin can activate or deactivate accounts' using errcode = '42501';
  end if;
  if target_user = (select auth.uid()) then
    raise exception 'An Admin cannot deactivate their own account' using errcode = '42501';
  end if;
  if active is null then
    raise exception 'active must be true or false' using errcode = '22004';
  end if;

  update public.profiles set is_active = active where id = target_user;
  if not found then
    raise exception 'No such account' using errcode = 'P0002';
  end if;
end;
$$;

revoke execute on function public.set_account_active(uuid, boolean) from public, anon;
grant execute on function public.set_account_active(uuid, boolean) to authenticated;

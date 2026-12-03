-- Lets the app learn whether the signed-in person is staff (and which kind)
-- before they have completed two-step verification, so it can send them to
-- the verification screen. It returns only the caller's own role.
create or replace function public.staff_role()
returns text
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select a.role from public.admin_users a where a.user_id = auth.uid();
$$;
revoke all on function public.staff_role() from public, anon;
grant execute on function public.staff_role() to authenticated;

-- Staff powers now require a two-step verified session (authenticator app).
-- Every staff permission in the database goes through these two functions, so
-- a stolen password alone (a session that has not passed the code check) gets
-- no staff access at all.
begin;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select auth.uid() is not null
    and coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
    and exists (select 1 from public.admin_users a where a.user_id = auth.uid());
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select auth.uid() is not null
    and coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
    and exists (select 1 from public.admin_users a where a.user_id = auth.uid() and a.role = 'super_admin');
$$;

commit;

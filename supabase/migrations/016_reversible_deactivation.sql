-- Deactivating a staff member is now a reversible switch instead of a
-- deletion. Their record, name and history stay; only their access stops.
-- Their open orders are handed to a colleague or released to the waiting
-- list, and the customer is told in the order chat.
begin;

alter table public.admin_users add column if not exists active boolean not null default true;
alter table public.admin_users add column if not exists deactivated_at timestamptz;

-- Every staff permission goes through these, so an inactive account has none.
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select auth.uid() is not null
    and coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
    and exists (select 1 from public.admin_users a where a.user_id = auth.uid() and a.active);
$$;

create or replace function public.is_super_admin()
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select auth.uid() is not null
    and coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
    and exists (select 1 from public.admin_users a where a.user_id = auth.uid() and a.role = 'super_admin' and a.active);
$$;

create or replace function public.staff_role()
returns text language sql stable security definer set search_path = public, pg_temp as $$
  select a.role from public.admin_users a where a.user_id = auth.uid() and a.active;
$$;

-- Staff list, now with status and how many open orders each person holds
drop function if exists public.list_staff();
create or replace function public.list_staff()
returns table (user_id uuid, email text, role text, created_at timestamptz, display_name text, active boolean, open_orders bigint)
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not public.is_super_admin() then raise exception 'Only a super admin can list staff accounts'; end if;
  return query
  select a.user_id, u.email::text, a.role, a.created_at, a.display_name, a.active,
         (select count(*) from public.orders o where o.claimed_by = a.user_id and o.order_status not in ('completed', 'cancelled'))
  from public.admin_users a join auth.users u on u.id = a.user_id
  order by a.active desc, a.created_at desc;
end $$;
revoke all on function public.list_staff() from public, anon;
grant execute on function public.list_staff() to authenticated;

-- Deactivate: hand open orders to a colleague, or release them
create or replace function public.deactivate_staff(target_user_id uuid, reassign_to uuid default null)
returns integer
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  t public.admin_users;
  r public.admin_users;
  o record;
  moved integer := 0;
  new_name text;
begin
  if not public.is_super_admin() then raise exception 'Only a super admin can deactivate staff'; end if;
  if target_user_id = auth.uid() then raise exception 'You can''t deactivate your own account'; end if;
  select * into t from public.admin_users where user_id = target_user_id;
  if t.user_id is null then raise exception 'That person is not a staff member'; end if;
  if not t.active then raise exception 'That account is already deactivated'; end if;
  if t.role = 'super_admin' and not exists (select 1 from public.admin_users a where a.role = 'super_admin' and a.active and a.user_id <> t.user_id) then
    raise exception 'At least one super admin must stay active';
  end if;

  if reassign_to is not null then
    select * into r from public.admin_users where user_id = reassign_to;
    if r.user_id is null or not r.active or r.user_id = t.user_id then
      raise exception 'Choose an active colleague to take over their orders';
    end if;
    new_name := coalesce(nullif(split_part(trim(r.display_name), ' ', 1), ''), 'a team member');
  end if;

  perform set_config('app.system_message', '1', true);
  for o in select id, order_number from public.orders where claimed_by = t.user_id and order_status not in ('completed', 'cancelled') loop
    update public.orders
       set claimed_by = reassign_to, claimed_at = case when reassign_to is null then null else now() end
     where id = o.id;
    insert into public.order_messages (order_id, sender_id, sender_role, body, kind)
    values (o.id, auth.uid(), 'super_admin',
      case when reassign_to is null then 'Your order is being passed to another team member, who will pick it up shortly.'
           else 'Your order is now with ' || new_name || ', who will continue from here.' end,
      'event');
    if reassign_to is not null then
      insert into public.notifications (recipient_user_id, type, order_id, title, body)
      values (reassign_to, 'order_assigned', o.id, 'An order was assigned to you', o.order_number || ' was handed over to you. Read the chat to catch up.');
    end if;
    moved := moved + 1;
  end loop;

  update public.admin_users set active = false, deactivated_at = now() where user_id = t.user_id;
  return moved;
end $$;
revoke all on function public.deactivate_staff(uuid, uuid) from public, anon;
grant execute on function public.deactivate_staff(uuid, uuid) to authenticated;

create or replace function public.reactivate_staff(target_user_id uuid)
returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.is_super_admin() then raise exception 'Only a super admin can reactivate staff'; end if;
  update public.admin_users set active = true, deactivated_at = null where user_id = target_user_id and not active;
  if not found then raise exception 'That account isn''t deactivated'; end if;
end $$;
revoke all on function public.reactivate_staff(uuid) from public, anon;
grant execute on function public.reactivate_staff(uuid) to authenticated;

-- Audit: record the switch
create or replace function public.trg_audit_staff()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if tg_op = 'INSERT' then
    perform public.audit('staff_added', 'staff', null, coalesce(new.display_name, 'A staff member') || ' was added as ' || public.h(new.role), jsonb_build_object('user_id', new.user_id, 'role', new.role));
  elsif tg_op = 'DELETE' then
    perform public.audit('staff_removed', 'staff', null, coalesce(old.display_name, 'A staff member') || ' was removed (' || public.h(old.role) || ')', jsonb_build_object('user_id', old.user_id));
  else
    if old.role is distinct from new.role then
      perform public.audit('role_changed', 'staff', null, coalesce(new.display_name, 'A staff member') || ': role ' || public.h(old.role) || ' → ' || public.h(new.role), jsonb_build_object('user_id', new.user_id));
    end if;
    if old.active is distinct from new.active then
      perform public.audit(case when new.active then 'staff_reactivated' else 'staff_deactivated' end, 'staff', null,
        coalesce(new.display_name, 'A staff member') || case when new.active then ' was reactivated' else ' was deactivated' end, jsonb_build_object('user_id', new.user_id));
    end if;
  end if;
  return coalesce(new, old);
end $$;
drop trigger if exists audit_staff on public.admin_users;
create trigger audit_staff after insert or delete or update of role, active on public.admin_users for each row execute function public.trg_audit_staff();

-- Who is shown by name on an order: unchanged (inactive staff keep their names).
commit;

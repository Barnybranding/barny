-- A super admin can hand an order to a chosen agent: either one waiting in the
-- queue, or one another agent already holds (a transfer).
begin;

create or replace function public.assign_order(target_order_id uuid, assign_to uuid)
returns public.orders
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  o public.orders;
  r public.admin_users;
  prev uuid;
  new_name text;
begin
  if not public.is_super_admin() then raise exception 'Only a super admin can assign orders'; end if;

  select * into o from public.orders where id = target_order_id for update;
  if o.id is null then raise exception 'Order not found'; end if;
  if o.order_status in ('completed', 'cancelled') then raise exception 'This order is already closed'; end if;

  select * into r from public.admin_users where user_id = assign_to;
  if r.user_id is null or not r.active then raise exception 'Choose an active team member'; end if;
  if o.claimed_by is not distinct from assign_to then raise exception 'That person already has this order'; end if;

  prev := o.claimed_by;
  new_name := coalesce(nullif(split_part(trim(r.display_name), ' ', 1), ''), 'a team member');

  perform set_config('app.system_message', '1', true);
  update public.orders set claimed_by = assign_to, claimed_at = now() where id = o.id returning * into o;

  insert into public.order_messages (order_id, sender_id, sender_role, body, kind)
  values (o.id, auth.uid(), 'super_admin',
    case when prev is null then 'Your request is now with ' || new_name || ', who will be in touch shortly.'
         else 'Your order is now with ' || new_name || ', who will continue from here.' end,
    'event');

  insert into public.notifications (recipient_user_id, type, order_id, title, body)
  values (assign_to, 'order_assigned', o.id, 'An order was assigned to you',
          o.order_number || case when prev is null then ' was assigned to you from the waiting list.' else ' was transferred to you. Read the chat to catch up.' end);

  if prev is not null then
    insert into public.notifications (recipient_user_id, type, order_id, title, body)
    values (prev, 'order_reassigned', o.id, 'An order was moved to someone else', o.order_number || ' was transferred to ' || new_name || '.');
  end if;

  return o;
end $$;
revoke all on function public.assign_order(uuid, uuid) from public, anon;
grant execute on function public.assign_order(uuid, uuid) to authenticated;

-- Staff who can be given an order (name and workload), for the picker.
create or replace function public.assignable_staff()
returns table (user_id uuid, display_name text, email text, role text, open_orders bigint)
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not public.is_super_admin() then raise exception 'Only a super admin can list staff'; end if;
  return query
  select a.user_id, a.display_name, u.email::text, a.role,
         (select count(*) from public.orders o where o.claimed_by = a.user_id and o.order_status not in ('completed', 'cancelled'))
  from public.admin_users a join auth.users u on u.id = a.user_id
  where a.active
  order by 5 asc, a.display_name;
end $$;
revoke all on function public.assignable_staff() from public, anon;
grant execute on function public.assignable_staff() to authenticated;

commit;

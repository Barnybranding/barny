-- Staff display names, discounts, a running total, and editable quantities.
--
-- 1. Every staff member gets a display name so chat can say "Agent Ada" or
--    "Admin Marvelous" instead of an anonymous "Agent".
-- 2. The order total now shows as items are priced (priced lines + fees -
--    discounts) instead of staying empty until every line has a price.
-- 3. Discounts: a fixed amount or a percentage of the items, shown to the
--    customer as its own line.
-- 4. Quantities can be reduced and lines removed, by the customer (while the
--    quote is still being agreed) or by the staff member in charge.

begin;

-- ---------------------------------------------------------------
-- 1. Staff display names
-- ---------------------------------------------------------------
alter table public.admin_users add column if not exists display_name text;

update public.admin_users a
   set display_name = coalesce(
     nullif(trim(u.raw_user_meta_data ->> 'full_name'), ''),
     initcap(regexp_replace(split_part(u.email, '@', 1), '[^A-Za-z]+', ' ', 'g'))
   )
  from auth.users u
 where u.id = a.user_id and (a.display_name is null or trim(a.display_name) = '');

drop function if exists public.list_staff();
create or replace function public.list_staff()
returns table (user_id uuid, email text, role text, created_at timestamptz, display_name text)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_super_admin() then
    raise exception 'Only a super admin can list staff accounts';
  end if;
  return query
  select a.user_id, u.email::text, a.role, a.created_at, a.display_name
  from public.admin_users a
  join auth.users u on u.id = a.user_id
  order by a.created_at desc;
end;
$$;
revoke all on function public.list_staff() from public, anon;
grant execute on function public.list_staff() to authenticated;

-- A super admin can rename any staff member; staff can rename themselves.
create or replace function public.set_staff_display_name(target_user_id uuid, new_name text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not (public.is_super_admin() or (auth.uid() = target_user_id and public.is_admin())) then
    raise exception 'You can only change your own name';
  end if;
  if length(trim(coalesce(new_name, ''))) < 2 or length(new_name) > 60 then
    raise exception 'Enter a name between 2 and 60 characters';
  end if;
  update public.admin_users set display_name = trim(new_name) where user_id = target_user_id;
end;
$$;
revoke all on function public.set_staff_display_name(uuid, text) from public, anon;
grant execute on function public.set_staff_display_name(uuid, text) to authenticated;

-- The staff who have worked on an order, by first name. Customers and staff
-- who can see the order may ask; nothing else about the staff is exposed.
create or replace function public.order_staff_names(target_order_id uuid)
returns table (user_id uuid, role text, first_name text)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.can_view_order(target_order_id) then
    raise exception 'Not allowed';
  end if;
  return query
  select a.user_id, a.role,
         coalesce(nullif(split_part(trim(a.display_name), ' ', 1), ''), '') as first_name
  from public.admin_users a
  where a.user_id in (
    select m.sender_id from public.order_messages m where m.order_id = target_order_id
    union
    select o.claimed_by from public.orders o where o.id = target_order_id and o.claimed_by is not null
  );
end;
$$;
revoke all on function public.order_staff_names(uuid) from public, anon;
grant execute on function public.order_staff_names(uuid) to authenticated;

-- ---------------------------------------------------------------
-- 2 + 3. Charges: add discounts; total shows as items are priced
-- ---------------------------------------------------------------
alter table public.order_charges drop constraint if exists order_charges_kind_check;
alter table public.order_charges add constraint order_charges_kind_check
  check (kind in ('delivery', 'other', 'discount'));

alter table public.order_charges add column if not exists discount_type text;
alter table public.order_charges add column if not exists discount_value numeric(14,2);

alter table public.order_charges drop constraint if exists order_charges_discount_shape;
alter table public.order_charges add constraint order_charges_discount_shape check (
  (kind = 'discount'
     and discount_type in ('fixed', 'percent')
     and discount_value is not null and discount_value >= 0
     and (discount_type = 'fixed' or discount_value <= 100))
  or (kind <> 'discount' and discount_type is null and discount_value is null)
);

-- For a discount, "amount" is what is actually taken off. It is worked out
-- here (never typed in), so percentages follow the items as they change.
create or replace function public.recompute_order_total(target_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  line_count integer;
  priced_count integer;
  lines_total numeric(14,2);
  other_total numeric(14,2);
  charge_count integer;
  running numeric(14,2);
  d record;
  taken numeric(14,2);
  new_total numeric(14,2);
begin
  select count(*), count(*) filter (where subtotal is not null), coalesce(sum(subtotal), 0)
    into line_count, priced_count, lines_total
  from public.order_items where order_id = target_order_id;

  select count(*), coalesce(sum(amount) filter (where kind <> 'discount'), 0)
    into charge_count, other_total
  from public.order_charges where order_id = target_order_id;

  running := lines_total + other_total;

  for d in
    select id, amount, discount_type, discount_value
    from public.order_charges
    where order_id = target_order_id and kind = 'discount'
    order by sort_order, created_at, id
  loop
    taken := case when d.discount_type = 'percent'
                  then round(lines_total * d.discount_value / 100, 2)
                  else d.discount_value end;
    taken := least(taken, running);          -- a discount can never push the total below zero
    running := running - taken;
    if taken is distinct from d.amount then
      update public.order_charges set amount = taken where id = d.id;
    end if;
  end loop;

  new_total := case when priced_count = 0 and charge_count = 0 then null else running end;

  update public.orders
     set total_amount = new_total
   where id = target_order_id
     and total_amount is distinct from new_total;
end;
$$;
revoke all on function public.recompute_order_total(uuid) from public, anon, authenticated;

-- The recompute writes discount amounts back, which would re-fire this
-- trigger forever; ignore those nested calls.
create or replace function public.trg_recompute_total()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if pg_trigger_depth() > 1 then
    return coalesce(new, old);
  end if;
  if tg_op = 'DELETE' then
    perform public.recompute_order_total(old.order_id);
    return old;
  end if;
  perform public.recompute_order_total(new.order_id);
  return new;
end;
$$;

-- Recompute whenever a charge's value changes (not just its amount).
drop trigger if exists order_charges_recompute_total on public.order_charges;
create trigger order_charges_recompute_total
  after insert or update or delete on public.order_charges
  for each row execute function public.trg_recompute_total();

-- Re-run for every existing order under the new rule.
do $$
declare r record;
begin
  for r in select id from public.orders loop
    perform public.recompute_order_total(r.id);
  end loop;
end $$;

-- ---------------------------------------------------------------
-- 4. Editing quantities and removing lines
-- ---------------------------------------------------------------
-- new_quantity = 0 removes the line. The customer may edit while the quote is
-- still being agreed and nothing is paid; the staff member in charge (or a
-- super admin) may edit until the order is finished. Prices cannot be changed
-- through this function; the line subtotal simply follows the quantity.
create or replace function public.edit_order_item(target_item_id uuid, new_quantity integer)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  it public.order_items;
  o public.orders;
  by_staff boolean;
  by_customer boolean;
  actor_name text;
  note text;
  remaining integer;
begin
  select * into it from public.order_items where id = target_item_id;
  if it.id is null then raise exception 'That item no longer exists'; end if;
  select * into o from public.orders where id = it.order_id for update;

  by_staff := public.can_manage_order(o.id);
  by_customer := exists (
    select 1 from public.customers c where c.id = o.customer_id and c.auth_user_id = auth.uid()
  );
  if not (by_staff or by_customer) then raise exception 'Not allowed'; end if;

  if new_quantity is null or new_quantity < 0 or new_quantity > 1000000 then
    raise exception 'Enter a quantity of 1 or more, or remove the item';
  end if;

  if by_staff then
    if o.order_status in ('completed', 'cancelled') then
      raise exception 'This order is closed and can no longer be changed';
    end if;
  else
    if o.order_status not in ('quote_requested', 'under_review', 'negotiating', 'quote_sent')
       or o.payment_status in ('paid', 'partially_paid') then
      raise exception 'This order is already agreed, so items can''t be changed here. Message our team and they will help.';
    end if;
  end if;

  select count(*) into remaining from public.order_items where order_id = o.id and id <> it.id;

  if new_quantity = 0 then
    if remaining = 0 then
      raise exception 'An order needs at least one item. To drop the whole order, ask to cancel it in the chat.';
    end if;
    delete from public.order_items where id = it.id;
    note := 'Removed ' || it.product_name || ' (was ' || it.quantity || ')';
  elsif new_quantity <> it.quantity then
    update public.order_items
       set quantity = new_quantity,
           subtotal = case when unit_price is null then null else round(unit_price * new_quantity, 2) end
     where id = it.id;
    note := 'Changed ' || it.product_name || ' from ' || it.quantity || ' to ' || new_quantity;
  else
    return;
  end if;

  select case when by_staff then coalesce(nullif(trim(a.display_name), ''), 'Our team')
              else coalesce(nullif(trim(c.full_name), ''), 'The customer') end
    into actor_name
  from (select 1) x
  left join public.admin_users a on a.user_id = auth.uid()
  left join public.customers c on c.id = o.customer_id;

  insert into public.order_status_history(order_id, status, description, updated_by)
  values (o.id, o.order_status, note || ' (by ' || actor_name || ')', auth.uid());

  -- Tell the other side.
  if by_staff then
    insert into public.notifications(recipient_user_id, type, order_id, title, body)
    select c.auth_user_id, 'order_updated', o.id, 'Your order was updated',
           note || '. The total has been recalculated.'
    from public.customers c where c.id = o.customer_id and c.auth_user_id is not null;
  elsif o.claimed_by is not null then
    insert into public.notifications(recipient_user_id, type, order_id, title, body)
    values (o.claimed_by, 'order_updated', o.id, 'The customer changed their order',
            note || '. The total has been recalculated.');
  end if;
end;
$$;
revoke all on function public.edit_order_item(uuid, integer) from public, anon;
grant execute on function public.edit_order_item(uuid, integer) to authenticated;

commit;

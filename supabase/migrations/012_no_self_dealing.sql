-- Staff and customers are separate identities. A staff account can never
-- handle an order that belongs to itself, and a staff account cannot place
-- orders. (Today the sign-up flow already keeps the two apart by email; this
-- makes it a rule the database enforces no matter how it is reached.)
begin;

-- 1. Staff cannot be assigned to (claim / take over) their own order.
create or replace function public.trg_no_self_claim()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.claimed_by is not null and exists (
    select 1 from public.customers c where c.id = new.customer_id and c.auth_user_id = new.claimed_by
  ) then
    raise exception 'This order can''t be handled from your staff account. Please ask a colleague to take it.';
  end if;
  return new;
end;
$$;
drop trigger if exists orders_no_self_claim on public.orders;
create trigger orders_no_self_claim
  before insert or update of claimed_by on public.orders
  for each row execute function public.trg_no_self_claim();

-- 2. Nor manage it any other way (a super admin included).
create or replace function public.can_manage_order(target_order_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select (public.is_super_admin() or exists (
    select 1 from public.orders o where o.id = target_order_id and o.claimed_by = auth.uid()
  ))
  and not exists (
    select 1 from public.orders o
    join public.customers c on c.id = o.customer_id
    where o.id = target_order_id and c.auth_user_id = auth.uid()
  );
$$;

-- 3. A staff account cannot place orders.
create or replace function public.trg_staff_cannot_order()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if exists (
    select 1 from public.customers c
    join public.admin_users a on a.user_id = c.auth_user_id
    where c.id = new.customer_id
  ) then
    raise exception 'This account can''t place orders. Please use a customer account.';
  end if;
  return new;
end;
$$;
drop trigger if exists orders_staff_cannot_order on public.orders;
create trigger orders_staff_cannot_order
  before insert on public.orders
  for each row execute function public.trg_staff_cannot_order();

commit;

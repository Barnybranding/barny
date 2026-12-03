-- Super-admin dashboard numbers and an audit log.
--
-- admin_dashboard(): one summary object for the dashboard (super admin only).
-- audit_log: every price, status, payment, quote and staff-role change is
-- recorded by triggers, so it can't be skipped or edited from the browser.
begin;

-- ------------------------------------------------------------------
-- Audit log
-- ------------------------------------------------------------------
create table if not exists public.audit_log (
  id bigserial primary key,
  at timestamptz not null default now(),
  actor_id uuid,
  action text not null,
  entity text not null,
  order_id uuid,
  summary text not null,
  details jsonb
);
create index if not exists audit_log_at_idx on public.audit_log (at desc);
create index if not exists audit_log_order_idx on public.audit_log (order_id, at desc);
alter table public.audit_log enable row level security;
drop policy if exists audit_log_super on public.audit_log;
create policy audit_log_super on public.audit_log for select to authenticated using (public.is_super_admin());
revoke all on public.audit_log from anon, authenticated;
grant select on public.audit_log to authenticated;

create or replace function public.audit(p_action text, p_entity text, p_order uuid, p_summary text, p_details jsonb default null)
returns void
language sql
security definer
set search_path = public, pg_temp
as $$
  insert into public.audit_log (actor_id, action, entity, order_id, summary, details)
  values (auth.uid(), p_action, p_entity, p_order, p_summary, p_details);
$$;
revoke all on function public.audit(text, text, uuid, text, jsonb) from public, anon, authenticated;

create or replace function public.money_txt(n numeric)
returns text language sql immutable as $$ select '₦' || to_char(n, 'FM999,999,999,990.00') $$;

create or replace function public.h(s text)
returns text language sql immutable as $$ select replace(s, '_', ' ') $$;

-- Orders: status, payment, delivery, assignment
create or replace function public.trg_audit_orders()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if old.order_status is distinct from new.order_status then
    perform public.audit('status_changed', 'order', new.id, new.order_number || ': status ' || public.h(old.order_status) || ' → ' || public.h(new.order_status), jsonb_build_object('from', old.order_status, 'to', new.order_status));
  end if;
  if old.payment_status is distinct from new.payment_status then
    perform public.audit('payment_status_changed', 'order', new.id, new.order_number || ': payment ' || public.h(old.payment_status) || ' → ' || public.h(new.payment_status), jsonb_build_object('from', old.payment_status, 'to', new.payment_status));
  end if;
  if old.delivery_status is distinct from new.delivery_status then
    perform public.audit('delivery_status_changed', 'order', new.id, new.order_number || ': delivery ' || public.h(old.delivery_status) || ' → ' || public.h(new.delivery_status), jsonb_build_object('from', old.delivery_status, 'to', new.delivery_status));
  end if;
  if old.claimed_by is distinct from new.claimed_by then
    perform public.audit(case when new.claimed_by is null then 'released' else 'claimed' end, 'order', new.id,
      new.order_number || case when new.claimed_by is null then ': released to the waiting list' else ': claimed by ' || coalesce((select display_name from public.admin_users where user_id = new.claimed_by), 'a staff member') end, null);
  end if;
  return new;
end $$;
drop trigger if exists audit_orders on public.orders;
create trigger audit_orders after update on public.orders for each row execute function public.trg_audit_orders();

-- Line items: price and quantity
create or replace function public.trg_audit_items()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare num text;
begin
  select order_number into num from public.orders where id = new.order_id;
  if old.unit_price is distinct from new.unit_price then
    perform public.audit('price_changed', 'order_item', new.order_id,
      num || ': price of ' || new.product_name || ' ' || coalesce(public.money_txt(old.unit_price), 'not set') || ' → ' || coalesce(public.money_txt(new.unit_price), 'not set'),
      jsonb_build_object('item', new.product_name, 'from', old.unit_price, 'to', new.unit_price));
  end if;
  if old.quantity is distinct from new.quantity then
    perform public.audit('quantity_changed', 'order_item', new.order_id,
      num || ': quantity of ' || new.product_name || ' ' || old.quantity || ' → ' || new.quantity,
      jsonb_build_object('item', new.product_name, 'from', old.quantity, 'to', new.quantity));
  end if;
  return new;
end $$;
drop trigger if exists audit_items on public.order_items;
create trigger audit_items after update of unit_price, quantity on public.order_items for each row execute function public.trg_audit_items();

-- Fees and discounts
create or replace function public.trg_audit_charges()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.order_charges; num text; verb text;
begin
  if pg_trigger_depth() > 1 then return coalesce(new, old); end if;   -- the automatic discount recalculation
  r := case when tg_op = 'DELETE' then old else new end;
  select order_number into num from public.orders where id = r.order_id;
  if num is null then return coalesce(new, old); end if;   -- the order itself is being deleted
  verb := case tg_op when 'INSERT' then 'added' when 'DELETE' then 'removed' else 'changed' end;
  perform public.audit('charge_' || verb, 'order_charge', r.order_id,
    num || ': ' || r.kind || ' "' || r.label || '" ' || verb ||
      case when r.kind = 'discount' then ' (' || case when r.discount_type = 'percent' then rtrim(rtrim(r.discount_value::text, '0'), '.') || '%' else public.money_txt(r.discount_value) end || ')' else ' (' || public.money_txt(r.amount) || ')' end, null);
  return coalesce(new, old);
end $$;
drop trigger if exists audit_charges on public.order_charges;
create trigger audit_charges after insert or delete or update of label, amount, discount_type, discount_value on public.order_charges for each row execute function public.trg_audit_charges();

-- Staff accounts and roles
create or replace function public.trg_audit_staff()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare nm text;
begin
  if tg_op = 'INSERT' then
    perform public.audit('staff_added', 'staff', null, coalesce(new.display_name, 'A staff member') || ' was added as ' || public.h(new.role), jsonb_build_object('user_id', new.user_id, 'role', new.role));
  elsif tg_op = 'DELETE' then
    perform public.audit('staff_removed', 'staff', null, coalesce(old.display_name, 'A staff member') || ' was removed (' || public.h(old.role) || ')', jsonb_build_object('user_id', old.user_id));
  elsif old.role is distinct from new.role then
    perform public.audit('role_changed', 'staff', null, coalesce(new.display_name, 'A staff member') || ': role ' || public.h(old.role) || ' → ' || public.h(new.role), jsonb_build_object('user_id', new.user_id));
  end if;
  return coalesce(new, old);
end $$;
drop trigger if exists audit_staff on public.admin_users;
create trigger audit_staff after insert or delete or update of role on public.admin_users for each row execute function public.trg_audit_staff();

-- Payment account
create or replace function public.trg_audit_payment_settings()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform public.audit('payment_account_changed', 'settings', null,
    'Payment account changed: ' || old.bank_name || ' ····' || right(old.account_number, 4) || ' → ' || new.bank_name || ' ····' || right(new.account_number, 4), null);
  return new;
end $$;
drop trigger if exists audit_payment_settings on public.payment_settings;
create trigger audit_payment_settings after update of bank_name, account_name, account_number on public.payment_settings for each row execute function public.trg_audit_payment_settings();

-- Quotes
create or replace function public.trg_audit_quotes()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare num text;
begin
  select order_number into num from public.orders where id = new.order_id;
  if tg_op = 'INSERT' then
    perform public.audit('quote_sent', 'quote', new.order_id, num || ': quote Q' || new.version || ' sent (' || public.money_txt(new.total) || ')', jsonb_build_object('quote_id', new.id));
  elsif old.status is distinct from new.status and new.status in ('accepted', 'withdrawn') then
    perform public.audit('quote_' || new.status, 'quote', new.order_id, num || ': quote Q' || new.version || ' ' || new.status, jsonb_build_object('quote_id', new.id));
  end if;
  return new;
end $$;
drop trigger if exists audit_quotes on public.order_quotes;
create trigger audit_quotes after insert or update of status on public.order_quotes for each row execute function public.trg_audit_quotes();

-- Payments
create or replace function public.trg_audit_payments()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare num text;
begin
  select order_number into num from public.orders where id = new.order_id;
  if tg_op = 'INSERT' then
    perform public.audit('payment_submitted', 'payment', new.order_id, num || ': customer reported a payment of ' || public.money_txt(new.amount), jsonb_build_object('payment_id', new.id));
  elsif old.status is distinct from new.status then
    perform public.audit('payment_' || new.status, 'payment', new.order_id, num || ': payment of ' || public.money_txt(new.amount) || ' ' || new.status, jsonb_build_object('payment_id', new.id));
  end if;
  return new;
end $$;
drop trigger if exists audit_payments on public.order_payments;
create trigger audit_payments after insert or update of status on public.order_payments for each row execute function public.trg_audit_payments();

-- Reading the log (with who did it)
create or replace function public.list_audit(row_limit integer default 200, search text default null, before_id bigint default null)
returns table (id bigint, at timestamptz, actor_name text, actor_kind text, action text, summary text, order_id uuid)
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not public.is_super_admin() then raise exception 'Only a super admin can view the audit log'; end if;
  return query
  select l.id, l.at,
         coalesce(a.display_name, c.full_name, case when l.actor_id is null then 'System' else 'Unknown' end),
         case when a.user_id is not null then (case a.role when 'super_admin' then 'Admin' else 'Agent' end) when c.id is not null then 'Customer' else 'System' end,
         l.action, l.summary, l.order_id
  from public.audit_log l
  left join public.admin_users a on a.user_id = l.actor_id
  left join public.customers c on c.auth_user_id = l.actor_id
  where (before_id is null or l.id < before_id)
    and (search is null or search = '' or l.summary ilike '%' || search || '%')
  order by l.id desc
  limit greatest(1, least(row_limit, 500));
end $$;
revoke all on function public.list_audit(integer, text, bigint) from public, anon;
grant execute on function public.list_audit(integer, text, bigint) to authenticated;

-- ------------------------------------------------------------------
-- Dashboard
-- ------------------------------------------------------------------
create or replace function public.admin_dashboard(period_days integer default 30)
returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  days integer := greatest(1, least(coalesce(period_days, 30), 365));
  since timestamptz := now() - make_interval(days => greatest(1, least(coalesce(period_days, 30), 365)));
  today_start timestamptz := (date_trunc('day', now() at time zone 'Africa/Lagos')) at time zone 'Africa/Lagos';
  new_requests integer; requests_today integer; waiting integer; oldest_wait numeric;
  median_reply numeric; sent_q integer; accepted_q integer; revenue numeric; overdue integer; accepted_value numeric;
  weekly jsonb; stages jsonb; products jsonb; staff jsonb;
begin
  if not public.is_super_admin() then raise exception 'Only a super admin can view the dashboard'; end if;

  select count(*) into new_requests from public.orders where order_date >= since;
  select count(*) into requests_today from public.orders where order_date >= today_start;
  select count(*), extract(epoch from now() - min(order_date)) into waiting, oldest_wait from public.orders where claimed_by is null and order_status not in ('cancelled', 'completed');

  select percentile_cont(0.5) within group (order by extract(epoch from d)) into median_reply from (
    select min(m.created_at) - o.order_date as d
    from public.orders o join public.order_messages m on m.order_id = o.id and m.sender_role in ('agent', 'super_admin') and m.kind = 'text'
    where o.order_date >= since group by o.id, o.order_date) t;

  select count(*), count(*) filter (where status = 'accepted'), coalesce(sum(total) filter (where status = 'accepted'), 0)
    into sent_q, accepted_q, accepted_value from public.order_quotes where created_at >= since;

  select coalesce(sum(amount), 0) into revenue from public.order_payments where status = 'confirmed' and reviewed_at >= since;

  select count(*) into overdue from public.orders
   where expected_delivery_date < (now() at time zone 'Africa/Lagos')::date
     and order_status not in ('completed', 'cancelled') and delivery_status not in ('delivered', 'cancelled', 'returned');

  select coalesce(jsonb_agg(jsonb_build_object('week', w, 'amount', amt) order by w), '[]') into weekly from (
    select (date_trunc('week', reviewed_at at time zone 'Africa/Lagos'))::date as w, sum(amount) as amt
    from public.order_payments where status = 'confirmed' and reviewed_at >= since group by 1) t;

  select coalesce(jsonb_agg(jsonb_build_object('status', order_status, 'count', n) order by n desc), '[]') into stages from (
    select order_status, count(*) n from public.orders where order_status not in ('cancelled') group by 1) t;

  select coalesce(jsonb_agg(jsonb_build_object('name', product_name, 'orders', o_count, 'quantity', qty, 'value', val) order by o_count desc, val desc), '[]') into products from (
    select i.product_name, count(distinct i.order_id) o_count, sum(i.quantity) qty, sum(coalesce(i.subtotal, 0)) val
    from public.order_items i join public.orders o on o.id = i.order_id
    where o.order_date >= since and o.order_status <> 'cancelled' group by 1 order by 2 desc, 4 desc limit 8) t;

  select coalesce(jsonb_agg(jsonb_build_object(
      'name', coalesce(a.display_name, 'Staff'), 'role', a.role,
      'claimed', (select count(*) from public.orders o where o.claimed_by = a.user_id and o.order_date >= since),
      'quotes_sent', (select count(*) from public.order_quotes q where q.created_by = a.user_id and q.created_at >= since),
      'quotes_accepted', (select count(*) from public.order_quotes q where q.created_by = a.user_id and q.created_at >= since and q.status = 'accepted'),
      'revenue', (select coalesce(sum(p.amount), 0) from public.order_payments p join public.orders o on o.id = p.order_id where o.claimed_by = a.user_id and p.status = 'confirmed' and p.reviewed_at >= since),
      'median_reply_seconds', (select percentile_cont(0.5) within group (order by extract(epoch from d)) from (
          select min(m.created_at) - o.order_date as d
          from public.orders o join public.order_messages m on m.order_id = o.id and m.sender_id = a.user_id and m.kind = 'text'
          where o.claimed_by = a.user_id and o.order_date >= since group by o.id, o.order_date) t)
    ) order by a.display_name), '[]') into staff from public.admin_users a;

  return jsonb_build_object(
    'period_days', days, 'new_requests', new_requests, 'requests_today', requests_today,
    'waiting', waiting, 'oldest_wait_seconds', oldest_wait, 'median_first_reply_seconds', median_reply,
    'quotes_sent', sent_q, 'quotes_accepted', accepted_q, 'accepted_value', accepted_value,
    'paid_revenue', revenue, 'overdue', overdue,
    'weekly_revenue', weekly, 'orders_by_status', stages, 'top_products', products, 'staff', staff);
end $$;
revoke all on function public.admin_dashboard(integer) from public, anon;
grant execute on function public.admin_dashboard(integer) to authenticated;

commit;

-- Itemised charges (delivery and other fees) and an automatic order total.
--
-- Rule: an order's total is exactly the sum of its priced line items plus
-- every charge listed on it. Nobody types a total, and the customer sees
-- each line and each charge that makes it up. Until every line item has a
-- price, the total stays empty ("quote pending").

begin;

create table if not exists public.order_charges (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  kind text not null default 'other' check (kind in ('delivery', 'other')),
  label text not null,
  amount numeric(14,2) not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete set null,
  constraint order_charges_label_not_blank check (length(trim(label)) > 0),
  constraint order_charges_label_length check (length(label) <= 80),
  constraint order_charges_amount_nonnegative check (amount >= 0)
);

create index if not exists order_charges_order_idx on public.order_charges(order_id, sort_order);

alter table public.order_charges enable row level security;

drop policy if exists order_charges_select on public.order_charges;
create policy order_charges_select on public.order_charges
  for select to authenticated using (public.can_view_order(order_id));

drop policy if exists order_charges_staff_insert on public.order_charges;
create policy order_charges_staff_insert on public.order_charges
  for insert to authenticated with check (public.can_manage_order(order_id));

drop policy if exists order_charges_staff_update on public.order_charges;
create policy order_charges_staff_update on public.order_charges
  for update to authenticated
  using (public.can_manage_order(order_id)) with check (public.can_manage_order(order_id));

drop policy if exists order_charges_staff_delete on public.order_charges;
create policy order_charges_staff_delete on public.order_charges
  for delete to authenticated using (public.can_manage_order(order_id));

revoke all on public.order_charges from anon, authenticated;
grant select, insert, update, delete on public.order_charges to authenticated;

-- ---------------------------------------------------------------
-- Total = priced lines + charges. Recalculated whenever either changes.
-- ---------------------------------------------------------------
create or replace function public.recompute_order_total(target_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  line_count integer;
  unpriced_count integer;
  lines_total numeric(14,2);
  charges_total numeric(14,2);
begin
  select count(*), count(*) filter (where subtotal is null), coalesce(sum(subtotal), 0)
    into line_count, unpriced_count, lines_total
  from public.order_items where order_id = target_order_id;

  select coalesce(sum(amount), 0) into charges_total
  from public.order_charges where order_id = target_order_id;

  update public.orders
     set total_amount = case when line_count > 0 and unpriced_count = 0
                             then lines_total + charges_total else null end
   where id = target_order_id
     and total_amount is distinct from (case when line_count > 0 and unpriced_count = 0
                                             then lines_total + charges_total else null end);
end;
$$;

revoke all on function public.recompute_order_total(uuid) from public, anon, authenticated;

create or replace function public.trg_recompute_total()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'DELETE' then
    perform public.recompute_order_total(old.order_id);
    return old;
  end if;
  perform public.recompute_order_total(new.order_id);
  return new;
end;
$$;

drop trigger if exists order_items_recompute_total on public.order_items;
create trigger order_items_recompute_total
  after insert or update of unit_price, subtotal, quantity or delete on public.order_items
  for each row execute function public.trg_recompute_total();

drop trigger if exists order_charges_recompute_total on public.order_charges;
create trigger order_charges_recompute_total
  after insert or update or delete on public.order_charges
  for each row execute function public.trg_recompute_total();

-- The total can no longer be typed in by anyone through the API.
revoke update (total_amount) on public.orders from authenticated;

commit;

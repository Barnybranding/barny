-- Bank-transfer payments (full payment up front).
--
--  * payment_settings: the account customers pay into. Only a super admin can
--    read or change the table; customers get the details through
--    get_payment_details(), which hands them out only for an order whose price
--    is final and unpaid.
--  * order_payments: each "I've paid" submission (with optional proof of
--    transfer) and the agent's confirm / reject decision.
begin;

-- ------------------------------------------------------------------
-- Settings
-- ------------------------------------------------------------------
create table if not exists public.payment_settings (
  id boolean primary key default true check (id),     -- exactly one row
  bank_name text not null,
  account_name text not null,
  account_number text not null,
  instructions text,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null,
  constraint payment_settings_lengths check (
    length(bank_name) between 2 and 60 and length(account_name) between 2 and 80
    and account_number ~ '^[0-9]{6,20}$' and length(coalesce(instructions, '')) <= 500)
);
alter table public.payment_settings enable row level security;
drop policy if exists payment_settings_super on public.payment_settings;
create policy payment_settings_super on public.payment_settings
  for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());
revoke all on public.payment_settings from anon, authenticated;
grant select, insert, update on public.payment_settings to authenticated;

insert into public.payment_settings (bank_name, account_name, account_number, instructions)
values ('OPay', 'Barny Branding Co', '8157008833',
        'Use your order number as the transfer description so we can match your payment quickly.')
on conflict (id) do nothing;

-- ------------------------------------------------------------------
-- Submissions
-- ------------------------------------------------------------------
create table if not exists public.order_payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  amount numeric(14,2) not null check (amount > 0),
  proof_url text,
  proof_name text,
  note text,
  status text not null default 'submitted' check (status in ('submitted', 'confirmed', 'rejected')),
  submitted_by uuid references auth.users(id) on delete set null,
  submitted_at timestamptz not null default now(),
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  review_note text,
  constraint order_payments_proof_url_valid check (proof_url is null or proof_url like 'https://res.cloudinary.com/wztfczca/%'),
  constraint order_payments_text_limits check (length(coalesce(note, '')) <= 500 and length(coalesce(review_note, '')) <= 500 and length(coalesce(proof_name, '')) <= 255)
);
create index if not exists order_payments_order_idx on public.order_payments(order_id, submitted_at desc);
alter table public.order_payments enable row level security;
drop policy if exists order_payments_select on public.order_payments;
create policy order_payments_select on public.order_payments
  for select to authenticated using (public.can_view_order(order_id));
revoke all on public.order_payments from anon, authenticated;
grant select on public.order_payments to authenticated;   -- writes only through the functions below

-- ------------------------------------------------------------------
-- Is this order ready to be paid?
-- ------------------------------------------------------------------
create or replace function public.order_is_payable(o public.orders)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select o.total_amount is not null and o.total_amount > 0
     and o.payment_status not in ('paid', 'refunded', 'cancelled')
     and o.order_status not in ('quote_requested', 'under_review', 'negotiating', 'on_hold', 'cancelled', 'completed')
     and not exists (select 1 from public.order_items i where i.order_id = o.id and i.subtotal is null);
$$;
revoke all on function public.order_is_payable(public.orders) from public, anon, authenticated;

-- Account details, handed out only for an order the caller owns (or staff
-- managing it) whose price is final and not yet paid.
create or replace function public.get_payment_details(target_order_id uuid)
returns table (bank_name text, account_name text, account_number text, instructions text, amount numeric, reference text)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare o public.orders;
begin
  if not public.can_view_order(target_order_id) then raise exception 'Not allowed'; end if;
  select * into o from public.orders where id = target_order_id;
  if not public.order_is_payable(o) then return; end if;
  return query
    select s.bank_name, s.account_name, s.account_number, s.instructions, o.total_amount, o.order_number
    from public.payment_settings s;
end;
$$;
revoke all on function public.get_payment_details(uuid) from public, anon;
grant execute on function public.get_payment_details(uuid) to authenticated;

-- ------------------------------------------------------------------
-- Customer: "I've paid"
-- ------------------------------------------------------------------
create or replace function public.submit_payment(target_order_id uuid, proof_url text, proof_name text, payer_note text)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  o public.orders;
  new_id uuid;
begin
  select * into o from public.orders where id = target_order_id for update;
  if o.id is null or not exists (
    select 1 from public.customers c where c.id = o.customer_id and c.auth_user_id = auth.uid()
  ) then
    raise exception 'Not allowed';
  end if;
  if not public.order_is_payable(o) then
    raise exception 'This order isn''t ready for payment yet';
  end if;
  if exists (select 1 from public.order_payments p where p.order_id = o.id and p.status = 'submitted') then
    raise exception 'Your payment is already waiting to be confirmed';
  end if;

  insert into public.order_payments (order_id, amount, proof_url, proof_name, note, submitted_by)
  values (o.id, o.total_amount, nullif(trim(proof_url), ''), nullif(trim(proof_name), ''), nullif(trim(payer_note), ''), auth.uid())
  returning id into new_id;

  if o.claimed_by is not null then
    insert into public.notifications (recipient_user_id, type, order_id, title, body)
    values (o.claimed_by, 'payment_submitted', o.id, 'Payment to confirm',
            'The customer says they have paid ' || to_char(o.total_amount, 'FM999,999,999,990.00') || ' for ' || o.order_number || '. Check your OPay app, then confirm.');
  end if;
  return new_id;
end;
$$;
revoke all on function public.submit_payment(uuid, text, text, text) from public, anon;
grant execute on function public.submit_payment(uuid, text, text, text) to authenticated;

-- ------------------------------------------------------------------
-- Staff: confirm or reject
-- ------------------------------------------------------------------
create or replace function public.review_payment(target_payment_id uuid, approve boolean, reason text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  p public.order_payments;
  o public.orders;
begin
  select * into p from public.order_payments where id = target_payment_id for update;
  if p.id is null then raise exception 'That payment no longer exists'; end if;
  if not public.can_manage_order(p.order_id) then raise exception 'Not allowed'; end if;
  if p.status <> 'submitted' then raise exception 'This payment was already reviewed'; end if;
  select * into o from public.orders where id = p.order_id;

  if not approve and length(trim(coalesce(reason, ''))) = 0 then
    raise exception 'Say why the payment was not accepted so the customer knows what to do';
  end if;

  update public.order_payments
     set status = case when approve then 'confirmed' else 'rejected' end,
         reviewed_by = auth.uid(), reviewed_at = now(), review_note = nullif(trim(reason), '')
   where id = p.id;

  if approve then
    update public.orders set payment_status = 'paid' where id = o.id;
    insert into public.order_status_history (order_id, status, description, updated_by)
    values (o.id, o.order_status, 'Payment of ' || to_char(p.amount, 'FM999,999,999,990.00') || ' confirmed', auth.uid());
  end if;

  insert into public.notifications (recipient_user_id, type, order_id, title, body)
  select c.auth_user_id, case when approve then 'payment_confirmed' else 'payment_rejected' end, o.id,
         case when approve then 'Payment received' else 'We couldn''t confirm your payment' end,
         case when approve then 'Thank you. We''ve received your payment for ' || o.order_number || ' and will move your order forward.'
              else 'We couldn''t match your payment for ' || o.order_number || '. ' || trim(reason) end
  from public.customers c where c.id = o.customer_id and c.auth_user_id is not null;
end;
$$;
revoke all on function public.review_payment(uuid, boolean, text) from public, anon;
grant execute on function public.review_payment(uuid, boolean, text) to authenticated;

commit;

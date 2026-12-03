-- Formal quotes: the agent sends a fixed, dated offer; the customer accepts it
-- with one tap; payment opens only for an accepted quote.
--
--  * order_quotes holds a frozen snapshot of the offer (items, fees, discount,
--    total) plus its validity date and outcome.
--  * A quote shows up in the order chat as a system message (kind = 'quote')
--    so the customer cannot miss the next step. Customers and agents can only
--    write plain text messages; system messages come from the functions below.
--  * Changing the order after a quote is sent withdraws that quote, so what the
--    customer accepts is always exactly what is on the order.
begin;

-- ------------------------------------------------------------------
-- Chat: message kinds
-- ------------------------------------------------------------------
alter table public.order_messages add column if not exists kind text not null default 'text';
alter table public.order_messages drop constraint if exists order_messages_kind_valid;
alter table public.order_messages add constraint order_messages_kind_valid check (kind in ('text', 'quote', 'event'));
alter table public.order_messages add column if not exists quote_id uuid;

-- Browsers may only write plain messages (no kind, no quote link).
revoke insert on public.order_messages from authenticated;
grant insert (order_id, sender_id, sender_role, body, attachment_url, attachment_name) on public.order_messages to authenticated;

-- ------------------------------------------------------------------
-- Quotes
-- ------------------------------------------------------------------
create table if not exists public.order_quotes (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  version integer not null,
  status text not null default 'sent' check (status in ('sent', 'accepted', 'replaced', 'withdrawn')),
  total numeric(14,2) not null check (total > 0),
  snapshot jsonb not null,
  valid_until timestamptz not null,
  note text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  accepted_by uuid references auth.users(id) on delete set null,
  accepted_at timestamptz,
  unique (order_id, version),
  constraint order_quotes_note_length check (length(coalesce(note, '')) <= 500)
);
create index if not exists order_quotes_order_idx on public.order_quotes(order_id, version desc);
alter table public.order_quotes enable row level security;
drop policy if exists order_quotes_select on public.order_quotes;
create policy order_quotes_select on public.order_quotes for select to authenticated using (public.can_view_order(order_id));
revoke all on public.order_quotes from anon, authenticated;
grant select on public.order_quotes to authenticated;

alter table public.order_messages drop constraint if exists order_messages_quote_fk;
alter table public.order_messages add constraint order_messages_quote_fk foreign key (quote_id) references public.order_quotes(id) on delete set null;

-- ------------------------------------------------------------------
-- Any change to items or charges withdraws a quote still waiting for an answer
-- ------------------------------------------------------------------
create or replace function public.trg_recompute_total()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare oid uuid := coalesce(new.order_id, old.order_id);
begin
  if pg_trigger_depth() > 1 then
    return coalesce(new, old);
  end if;
  update public.order_quotes set status = 'withdrawn' where order_id = oid and status = 'sent';
  perform public.recompute_order_total(oid);
  return coalesce(new, old);
end;
$$;

-- ------------------------------------------------------------------
-- Payment opens only for an accepted quote that still matches the order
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
     and o.order_status not in ('cancelled', 'completed', 'on_hold')
     and not exists (select 1 from public.order_items i where i.order_id = o.id and i.subtotal is null)
     and exists (select 1 from public.order_quotes q where q.order_id = o.id and q.status = 'accepted' and q.total = o.total_amount);
$$;
revoke all on function public.order_is_payable(public.orders) from public, anon, authenticated;

-- ------------------------------------------------------------------
-- Agent: send a quote
-- ------------------------------------------------------------------
create or replace function public.send_quote(target_order_id uuid, valid_days integer, quote_note text)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  o public.orders;
  next_version integer;
  snap jsonb;
  new_id uuid;
  expiry timestamptz;
  who text;
begin
  select * into o from public.orders where id = target_order_id for update;
  if o.id is null or not public.can_manage_order(o.id) then raise exception 'Not allowed'; end if;
  if o.order_status in ('completed', 'cancelled') or o.payment_status = 'paid' then
    raise exception 'This order is closed or already paid, so a new quote can''t be sent';
  end if;
  if exists (select 1 from public.order_items where order_id = o.id and subtotal is null) then
    raise exception 'Price every item before sending a quote';
  end if;
  if o.total_amount is null or o.total_amount <= 0 then
    raise exception 'The total must be above zero to send a quote';
  end if;
  if valid_days is null or valid_days < 1 or valid_days > 60 then
    raise exception 'Choose a validity of 1 to 60 days';
  end if;
  expiry := date_trunc('day', now() + make_interval(days => valid_days)) + interval '23 hours 59 minutes';

  select coalesce(max(version), 0) + 1 into next_version from public.order_quotes where order_id = o.id;
  update public.order_quotes set status = 'replaced' where order_id = o.id and status = 'sent';

  select jsonb_build_object(
    'order_number', o.order_number,
    'delivery_address', o.delivery_address,
    'items', coalesce((select jsonb_agg(jsonb_build_object('name', i.product_name, 'quantity', i.quantity, 'unit_price', i.unit_price, 'subtotal', i.subtotal) order by i.id) from public.order_items i where i.order_id = o.id), '[]'::jsonb),
    'charges', coalesce((select jsonb_agg(jsonb_build_object('kind', c.kind, 'label', c.label, 'amount', c.amount, 'discount_type', c.discount_type, 'discount_value', c.discount_value) order by c.sort_order, c.created_at) from public.order_charges c where c.order_id = o.id), '[]'::jsonb),
    'items_total', (select coalesce(sum(subtotal), 0) from public.order_items where order_id = o.id)
  ) into snap;

  insert into public.order_quotes (order_id, version, total, snapshot, valid_until, note, created_by)
  values (o.id, next_version, o.total_amount, snap, expiry, nullif(trim(quote_note), ''), auth.uid())
  returning id into new_id;

  if o.order_status in ('quote_requested', 'under_review', 'negotiating') then
    update public.orders set order_status = 'quote_sent' where id = o.id;
  end if;

  perform set_config('app.system_message', '1', true);
  insert into public.order_messages (order_id, sender_id, sender_role, body, kind, quote_id)
  values (o.id, auth.uid(), 'agent',
    'Quote ' || o.order_number || '-Q' || next_version || ' is ready: total ₦' || to_char(o.total_amount, 'FM999,999,999,990.00') ||
    ', valid until ' || to_char(expiry, 'DD Mon YYYY') || '. Please review it below and accept it to move on to payment.',
    'quote', new_id);
  return new_id;
end;
$$;
revoke all on function public.send_quote(uuid, integer, text) from public, anon;
grant execute on function public.send_quote(uuid, integer, text) to authenticated;

-- ------------------------------------------------------------------
-- Customer: accept
-- ------------------------------------------------------------------
create or replace function public.accept_quote(target_quote_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  q public.order_quotes;
  o public.orders;
  latest integer;
begin
  select * into q from public.order_quotes where id = target_quote_id for update;
  if q.id is null then raise exception 'That quote no longer exists'; end if;
  select * into o from public.orders where id = q.order_id for update;
  if not exists (select 1 from public.customers c where c.id = o.customer_id and c.auth_user_id = auth.uid()) then
    raise exception 'Not allowed';
  end if;
  if q.status = 'accepted' then return; end if;
  if q.status <> 'sent' then
    raise exception 'This quote was replaced or withdrawn. Please use the latest quote in your chat.';
  end if;
  if q.valid_until < now() then
    raise exception 'This quote has expired. Ask our team to send a fresh one.';
  end if;
  select max(version) into latest from public.order_quotes where order_id = o.id;
  if q.version <> latest or o.total_amount is distinct from q.total then
    raise exception 'The order changed after this quote was sent. Please wait for an updated quote.';
  end if;

  update public.order_quotes set status = 'accepted', accepted_by = auth.uid(), accepted_at = now() where id = q.id;
  if o.order_status in ('quote_requested', 'under_review', 'negotiating', 'quote_sent') then
    update public.orders set order_status = 'quote_agreed' where id = o.id;
  end if;

  perform set_config('app.system_message', '1', true);
  insert into public.order_messages (order_id, sender_id, sender_role, body, kind, quote_id)
  values (o.id, auth.uid(), 'customer',
    'Accepted quote ' || o.order_number || '-Q' || q.version || ' (₦' || to_char(q.total, 'FM999,999,999,990.00') || '). Next step: payment.',
    'event', q.id);
end;
$$;
revoke all on function public.accept_quote(uuid) from public, anon;
grant execute on function public.accept_quote(uuid) to authenticated;

-- Only the functions above may write system messages.
create or replace function public.guard_system_messages()
returns trigger
language plpgsql
as $$
begin
  if new.kind <> 'text' and coalesce(current_setting('app.system_message', true), '') <> '1' then
    raise exception 'Not allowed';
  end if;
  return new;
end;
$$;
drop trigger if exists order_messages_guard_system on public.order_messages;
create trigger order_messages_guard_system
  before insert on public.order_messages
  for each row execute function public.guard_system_messages();

commit;

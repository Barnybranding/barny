-- Address book (the way marketplaces do it): a customer keeps several saved
-- delivery addresses, marks one as the default, picks one when ordering, and
-- can change the address on an order until it is dispatched.
begin;

create table if not exists public.customer_addresses (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  recipient_name text not null check (char_length(trim(recipient_name)) between 2 and 100),
  phone text not null check (char_length(trim(phone)) between 7 and 20),
  extra_phone text check (extra_phone is null or char_length(trim(extra_phone)) between 7 and 20),
  state text not null check (char_length(trim(state)) between 2 and 40),
  city text not null check (char_length(trim(city)) between 2 and 80),
  address text not null check (char_length(trim(address)) between 5 and 300),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists customer_addresses_customer_idx on public.customer_addresses(customer_id);
create unique index if not exists customer_addresses_one_default on public.customer_addresses(customer_id) where is_default;

alter table public.customer_addresses enable row level security;
revoke all on public.customer_addresses from anon, authenticated;
grant select, insert, update, delete on public.customer_addresses to authenticated;

create or replace function public.my_customer_id()
returns uuid language sql stable security definer set search_path = public, pg_temp as $$
  select id from public.customers where auth_user_id = auth.uid()
$$;
revoke all on function public.my_customer_id() from public, anon;
grant execute on function public.my_customer_id() to authenticated;

drop policy if exists customer_addresses_own on public.customer_addresses;
create policy customer_addresses_own on public.customer_addresses
  for all to authenticated
  using (customer_id = public.my_customer_id())
  with check (customer_id = public.my_customer_id());

-- Keep it tidy: at most 10 per customer, the first one is the default, only one
-- default at a time, and deleting the default promotes another.
create or replace function public.trg_address_rules()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if tg_op = 'INSERT' then
    if (select count(*) from public.customer_addresses where customer_id = new.customer_id) >= 10 then
      raise exception 'You can save up to 10 addresses. Delete one to add another.';
    end if;
    if not exists (select 1 from public.customer_addresses where customer_id = new.customer_id) then
      new.is_default := true;
    end if;
  end if;
  new.updated_at := now();
  if new.is_default then
    update public.customer_addresses set is_default = false where customer_id = new.customer_id and id <> new.id and is_default;
  end if;
  return new;
end $$;
drop trigger if exists customer_addresses_rules on public.customer_addresses;
create trigger customer_addresses_rules before insert or update on public.customer_addresses
  for each row execute function public.trg_address_rules();

create or replace function public.trg_address_default_after_delete()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if old.is_default then
    update public.customer_addresses set is_default = true
     where id = (select id from public.customer_addresses where customer_id = old.customer_id order by created_at desc limit 1);
  end if;
  return old;
end $$;
drop trigger if exists customer_addresses_after_delete on public.customer_addresses;
create trigger customer_addresses_after_delete after delete on public.customer_addresses
  for each row execute function public.trg_address_default_after_delete();

-- A customer changes the delivery address on their own order, until it is dispatched.
create or replace function public.set_order_address(target_order_id uuid, new_address text)
returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  o public.orders;
  addr text := nullif(trim(new_address), '');
begin
  select * into o from public.orders where id = target_order_id;
  if o.id is null or o.customer_id is distinct from public.my_customer_id() then raise exception 'Order not found'; end if;
  if addr is null or char_length(addr) > 600 then raise exception 'Enter a delivery address'; end if;
  if o.order_status in ('completed', 'cancelled')
     or o.delivery_status not in ('not_scheduled', 'scheduled', 'processing', 'ready_for_dispatch') then
    raise exception 'This order has already been dispatched, so the address can no longer be changed here. Please message us in the chat.';
  end if;
  if o.delivery_address is not distinct from addr then return; end if;

  update public.orders set delivery_address = addr where id = o.id;
  update public.deliveries set delivery_address = addr where order_id = o.id;

  perform set_config('app.system_message', '1', true);
  insert into public.order_messages (order_id, sender_id, sender_role, body, kind)
  values (o.id, auth.uid(), 'customer', 'The customer changed the delivery address:' || E'\n' || addr, 'event');

  if o.claimed_by is not null then
    insert into public.notifications (recipient_user_id, type, order_id, title, body)
    values (o.claimed_by, 'address_changed', o.id, 'Delivery address changed', o.order_number || ': the customer updated the delivery address.');
  end if;
end $$;
revoke all on function public.set_order_address(uuid, text) from public, anon;
grant execute on function public.set_order_address(uuid, text) to authenticated;

commit;

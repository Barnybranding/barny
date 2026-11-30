-- Security lockdown after the platform audit (Nov 2026).
-- Closes: agent-to-agent take-over, staff editing customer profiles,
-- staff rewriting order ownership/payment references, editable audit
-- trail, spoofable chat sender role, unchecked attachment links,
-- over-broad table privileges, and staff email broadcasts that burned
-- the Resend quota.

begin;

-- ------------------------------------------------------------------
-- 1. Only a super admin may take over an order claimed by someone else.
-- ------------------------------------------------------------------
create or replace function public.take_over_quote(target_order_id uuid)
returns public.orders
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  updated_order public.orders;
begin
  if not public.is_super_admin() then
    raise exception 'Only a super admin can take over a quote request';
  end if;

  update public.orders
    set claimed_by = auth.uid(), claimed_at = now()
    where id = target_order_id
    returning * into updated_order;

  if updated_order.id is null then
    raise exception 'Order not found';
  end if;

  insert into public.notifications (recipient_user_id, type, order_id, title, body)
  select c.auth_user_id, 'quote_claimed', updated_order.id,
         'A new agent picked up your request',
         'Your quote request ' || updated_order.order_number || ' is now being handled by a member of our team.'
  from public.customers c where c.id = updated_order.customer_id;

  return updated_order;
end;
$$;

-- ------------------------------------------------------------------
-- 2. Customer profiles: owner edits own contact fields only; staff see
--    only customers whose orders they can see, and edit none.
-- ------------------------------------------------------------------
create or replace function public.can_view_customer(target_customer_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select public.is_super_admin() or exists (
    select 1 from public.orders o
    where o.customer_id = target_customer_id and public.can_view_order(o.id)
  );
$$;

revoke all on function public.can_view_customer(uuid) from public, anon;
grant execute on function public.can_view_customer(uuid) to authenticated;

drop policy if exists customers_select_own_or_admin on public.customers;
create policy customers_select_own_or_staff on public.customers
  for select to authenticated
  using (auth_user_id = auth.uid() or public.can_view_customer(id));

drop policy if exists customers_update_own_or_admin on public.customers;
create policy customers_update_own on public.customers
  for update to authenticated
  using (auth_user_id = auth.uid())
  with check (auth_user_id = auth.uid());

-- ------------------------------------------------------------------
-- 3. Status history is written only by triggers and security-definer
--    functions, never edited by hand.
-- ------------------------------------------------------------------
drop policy if exists history_staff_insert on public.order_status_history;
drop policy if exists history_staff_update on public.order_status_history;
drop policy if exists history_staff_delete on public.order_status_history;

-- ------------------------------------------------------------------
-- 4. Chat: the server decides the sender role; attachments must be
--    files in Barny's own Cloudinary account.
-- ------------------------------------------------------------------
create or replace function public.set_message_sender_role()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  new.sender_id := auth.uid();
  select case a.role when 'super_admin' then 'super_admin' else 'agent' end
    into new.sender_role
  from public.admin_users a where a.user_id = auth.uid();
  if new.sender_role is null then
    new.sender_role := 'customer';
  end if;
  new.created_at := now();
  return new;
end;
$$;

drop trigger if exists order_messages_set_sender_role on public.order_messages;
create trigger order_messages_set_sender_role
  before insert on public.order_messages
  for each row execute function public.set_message_sender_role();

alter table public.order_messages drop constraint if exists order_messages_attachment_url_valid;
alter table public.order_messages add constraint order_messages_attachment_url_valid
  check (attachment_url is null or attachment_url like 'https://res.cloudinary.com/wztfczca/%');

alter table public.order_messages drop constraint if exists order_messages_length_limits;
alter table public.order_messages add constraint order_messages_length_limits
  check (length(body) <= 4000 and length(coalesce(attachment_name, '')) <= 255);

-- ------------------------------------------------------------------
-- 5. Table privileges: revoke the platform defaults, grant only what
--    each role actually uses. RLS still applies on top of these.
-- ------------------------------------------------------------------
revoke all on public.customers, public.admin_users, public.orders, public.order_items,
  public.order_status_history, public.deliveries, public.order_messages,
  public.notifications, public.product_categories, public.products
  from anon, authenticated;

grant select on public.product_categories, public.products to anon;

grant select on public.customers to authenticated;
grant update (full_name, phone, company_name, address) on public.customers to authenticated;

grant select on public.admin_users to authenticated;

grant select, delete on public.orders to authenticated;
grant update (order_status, payment_status, delivery_status, total_amount,
              expected_delivery_date, actual_delivery_date, tracking_number,
              delivery_address, notes)
  on public.orders to authenticated;

grant select, insert, update, delete on public.order_items to authenticated;
grant select on public.order_status_history to authenticated;
grant select, insert, update, delete on public.deliveries to authenticated;
grant select, insert on public.order_messages to authenticated;
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;
grant select, insert, update, delete on public.product_categories, public.products to authenticated;

-- Future tables start closed; each must be granted explicitly.
alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated;

-- ------------------------------------------------------------------
-- 6. Email only what one person needs to act on. Staff broadcasts
--    (new quote, customer message before anyone has claimed it) stay
--    in-app; they no longer email every staff member.
-- ------------------------------------------------------------------
create or replace function public.dispatch_notification_email()
returns trigger
language plpgsql
security definer
set search_path = public, net, vault, pg_temp
as $$
declare
  shared_secret text;
  order_claimed_by uuid;
begin
  if new.type = 'new_quote_request' then
    return new;
  end if;

  if new.type = 'new_message'
     and exists (select 1 from public.admin_users a where a.user_id = new.recipient_user_id) then
    select claimed_by into order_claimed_by from public.orders where id = new.order_id;
    if order_claimed_by is distinct from new.recipient_user_id then
      return new;
    end if;
  end if;

  select decrypted_secret into shared_secret
  from vault.decrypted_secrets
  where name = 'notification_webhook_secret'
  limit 1;

  perform net.http_post(
    url := 'https://yrazvsrgiawfdhsailyj.supabase.co/functions/v1/send-notification-email',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-webhook-secret', coalesce(shared_secret, '')
    ),
    body := jsonb_build_object('type', 'INSERT', 'table', 'notifications', 'record', to_jsonb(new)),
    timeout_milliseconds := 5000
  );
  return new;
end;
$$;

commit;

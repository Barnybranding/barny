-- Sanity limits on money fields so a typing slip can never produce an absurd
-- order. The staff screens enforce the same limits with friendly messages.
begin;

alter table public.order_items drop constraint if exists order_items_unit_price_limit;
alter table public.order_items add constraint order_items_unit_price_limit
  check (unit_price is null or (unit_price >= 0 and unit_price <= 10000000));

alter table public.order_charges drop constraint if exists order_charges_amount_limit;
alter table public.order_charges add constraint order_charges_amount_limit
  check (amount <= 100000000 and (discount_value is null or discount_type = 'percent' or discount_value <= 100000000));

commit;

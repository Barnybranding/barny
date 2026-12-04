-- A finished (completed or cancelled) order can't be sent back to the waiting list.
begin;
create or replace function public.release_quote(target_order_id uuid)
returns public.orders
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  updated_order public.orders;
begin
  if not public.is_admin() then
    raise exception 'Only staff can release a quote request';
  end if;

  update public.orders
    set claimed_by = null, claimed_at = null
    where id = target_order_id and (claimed_by = auth.uid() or public.is_super_admin())
      and order_status not in ('completed', 'cancelled')
    returning * into updated_order;

  if updated_order.id is null then
    raise exception 'This order can''t be released. It is either finished or not yours.';
  end if;

  return updated_order;
end;
$$;
commit;

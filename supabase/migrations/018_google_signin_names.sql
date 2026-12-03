-- Google sign-in provides the person's name as "name" (and usually
-- "full_name"). Use whichever is there, and fall back to the start of the
-- email address, so a customer record is never created with a blank name.
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if coalesce(new.raw_user_meta_data ->> 'role', '') = 'agent' then
    return new;
  end if;

  insert into public.customers (auth_user_id, full_name, email, phone, company_name, address)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
      case when new.raw_user_meta_data ? 'full_name' then '' else initcap(regexp_replace(split_part(coalesce(new.email, ''), '@', 1), '[^A-Za-z]+', ' ', 'g')) end,
      ''
    ),
    coalesce(new.email, ''),
    nullif(new.raw_user_meta_data ->> 'phone', ''),
    nullif(new.raw_user_meta_data ->> 'company_name', ''),
    nullif(new.raw_user_meta_data ->> 'address', '')
  )
  on conflict (auth_user_id) do update
    set email = excluded.email,
        updated_at = now();
  return new;
end;
$$;

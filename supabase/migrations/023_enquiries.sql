-- Corporate quote enquiries from the public website. A visitor needs no
-- account: the submit-enquiry Edge Function (bot check + rate limit) is the
-- only thing that can create a row. Staff work them in the console.
-- Purely additive: nothing existing is changed.

begin;

create sequence if not exists public.barny_enquiry_number_seq start 1001;

create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default ('BQ-' || nextval('public.barny_enquiry_number_seq')),
  organisation text not null,
  contact_name text not null,
  email text not null,
  phone text not null,
  organisation_type text,
  category text,
  description text not null,
  quantity text,
  delivery_date date,
  budget text,
  attachment_path text,
  attachment_name text,
  status text not null default 'new',
  assigned_to uuid references public.admin_users(user_id) on delete set null,
  staff_notes text not null default '',
  -- A one-way hash of the sender's address, used only to limit repeat sending.
  source_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint enquiries_status_valid check (status in ('new', 'in_progress', 'quoted', 'won', 'closed')),
  constraint enquiries_lengths check (
    length(trim(organisation)) between 1 and 160
    and length(trim(contact_name)) between 1 and 120
    and length(email) between 5 and 200
    and length(phone) between 7 and 30
    and length(trim(description)) between 10 and 4000
    and coalesce(length(organisation_type), 0) <= 60
    and coalesce(length(category), 0) <= 80
    and coalesce(length(quantity), 0) <= 200
    and coalesce(length(budget), 0) <= 100
    and length(staff_notes) <= 4000
  )
);

create index if not exists enquiries_created_idx on public.enquiries(created_at desc);
create index if not exists enquiries_source_idx on public.enquiries(source_hash, created_at);

revoke all on sequence public.barny_enquiry_number_seq from public, anon, authenticated;

drop trigger if exists enquiries_set_updated_at on public.enquiries;
create trigger enquiries_set_updated_at before update on public.enquiries
  for each row execute function public.set_updated_at();

alter table public.enquiries enable row level security;

revoke all on public.enquiries from anon, authenticated;
grant select on public.enquiries to authenticated;
-- Staff may only change how an enquiry is being handled, never what was sent.
grant update (status, assigned_to, staff_notes) on public.enquiries to authenticated;

-- Same visibility as orders: unclaimed ones are open to all staff, claimed
-- ones to their owner and super admins.
drop policy if exists enquiries_staff_select on public.enquiries;
create policy enquiries_staff_select on public.enquiries for select to authenticated
  using (public.is_super_admin() or (public.is_admin() and (assigned_to is null or assigned_to = auth.uid())));

drop policy if exists enquiries_staff_update on public.enquiries;
create policy enquiries_staff_update on public.enquiries for update to authenticated
  using (public.is_super_admin() or (public.is_admin() and (assigned_to is null or assigned_to = auth.uid())))
  with check (public.is_super_admin() or (public.is_admin() and (assigned_to is null or assigned_to = auth.uid())));

drop policy if exists enquiries_super_admin_delete on public.enquiries;
create policy enquiries_super_admin_delete on public.enquiries for delete to authenticated
  using (public.is_super_admin());
grant delete on public.enquiries to authenticated;

-- Tell super admins about a new enquiry, and an agent when one is given to them.
create or replace function public.notify_enquiry()
returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if tg_op = 'INSERT' then
    -- Test submissions must not email real staff.
    if new.email ilike '%@barnytest.dev' then return new; end if;
    insert into public.notifications (recipient_user_id, type, title, body)
    select a.user_id, 'enquiry_new', 'New corporate enquiry ' || new.reference,
           new.organisation || ' (' || new.contact_name || ') has asked for a quote.'
    from public.admin_users a where a.role = 'super_admin' and a.active;
  elsif new.assigned_to is not null
        and new.assigned_to is distinct from old.assigned_to
        and new.assigned_to is distinct from auth.uid() then
    insert into public.notifications (recipient_user_id, type, title, body)
    values (new.assigned_to, 'enquiry_assigned', 'Enquiry ' || new.reference || ' assigned to you',
            new.organisation || ' (' || new.contact_name || ')');
  end if;
  return new;
end $$;

drop trigger if exists enquiries_notify on public.enquiries;
create trigger enquiries_notify after insert or update of assigned_to on public.enquiries
  for each row execute function public.notify_enquiry();

-- Attached briefs go in a private bucket. Only the Edge Function writes to it;
-- staff can read a file only if they can see the enquiry it belongs to.
insert into storage.buckets (id, name, public, file_size_limit)
values ('enquiry-files', 'enquiry-files', false, 10485760)
on conflict (id) do nothing;

drop policy if exists enquiry_files_staff_read on storage.objects;
create policy enquiry_files_staff_read on storage.objects for select to authenticated
  using (
    bucket_id = 'enquiry-files'
    and exists (select 1 from public.enquiries e where e.attachment_path = storage.objects.name)
  );

commit;

-- Catalogue fields for the rebuilt storefront: real product detail pages
-- need specs, minimum quantities, turnaround, indicative pricing and a
-- gallery. Every column is optional so existing products keep working
-- until their content is filled in.

begin;

alter table public.product_categories
  add column if not exists description text,
  add column if not exists image_url text;

alter table public.products
  add column if not exists short_description text,
  add column if not exists specs jsonb not null default '[]'::jsonb,
  add column if not exists price_from numeric(14,2),
  add column if not exists min_quantity integer,
  add column if not exists turnaround_min_days integer,
  add column if not exists turnaround_max_days integer,
  add column if not exists lane text not null default 'estimate',
  add column if not exists gallery jsonb not null default '[]'::jsonb,
  add column if not exists is_featured boolean not null default false,
  add column if not exists seo_title text,
  add column if not exists seo_description text;

alter table public.products drop constraint if exists products_lane_valid;
alter table public.products add constraint products_lane_valid
  check (lane in ('instant', 'estimate', 'bespoke'));

alter table public.products drop constraint if exists products_numbers_valid;
alter table public.products add constraint products_numbers_valid check (
  (price_from is null or price_from >= 0)
  and (min_quantity is null or min_quantity >= 1)
  and (turnaround_min_days is null or turnaround_min_days >= 0)
  and (turnaround_max_days is null or turnaround_max_days >= coalesce(turnaround_min_days, 0))
);

alter table public.products drop constraint if exists products_json_shapes;
alter table public.products add constraint products_json_shapes check (
  jsonb_typeof(specs) = 'array' and jsonb_typeof(gallery) = 'array'
);

create index if not exists products_featured_idx on public.products(is_featured) where is_featured;

commit;

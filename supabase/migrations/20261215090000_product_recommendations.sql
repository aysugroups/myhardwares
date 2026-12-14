-- MY HARDWARES catalog and cross-sell foundation.
-- Apply only after reviewing the product/category mapping against the live catalog.
begin;

create table if not exists public.product_recommendations (
  id uuid primary key default gen_random_uuid(),
  source_product_id uuid not null references public.products(id) on delete cascade,
  recommended_product_id uuid not null references public.products(id) on delete cascade,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint product_recommendations_unique_pair unique (source_product_id, recommended_product_id),
  constraint product_recommendations_not_self check (source_product_id <> recommended_product_id)
);

create index if not exists product_recommendations_source_idx
  on public.product_recommendations(source_product_id, is_active, sort_order);

alter table public.product_recommendations enable row level security;

grant select on public.product_recommendations to anon, authenticated;
grant insert, update, delete on public.product_recommendations to authenticated;

drop policy if exists product_recommendations_public_read on public.product_recommendations;
create policy product_recommendations_public_read
  on public.product_recommendations for select
  to anon, authenticated
  using (
    is_active
    and exists (select 1 from public.products p where p.id = recommended_product_id and p.status = 'published' and p.stock > 0)
  );

drop policy if exists product_recommendations_admin_manage on public.product_recommendations;
create policy product_recommendations_admin_manage
  on public.product_recommendations for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

commit;

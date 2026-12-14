-- Extend product-to-product recommendations with admin-configured placement and bundle offers.
begin;

alter table public.product_recommendations
  add column if not exists recommendation_type text not null default 'complete_setup',
  add column if not exists offer_type text not null default 'none',
  add column if not exists offer_value numeric(12,2),
  add column if not exists offer_label text,
  add column if not exists offer_starts_at timestamptz,
  add column if not exists offer_ends_at timestamptz;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'product_recommendations_type_check') then
    alter table public.product_recommendations
      add constraint product_recommendations_type_check
      check (recommendation_type in ('complete_setup','frequently_bought_together','compatible_accessory','similar_product'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'product_recommendations_offer_type_check') then
    alter table public.product_recommendations
      add constraint product_recommendations_offer_type_check
      check (offer_type in ('none','percentage','fixed'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'product_recommendations_offer_value_check') then
    alter table public.product_recommendations
      add constraint product_recommendations_offer_value_check
      check (
        (offer_type = 'none' and offer_value is null)
        or (offer_type = 'percentage' and offer_value > 0 and offer_value <= 100)
        or (offer_type = 'fixed' and offer_value > 0)
      );
  end if;
  if not exists (select 1 from pg_constraint where conname = 'product_recommendations_offer_dates_check') then
    alter table public.product_recommendations
      add constraint product_recommendations_offer_dates_check
      check (offer_starts_at is null or offer_ends_at is null or offer_ends_at > offer_starts_at);
  end if;
end $$;

commit;

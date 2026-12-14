-- Apply configured product bundle discounts at the authoritative order-pricing layer.
-- This migration is committed for review only; it is not applied to the live database here.
begin;

create or replace function public.calculate_product_bundle_discount(p_items jsonb)
returns numeric
language sql
stable
set search_path = public
as $$
  with cart as (
    select (item->>'product_id')::uuid as product_id,
           sum((item->>'quantity')::integer)::integer as quantity
    from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) item
    group by (item->>'product_id')::uuid
  ),
  eligible as (
    select
      r.recommended_product_id,
      target.quantity,
      case
        when r.offer_type = 'percentage'
          then round((case when target_product.sale_price > 0 and target_product.sale_price < target_product.price
                           then target_product.sale_price else target_product.price end) * r.offer_value / 100.0, 2)
        when r.offer_type = 'fixed'
          then least(case when target_product.sale_price > 0 and target_product.sale_price < target_product.price
                          then target_product.sale_price else target_product.price end, r.offer_value)
        else 0
      end as per_unit_saving,
      row_number() over (
        partition by r.recommended_product_id
        order by
          case
            when r.offer_type = 'percentage'
              then (case when target_product.sale_price > 0 and target_product.sale_price < target_product.price
                         then target_product.sale_price else target_product.price end) * r.offer_value / 100.0
            when r.offer_type = 'fixed'
              then least(case when target_product.sale_price > 0 and target_product.sale_price < target_product.price
                              then target_product.sale_price else target_product.price end, r.offer_value)
            else 0
          end desc,
          r.sort_order asc
      ) as offer_rank
    from cart source
    join public.product_recommendations r
      on r.source_product_id = source.product_id
     and r.is_active = true
     and r.offer_type in ('percentage', 'fixed')
     and (r.offer_starts_at is null or r.offer_starts_at <= now())
     and (r.offer_ends_at is null or r.offer_ends_at > now())
    join cart target on target.product_id = r.recommended_product_id
    join public.products target_product on target_product.id = target.product_id
    where source.product_id <> target.product_id
      and target_product.status = 'published'
  )
  select coalesce(round(sum(per_unit_saving * quantity), 2), 0)
  from eligible
  where offer_rank = 1;
$$;

revoke all on function public.calculate_product_bundle_discount(jsonb) from public, anon, authenticated;

create or replace function public.create_pending_order(
  p_user_id uuid,
  p_items jsonb,
  p_address jsonb,
  p_coupon text
)
returns json
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  rec record;
  prod products%rowtype;
  qty int;
  unit_p numeric;
  line_tot numeric;
  img_url text;
  v_subtotal numeric := 0;
  v_discount numeric := 0;
  v_bundle_discount numeric := 0;
  v_shipping numeric := 0;
  v_tax numeric := 0;
  v_total numeric := 0;
  v_coupon_code text := null;
  v_order_id uuid;
  v_order_number text;
  s jsonb;
  cp json;
  free_thr numeric;
  ship_fee numeric;
  tax_pct numeric;
begin
  if p_user_id is null then
    raise exception 'User authentication is required';
  end if;

  if auth.uid() is not null and auth.uid() <> p_user_id then
    raise exception 'Unauthorized';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Cart is empty';
  end if;

  if p_address is null
     or jsonb_typeof(p_address) <> 'object'
     or length(trim(coalesce(p_address->>'full_name', ''))) = 0
     or length(trim(coalesce(p_address->>'phone', ''))) = 0
     or length(trim(coalesce(p_address->>'line1', ''))) = 0
     or length(trim(coalesce(p_address->>'city', ''))) = 0
     or length(trim(coalesce(p_address->>'state', ''))) = 0
     or length(trim(coalesce(p_address->>'pincode', ''))) = 0 then
    raise exception 'Complete delivery address is required';
  end if;

  for rec in
    select it->>'product_id' as raw_pid, it->>'quantity' as raw_qty
    from jsonb_array_elements(p_items) as it
  loop
    if rec.raw_pid is null or length(trim(rec.raw_pid)) = 0 then
      raise exception 'Product ID is required';
    end if;
    if rec.raw_qty is null or rec.raw_qty !~ '^[0-9]+$' or (rec.raw_qty)::int <= 0 or (rec.raw_qty)::int > 1000 then
      raise exception 'Invalid product quantity';
    end if;
  end loop;

  insert into orders (
    user_id, address, subtotal, discount, coupon_code, shipping, tax, total,
    payment_method, payment_confirmation_requested, payment_status, status
  ) values (
    p_user_id, p_address, 0, 0, null, 0, 0, 0,
    'razorpay', false, 'pending', 'pending_payment'
  ) returning id, order_number into v_order_id, v_order_number;

  for rec in
    select
      (it->>'product_id')::uuid as product_id,
      sum((it->>'quantity')::int)::int as total_qty
    from jsonb_array_elements(p_items) as it
    group by (it->>'product_id')::uuid
    order by (it->>'product_id')::uuid
  loop
    select * into prod from products where id = rec.product_id;
    if not found or prod.status <> 'published' then
      raise exception 'Product is unavailable';
    end if;

    qty := rec.total_qty;
    if qty <= 0 or qty > 1000 then
      raise exception 'Invalid quantity for %', prod.name;
    end if;

    if prod.stock < qty then
      raise exception 'Insufficient stock for %', prod.name;
    end if;

    if prod.sale_price is not null and prod.sale_price > 0 and prod.sale_price < prod.price then
      unit_p := prod.sale_price;
    else
      unit_p := prod.price;
    end if;

    line_tot := round(unit_p * qty, 2);
    v_subtotal := v_subtotal + line_tot;

    select url into img_url
    from product_images
    where product_id = prod.id
    order by is_primary desc, sort_order asc
    limit 1;

    insert into order_items (order_id, product_id, product_name, sku, unit_price, quantity, line_total, image_url)
    values (v_order_id, prod.id, prod.name, prod.sku, unit_p, qty, line_tot, img_url);
  end loop;

  if p_coupon is not null and length(trim(p_coupon)) > 0 then
    cp := validate_coupon(trim(p_coupon), v_subtotal, p_user_id);
    if not coalesce((cp->>'valid')::boolean, false) then
      raise exception '%', coalesce(cp->>'message', 'Invalid or expired coupon');
    end if;
    v_discount := coalesce((cp->>'discount')::numeric, 0);
    v_coupon_code := upper(trim(p_coupon));
  end if;

  v_bundle_discount := public.calculate_product_bundle_discount(p_items);
  v_discount := least(v_subtotal, v_discount + v_bundle_discount);

  select data into s from site_settings where id = 1;
  free_thr := coalesce((s->>'free_shipping_threshold')::numeric, 999);
  ship_fee := coalesce((s->>'shipping_fee')::numeric, 79);
  tax_pct  := coalesce((s->>'tax_percent')::numeric, 0);

  v_shipping := case when v_subtotal >= free_thr then 0 else ship_fee end;
  v_tax := round((greatest(0, v_subtotal - v_discount)) * tax_pct / 100.0, 2);
  v_total := greatest(0, v_subtotal - v_discount) + v_shipping + v_tax;

  update orders set
    subtotal = v_subtotal,
    discount = v_discount,
    coupon_code = v_coupon_code,
    shipping = v_shipping,
    tax = v_tax,
    total = v_total
  where id = v_order_id;

  insert into order_status_history (order_id, status, note)
  values (v_order_id, 'pending_payment', 'Order created, awaiting Razorpay payment');

  return json_build_object(
    'order_id', v_order_id,
    'order_number', v_order_number,
    'amount', round(v_total * 100),
    'breakdown', json_build_object(
      'subtotal', v_subtotal,
      'discount', v_discount,
      'bundle_discount', v_bundle_discount,
      'shipping', v_shipping,
      'tax', v_tax,
      'total', v_total
    )
  );
end $function$;

commit;

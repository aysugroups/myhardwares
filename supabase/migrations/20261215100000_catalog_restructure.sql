-- Consolidate the legacy catalog into four storefront categories.
-- Existing category IDs and product records are retained; products are reassigned, never deleted.
begin;

update public.categories set
  name = 'Door Hardware', slug = 'door-hardware',
  description = 'Locks and essential door fittings.',
  sort_order = 1, is_active = true
where id = 'e7b12769-2d45-4d9e-a7d6-072d05d6618f';

update public.categories set
  name = 'Cabinet Hardware', slug = 'cabinet-hardware',
  description = 'Handles, hinges and functional cabinet fittings.',
  sort_order = 2, is_active = true
where id = '6b8a6233-4dee-4683-b0b5-31c0ee939385';

update public.categories set
  name = 'Wardrobe & Kitchen Hardware', slug = 'wardrobe-kitchen-hardware',
  description = 'Storage, wardrobe and kitchen organisation hardware.',
  sort_order = 3, is_active = true
where id = '4bf10d3c-9508-4921-b0e3-5d6943078942';

update public.categories set
  name = 'Kitchen Appliances', slug = 'kitchen-appliances',
  description = 'Kitchen chimneys and related accessories.',
  sort_order = 4, is_active = true
where id = 'e7f509d8-5b39-445d-8199-fe3bc8886371';

-- Keep legacy category records for referential integrity, but remove them from storefront navigation.
update public.categories set is_active = false
where id not in (
  'e7b12769-2d45-4d9e-a7d6-072d05d6618f',
  '6b8a6233-4dee-4683-b0b5-31c0ee939385',
  '4bf10d3c-9508-4921-b0e3-5d6943078942',
  'e7f509d8-5b39-445d-8199-fe3bc8886371'
);

-- Insert all requested subcategories idempotently.
insert into public.subcategories (category_id, name, slug, is_active, sort_order)
select c.id, v.name, v.slug, true, v.sort_order
from (values
  ('door-hardware','Rim Locks','rim-locks',1),
  ('door-hardware','Mortise Locks','mortise-locks',2),
  ('door-hardware','Digital Locks','digital-locks',3),
  ('door-hardware','Door Closers','door-closers',4),
  ('door-hardware','Door Handles','door-handles',5),
  ('door-hardware','Tower Bolts','tower-bolts',6),
  ('cabinet-hardware','Cabinet Handles','cabinet-handles',1),
  ('cabinet-hardware','Cabinet Knobs','cabinet-knobs',2),
  ('cabinet-hardware','Cabinet Hinges','cabinet-hinges',3),
  ('cabinet-hardware','Magnetic Catches','magnetic-catches',4),
  ('cabinet-hardware','Cabinet Locks','cabinet-locks',5),
  ('cabinet-hardware','Cabinet Accessories','cabinet-accessories',6),
  ('wardrobe-kitchen-hardware','Kitchen Baskets','kitchen-baskets',1),
  ('wardrobe-kitchen-hardware','Drawer Channels','drawer-channels',2),
  ('wardrobe-kitchen-hardware','Hinges','hinges',3),
  ('wardrobe-kitchen-hardware','Tandem Boxes','tandem-boxes',4),
  ('wardrobe-kitchen-hardware','Telescopic Channels','telescopic-channels',5),
  ('wardrobe-kitchen-hardware','Lift-Up Systems','lift-up-systems',6),
  ('wardrobe-kitchen-hardware','Corner Units','corner-units',7),
  ('kitchen-appliances','Kitchen Chimneys','kitchen-chimneys',1),
  ('kitchen-appliances','Chimney Accessories','chimney-accessories',2)
) as v(category_slug,name,slug,sort_order)
join public.categories c on c.slug = v.category_slug
where not exists (
  select 1 from public.subcategories s
  where s.category_id = c.id and s.slug = v.slug
);

-- Reassign products using their existing category and clear product-name signals.
-- Ambiguous products remain in the correct parent category without a guessed subcategory.
update public.products
set category_id = 'e7b12769-2d45-4d9e-a7d6-072d05d6618f',
    subcategory_id = (select id from public.subcategories where category_id='e7b12769-2d45-4d9e-a7d6-072d05d6618f' and slug='rim-locks' limit 1)
where category_id = '467dbb36-7232-4ced-b630-8a831523e8ca';

update public.products
set category_id = 'e7b12769-2d45-4d9e-a7d6-072d05d6618f',
    subcategory_id = case
      when name ilike '%mortice lock%' or name ilike '%mortise lock%'
        then (select id from public.subcategories where category_id='e7b12769-2d45-4d9e-a7d6-072d05d6618f' and slug='mortise-locks' limit 1)
      when name ilike '%door handle%'
        then (select id from public.subcategories where category_id='e7b12769-2d45-4d9e-a7d6-072d05d6618f' and slug='door-handles' limit 1)
      else null
    end
where category_id = '3f321160-3ba5-4ae2-8162-7f5b7f1a1b07';

update public.products
set category_id = 'e7b12769-2d45-4d9e-a7d6-072d05d6618f',
    subcategory_id = (select id from public.subcategories where category_id='e7b12769-2d45-4d9e-a7d6-072d05d6618f' and slug='digital-locks' limit 1)
where category_id = '35097d94-18a9-4537-9a72-2f5a7dd29939';

update public.products
set category_id = '6b8a6233-4dee-4683-b0b5-31c0ee939385',
    subcategory_id = (select id from public.subcategories where category_id='6b8a6233-4dee-4683-b0b5-31c0ee939385' and slug='cabinet-hinges' limit 1)
where category_id = 'afef8f05-babf-4672-9934-7640618c4f21';

update public.products
set category_id = '4bf10d3c-9508-4921-b0e3-5d6943078942',
    subcategory_id = case
      when name ilike '%telescopic%' then
        (select id from public.subcategories where category_id='4bf10d3c-9508-4921-b0e3-5d6943078942' and slug='telescopic-channels' limit 1)
      when name ilike '%ball bearing slide%' then
        (select id from public.subcategories where category_id='4bf10d3c-9508-4921-b0e3-5d6943078942' and slug='drawer-channels' limit 1)
      else null
    end
where category_id = '4f228c96-3ee7-47fd-b2cf-5de4be7395d5';

-- Move the existing chimney product into Kitchen Appliances.
update public.products
set category_id = 'e7f509d8-5b39-445d-8199-fe3bc8886371',
    subcategory_id = (select id from public.subcategories where category_id='e7f509d8-5b39-445d-8199-fe3bc8886371' and slug='kitchen-chimneys' limit 1)
where category_id = '4bf10d3c-9508-4921-b0e3-5d6943078942'
  and name ilike '%chimney%';

-- Keep the existing safe/locker product intact, but do not falsely classify it as door or cabinet hardware.
-- Leave it uncategorized so it remains available in All Products/search without a misleading category.
update public.products
set category_id = null, subcategory_id = null
where category_id = 'fad9e9c0-ca52-4a21-8ceb-7b81feb007d0';

commit;

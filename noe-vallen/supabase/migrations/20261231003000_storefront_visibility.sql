-- Derive visibility from the saved menu and section switches without changing statuses.
create view public.storefront_visibility_rules as
with recursive menu_items as (
  select i.value as item,
    coalesce(v.value -> m.key = 'false'::jsonb, false) or i.value -> 'enabled' = 'false'::jsonb as hidden
  from public.menus m
  left join public.settings v on v.key = 'menu_visibility'
  cross join lateral jsonb_array_elements(m.items) i
  union all
  select i.value,
    coalesce(parent.hidden, false) or i.value -> 'enabled' = 'false'::jsonb
  from menu_items parent
  cross join lateral jsonb_array_elements(coalesce(parent.item -> 'items', '[]'::jsonb)) i
), sections as (
  select s.value as section
  from public.pages p cross join lateral jsonb_array_elements(p.sections) s
  where p.status = 'published'
  union all
  select s.value
  from public.settings cfg
  cross join lateral jsonb_each(cfg.value) layout
  cross join lateral jsonb_each(layout.value) slot
  cross join lateral jsonb_array_elements(coalesce(slot.value -> 'sections', '[]'::jsonb)) s
  where cfg.key = 'storefront'
), category_slugs as (
  select section #>> '{settings,collection}' as slug
  from sections where section -> 'enabled' = 'false'::jsonb
    and section ->> 'type' in ('product-rail', 'signature-pieces')
  union all
  select i.value ->> 'collection'
  from sections cross join lateral jsonb_array_elements(coalesce(section -> 'items', '[]'::jsonb)) i
  where section -> 'enabled' = 'false'::jsonb and section ->> 'type' in ('collection-stories', 'category-index')
)
select array[regexp_replace(split_part(split_part(item ->> 'url', '#', 1), '?', 1), '/+$', '')] as paths,
  '{}'::text[] as category_slugs
from menu_items
where hidden and item ->> 'url' ~ '^/[^/\\]'
  and item ->> 'url' !~ '^/(admin|api|auth|account|bag|checkout|checkout-reminders|forms|newsletter|order)(/|[?#]|$)'
union all
select '{}'::text[], array[slug] from category_slugs where coalesce(slug, '') <> '';

create view public.storefront_hidden_pages as
with recursive hidden as (
  select p.id, p.slug from public.pages p
  where exists (select 1 from public.storefront_visibility_rules r where ('/' || p.slug) = any(r.paths))
  union
  select p.id, p.slug from public.pages p join hidden h on p.parent_id = h.id
)
select * from hidden;

create view public.storefront_hidden_categories as
with recursive roots as (
  select c.id from public.categories c
  where exists (
    select 1 from public.storefront_visibility_rules r
    where c.slug = any(r.category_slugs)
       or ('/collections/' || c.slug) = any(r.paths)
       or ('/' || c.slug) = any(r.paths)
  )
  union
  select c.id from public.categories c join public.storefront_hidden_pages p on p.slug = c.slug
  union
  select c.id
  from public.storefront_hidden_pages h join public.pages p on p.id = h.id
  cross join lateral jsonb_array_elements(p.sections) s
  join public.categories c on c.slug = s #>> '{settings,collection}'
  where s ->> 'type' in ('product-rail', 'signature-pieces')
  union
  select c.id
  from public.storefront_hidden_pages h join public.pages p on p.id = h.id
  cross join lateral jsonb_array_elements(p.sections) s
  cross join lateral jsonb_array_elements(coalesce(s -> 'items', '[]'::jsonb)) i
  join public.categories c on c.slug = i ->> 'collection'
  where s ->> 'type' in ('collection-stories', 'category-index')
), hidden as (
  select id from roots
  union
  select c.id from public.categories c join hidden h on c.parent_id = h.id
)
select id from hidden;

create view public.storefront_hidden_products as
select p.id from public.products p
where exists (
  select 1 from public.storefront_visibility_rules r where ('/products/' || p.slug) = any(r.paths)
) or exists (
  select 1 from public.product_categories pc
  join public.storefront_hidden_categories c on c.id = pc.category_id where pc.product_id = p.id
) or exists (
  select 1 from public.storefront_hidden_categories c where c.id = p.primary_category_id
);

revoke all on public.storefront_visibility_rules, public.storefront_hidden_pages,
  public.storefront_hidden_categories, public.storefront_hidden_products from public, anon, authenticated;

-- Serialize visibility-affecting edits against checkout's final availability check.
create function public.lock_storefront_visibility() returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
  perform pg_advisory_xact_lock(171471325, 2);
  return null;
end;
$$;

create trigger visibility_menus_lock before insert or update or delete on public.menus
for each statement execute function public.lock_storefront_visibility();
create trigger visibility_settings_lock before insert or update or delete on public.settings
for each statement execute function public.lock_storefront_visibility();
create trigger visibility_pages_lock before insert or update or delete on public.pages
for each statement execute function public.lock_storefront_visibility();
create trigger visibility_categories_lock before insert or update or delete on public.categories
for each statement execute function public.lock_storefront_visibility();
create trigger visibility_products_lock before insert or update or delete on public.products
for each statement execute function public.lock_storefront_visibility();
create trigger visibility_product_categories_lock before insert or update or delete on public.product_categories
for each statement execute function public.lock_storefront_visibility();

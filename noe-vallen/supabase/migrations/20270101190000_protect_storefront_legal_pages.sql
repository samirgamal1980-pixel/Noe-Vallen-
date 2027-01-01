-- Menu visibility must not make checkout's legal pages unavailable.
create or replace view public.storefront_visibility_rules as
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
  and item ->> 'url' !~ '^/(admin|api|auth|account|bag|checkout|checkout-reminders|forms|newsletter|order|privacy-policy|terms-conditions)(/|[?#]|$)'
union all
select '{}'::text[], array[slug] from category_slugs where coalesce(slug, '') <> '';

create or replace view public.storefront_hidden_pages as
with recursive hidden as (
  select p.id, p.slug from public.pages p
  where p.slug not in ('privacy-policy', 'terms-conditions')
    and exists (select 1 from public.storefront_visibility_rules r where ('/' || p.slug) = any(r.paths))
  union
  select p.id, p.slug from public.pages p join hidden h on p.parent_id = h.id
  where p.slug not in ('privacy-policy', 'terms-conditions')
)
select * from hidden;

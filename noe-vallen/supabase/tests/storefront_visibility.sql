begin;

do $$
declare
  suffix text := gen_random_uuid()::text;
  menu_key text := 'visibility-test-' || suffix;
  second_menu_key text := 'visibility-test-overlap-' || suffix;
  page_slug text := 'visibility-page-' || suffix;
  category_slug text := 'visibility-category-' || suffix;
  child_page uuid;
  child_category uuid;
  product uuid;
  other_product uuid;
  draft_page uuid;
begin
  insert into public.pages (slug, title, status)
  values (page_slug, 'Visibility test', 'published');
  insert into public.pages (slug, title, parent_id, status)
  select 'visibility-child-' || suffix, 'Visibility child', id, 'published'
  from public.pages where slug = page_slug returning id into child_page;
  insert into public.pages (slug, title, status)
  values ('visibility-draft-' || suffix, 'Visibility draft', 'draft')
  returning id into draft_page;
  insert into public.pages (slug, title, status)
  values ('privacy-policy', 'Privacy policy', 'published'),
    ('terms-conditions', 'Terms and conditions', 'published')
  on conflict (slug) do nothing;
  update public.pages set parent_id = (select id from public.pages where slug = page_slug)
  where slug in ('privacy-policy', 'terms-conditions');

  insert into public.categories (slug, title)
  values (category_slug, 'Visibility category');
  insert into public.categories (slug, title, parent_id)
  select 'visibility-child-category-' || suffix, 'Visibility child category', id
  from public.categories where slug = category_slug returning id into child_category;
  insert into public.products (slug, title, status, primary_category_id)
  values ('visibility-product-' || suffix, 'Visibility product', 'active', child_category)
  returning id into product;
  insert into public.products (slug, title, status)
  values ('visibility-other-' || suffix, 'Other visibility product', 'active')
  returning id into other_product;

  insert into public.menus (key, name, items)
  values (menu_key, 'Visibility test', jsonb_build_array(
    jsonb_build_object('title', 'Page', 'url', '/' || page_slug, 'enabled', false),
    jsonb_build_object('title', 'Category', 'url', '/collections/' || category_slug, 'enabled', false),
    jsonb_build_object('title', 'Privacy', 'url', '/privacy-policy', 'enabled', false),
    jsonb_build_object('title', 'Terms', 'url', '/terms-conditions', 'enabled', false)
  ));

  if exists (select 1 from public.storefront_visibility_rules
    where '/privacy-policy' = any(paths) or '/terms-conditions' = any(paths)) then
    raise exception 'Essential legal pages must not become website-wide hide rules.';
  end if;
  if exists (select 1 from public.storefront_hidden_pages where slug in ('privacy-policy', 'terms-conditions')) then
    raise exception 'Essential legal pages must remain available when their parent is hidden.';
  end if;
  if not exists (select 1 from public.storefront_hidden_pages where id = child_page) then
    raise exception 'Hiding a page did not hide its child.';
  end if;
  if not exists (select 1 from public.storefront_hidden_categories where id = child_category) then
    raise exception 'Hiding a collection did not hide its child.';
  end if;
  if not exists (select 1 from public.storefront_hidden_products where id = product) then
    raise exception 'Hiding a collection did not hide its product.';
  end if;
  if exists (select 1 from public.storefront_hidden_products where id = other_product) then
    raise exception 'An unrelated product was hidden.';
  end if;

  insert into public.menus (key, name, items)
  values (second_menu_key, 'Visibility overlap test', jsonb_build_array(
    jsonb_build_object('title', 'Category', 'url', '/collections/' || category_slug, 'enabled', false)
  ));
  update public.menus set items = jsonb_build_array(
    jsonb_build_object('title', 'Page', 'url', '/' || page_slug, 'enabled', true),
    jsonb_build_object('title', 'Category', 'url', '/collections/' || category_slug, 'enabled', true)
  ) where key = menu_key;
  if exists (select 1 from public.storefront_hidden_pages where id = child_page) then
    raise exception 'Restoring the menu did not restore its previously hidden page.';
  end if;
  if not exists (select 1 from public.storefront_hidden_products where id = product) then
    raise exception 'A second hidden menu must keep the product hidden.';
  end if;
  delete from public.menus where key = second_menu_key;
  if exists (select 1 from public.storefront_hidden_categories where id = child_category)
    or exists (select 1 from public.storefront_hidden_products where id = product) then
    raise exception 'Removing the final hidden rule did not restore the collection and product.';
  end if;
  if (select status from public.pages where id = draft_page) <> 'draft'
    or (select status from public.products where id = product) <> 'active' then
    raise exception 'Visibility changes modified publication status.';
  end if;
end
$$;

rollback;

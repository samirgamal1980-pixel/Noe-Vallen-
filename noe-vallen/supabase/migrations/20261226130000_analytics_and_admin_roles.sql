-- Consent-based page/product analytics with limited raw-IP retention and granular admin roles.

alter table public.profiles drop constraint if exists profiles_role_check;
update public.profiles set role = 'store_manager' where role = 'staff';
alter table public.profiles
  add constraint profiles_role_check
  check (role in ('customer', 'owner', 'super_admin', 'store_manager', 'marketing_manager', 'support_agent'));

create table public.site_view_events (
  id bigint generated always as identity primary key,
  visitor_id uuid not null,
  viewed_at timestamptz not null default now(),
  page_path text not null check (page_path like '/%'),
  product_id uuid references public.products (id) on delete set null,
  product_slug text,
  client_ip inet
);
create index site_view_events_viewed_at_idx on public.site_view_events (viewed_at);
create index site_view_events_visitor_idx on public.site_view_events (visitor_id);
create index site_view_events_product_idx on public.site_view_events (product_slug, viewed_at)
  where product_slug is not null;
create index site_view_events_page_idx on public.site_view_events (page_path, viewed_at);
comment on table public.site_view_events is
  'Page/product views recorded only with analytics consent. client_ip is populated only with separate marketing consent and cleared after 365 days; events are deleted after 400 days.';

create table public.role_audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles (id) on delete set null,
  target_id uuid references public.profiles (id) on delete set null,
  old_role text not null,
  new_role text not null,
  changed_at timestamptz not null default now()
);
create index role_audit_log_changed_at_idx on public.role_audit_log (changed_at desc);

alter table public.site_view_events enable row level security;
alter table public.role_audit_log enable row level security;
revoke all on public.site_view_events from public, anon, authenticated;
revoke all on public.role_audit_log from public, anon, authenticated;

update public.settings
set value = jsonb_set(
  value,
  '{cookie_text}',
  to_jsonb('We use essential cookies to run the shop. With your permission, analytics counts visitors and records pages and products viewed. IP addresses are stored only when both analytics and marketing are enabled, and are cleared after 365 days.'::text),
  true
)
where key = 'site'
  and value->>'cookie_text' = 'We use essential cookies to run the shop. With your permission, we use a first-party analytics cookie to count unique visitors; we do not store IP addresses or page URLs. Marketing cookies help us show our collections elsewhere.';

update public.pages
set body = coalesce(body, '') || E'\n<h2>Website analytics and marketing measurement</h2>\n<p>If you choose Analytics, we record the pages you visit and the products you view, linked to a random first-party browser identifier, to report visitor and view totals. If you also choose Marketing, we record the IP address with those events for marketing measurement. IP addresses are cleared after 365 days; event records are removed after 400 days. Turning off Analytics removes the analytics history linked to your browser; turning off Marketing clears the IP addresses linked to that browser. You can change these choices in Cookie settings.</p>'
where slug = 'privacy-policy'
  and position('website analytics and marketing measurement' in lower(coalesce(body, ''))) = 0;

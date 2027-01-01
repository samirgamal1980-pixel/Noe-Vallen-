-- Dashboard analytics and percentage discount codes. No discount codes are created here.
create table public.discount_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z0-9][A-Z0-9_-]{2,31}$'),
  percent integer not null check (percent between 1 and 99),
  active boolean not null default false,
  expires_at timestamptz,
  max_uses integer check (max_uses > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.orders
  add column discount_code_id uuid references public.discount_codes (id) on delete set null,
  add column discount_code text,
  add column discount_percent integer check (discount_percent between 1 and 99),
  add column discount_amount integer not null default 0 check (discount_amount >= 0);
create index orders_discount_code_idx on public.orders (discount_code_id) where discount_code_id is not null;

create table public.site_funnel_events (
  id bigint generated always as identity primary key,
  visitor_id uuid not null,
  event_type text not null check (event_type in ('add_to_bag', 'checkout', 'order')),
  occurred_at timestamptz not null default now(),
  product_id uuid references public.products (id) on delete set null,
  country text check (country is null or country ~ '^[A-Z]{2}$'),
  source text check (source is null or source in ('direct', 'search', 'social', 'email', 'referral'))
);
create index site_funnel_events_time_idx on public.site_funnel_events (occurred_at);
create index site_funnel_events_visitor_idx on public.site_funnel_events (visitor_id, occurred_at);

alter table public.site_visitor_days
  add column country text check (country is null or country ~ '^[A-Z]{2}$'),
  add column source text check (source is null or source in ('direct', 'search', 'social', 'email', 'referral'));

create table public.site_bag_sessions (
  visitor_id uuid primary key,
  updated_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '30 days',
  submitted_at timestamptz,
  country text check (country is null or country ~ '^[A-Z]{2}$')
);
create index site_bag_sessions_updated_idx on public.site_bag_sessions (updated_at);
create table public.site_bag_items (
  visitor_id uuid not null references public.site_bag_sessions (visitor_id) on delete cascade,
  variant_id uuid not null references public.variants (id) on delete cascade,
  quantity integer not null check (quantity between 1 and 20),
  primary key (visitor_id, variant_id)
);

create table public.dashboard_goals (
  month date not null check (month = date_trunc('month', month)::date),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  amount bigint not null check (amount > 0),
  primary key (month, currency)
);

alter table public.discount_codes enable row level security;
alter table public.site_funnel_events enable row level security;
alter table public.site_bag_sessions enable row level security;
alter table public.site_bag_items enable row level security;
alter table public.dashboard_goals enable row level security;
revoke all on public.discount_codes from public, anon, authenticated;
revoke all on public.site_funnel_events from public, anon, authenticated;
revoke all on sequence public.site_funnel_events_id_seq from public, anon, authenticated;
revoke all on public.site_bag_sessions from public, anon, authenticated;
revoke all on public.site_bag_items from public, anon, authenticated;
revoke all on public.dashboard_goals from public, anon, authenticated;

update public.pages
set body = coalesce(body, '') || E'\n<h2>Additional consent-based shop analytics</h2>\n<p>With your renewed Analytics consent, we also record the broad traffic source, approximate country, products and quantities in your bag, and whether checkout was opened or an order was requested. We use a random first-party browser identifier. Country is estimated locally from your IP address using DB-IP Country Lite; the address is not sent to DB-IP. Without Marketing consent, it is not stored for analytics. Bag snapshots are removed after 30 days and other analytics events after 400 days. You can withdraw Analytics consent in Cookie settings, which deletes analytics linked to this browser without removing your bag. Country and traffic source estimates may be inaccurate.</p>'
where slug = 'privacy-policy'
  and position('additional consent-based shop analytics' in lower(coalesce(body, ''))) = 0;

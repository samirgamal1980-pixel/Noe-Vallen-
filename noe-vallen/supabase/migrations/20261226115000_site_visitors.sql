create table public.site_visitor_days (
  visitor_id uuid not null,
  visited_on date not null,
  primary key (visitor_id, visited_on)
);
create index site_visitor_days_date_idx on public.site_visitor_days (visited_on);
comment on table public.site_visitor_days is
  'Consent-based anonymous analytics: random first-party visitor ID and visit date only.';

create table public.site_analytics_cleanup (
  id boolean primary key default true check (id),
  last_cleaned_on date not null
);

alter table public.site_visitor_days enable row level security;
alter table public.site_analytics_cleanup enable row level security;
revoke all on public.site_visitor_days from public, anon, authenticated;
revoke all on public.site_analytics_cleanup from public, anon, authenticated;

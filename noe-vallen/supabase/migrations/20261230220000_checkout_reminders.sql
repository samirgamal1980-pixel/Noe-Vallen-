-- Separate, explicit consent for checkout reminder emails. Existing accounts are not opted in.
create table public.checkout_reminder_preferences (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  email text not null,
  enabled boolean not null default false,
  consented_at timestamptz,
  updated_at timestamptz not null default now(),
  unsubscribe_token uuid not null default gen_random_uuid() unique,
  last_sent_at timestamptz
);

-- Only an opaque browser identifier and activity time are stored, not bag contents.
create table public.checkout_reminder_bags (
  id uuid primary key,
  user_id uuid not null references public.checkout_reminder_preferences (user_id) on delete cascade,
  revision integer not null default 1,
  updated_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '30 days'
);
create index checkout_reminder_bags_user_idx on public.checkout_reminder_bags (user_id, updated_at desc);
create index checkout_reminder_bags_expiry_idx on public.checkout_reminder_bags (expires_at);

create table public.checkout_reminder_attempts (
  id uuid primary key default gen_random_uuid(),
  bag_id uuid not null references public.checkout_reminder_bags (id) on delete cascade,
  revision integer not null,
  status text not null check (status in ('pending', 'sent', 'failed', 'cancelled')),
  actor text not null,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);
create index checkout_reminder_attempts_bag_idx on public.checkout_reminder_attempts (bag_id, revision, created_at desc);

alter table public.checkout_reminder_preferences enable row level security;
alter table public.checkout_reminder_bags enable row level security;
alter table public.checkout_reminder_attempts enable row level security;
revoke all on public.checkout_reminder_preferences from public, anon, authenticated;
revoke all on public.checkout_reminder_bags from public, anon, authenticated;
revoke all on public.checkout_reminder_attempts from public, anon, authenticated;

update public.pages
set body = coalesce(body, '') || E'\n<h2>Checkout reminder emails</h2>\n<p>If you separately opt in from your account, we use your account email and an opaque browser identifier with your bag activity time to send a checkout reminder after at least 24 hours of inactivity. Bag contents are not stored for this purpose. Reminder records expire after 30 days; you can withdraw consent in your account or through the unsubscribe link in the email. Your bag remains on the original browser.</p>'
where slug = 'privacy-policy'
  and position('checkout reminder emails' in lower(coalesce(body, ''))) = 0;

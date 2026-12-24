-- Finance foundation: product cost, cost snapshots, refunds, and audited expenses.
alter table public.products
  add column cost_price integer check (cost_price >= 0);

alter table public.variants
  add column cost_price integer check (cost_price >= 0);

alter table public.order_items
  add column unit_cost_snapshot integer check (unit_cost_snapshot >= 0);

alter table public.orders
  add column refunded_at timestamptz;

update public.orders
set refunded_at = updated_at
where status = 'refunded' and refunded_at is null;

create table public.expenses (
  id          uuid primary key default gen_random_uuid(),
  description text not null check (length(trim(description)) > 0),
  category    text not null,
  amount      integer not null check (amount > 0),
  currency    text not null check (currency ~ '^[A-Z]{3}$'),
  spent_on    date not null,
  notes       text not null default '',
  created_by  uuid references auth.users (id) on delete set null,
  updated_by  uuid references auth.users (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  voided_at   timestamptz,
  voided_by   uuid references auth.users (id) on delete set null
);
create index expenses_date_currency_idx on public.expenses (spent_on, currency) where voided_at is null;

create table public.expense_events (
  id            uuid primary key default gen_random_uuid(),
  expense_id    uuid not null references public.expenses (id) on delete restrict,
  actor_id      uuid references auth.users (id) on delete set null,
  action        text not null check (action in ('created', 'updated', 'voided')),
  before_state  jsonb,
  after_state   jsonb,
  created_at    timestamptz not null default now()
);
create index expense_events_expense_idx on public.expense_events (expense_id, created_at desc);

alter table public.expenses enable row level security;
alter table public.expense_events enable row level security;
revoke all on public.expenses from anon, authenticated;
revoke all on public.expense_events from anon, authenticated;

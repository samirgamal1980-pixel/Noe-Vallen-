-- NOE VALLEN database
-- Run once in a new Supabase project: SQL Editor → New query → paste this file → Run.
-- (Or, with the Supabase CLI: supabase link, then supabase db push.)
--
-- The shop talks to this database from its own server through the connection string
-- (DATABASE_URL). The browser never queries these tables, so every table has Row Level
-- Security switched on with no policies: the public Data API cannot read or change them.
-- Customer accounts use Supabase Auth (auth.users). Images use Supabase Storage.

-- ---------------------------------------------------------------- settings
create table public.settings (
  key        text primary key,
  value      jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- people
create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  email      text not null,
  full_name  text,
  phone      text,
  role       text not null default 'customer' check (role in ('customer', 'staff', 'owner')),
  created_at timestamptz not null default now()
);
create index profiles_email_idx on public.profiles (lower(email));

-- A profile row for every new account, kept in step with the account's email.
create or replace function public.nv_handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, coalesce(new.email, ''), nullif(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end $$;

create or replace function public.nv_handle_user_email() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set email = coalesce(new.email, '') where id = new.id;
  return new;
end $$;

create trigger nv_on_auth_user_created after insert on auth.users
  for each row execute function public.nv_handle_new_user();
create trigger nv_on_auth_user_email after update of email on auth.users
  for each row execute function public.nv_handle_user_email();

-- ---------------------------------------------------------------- media
-- Every uploaded image is stored in the public "media" bucket in several widths:
--   <path>-<width>.webp   for each width in "widths"
create table public.media (
  id         uuid primary key default gen_random_uuid(),
  path       text not null unique,
  width      int not null,
  height     int not null,
  widths     int[] not null,
  alt        text not null default '',
  name       text,
  is_demo    boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- catalogue
create table public.colours (
  slug text primary key,
  name text not null,
  hex  text not null default '#cccccc',
  sort int  not null default 0
);

create table public.categories (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique,
  title       text not null,
  parent_id   uuid references public.categories (id) on delete set null,
  kind        text not null default 'category' check (kind in ('department', 'category', 'collection')),
  intro       text,
  description text,
  image_id    uuid references public.media (id) on delete set null,
  sort        int not null default 0,
  is_demo     boolean not null default false,
  created_at  timestamptz not null default now()
);
create index categories_parent_idx on public.categories (parent_id);

create table public.products (
  id                  uuid primary key default gen_random_uuid(),
  slug                text not null unique,
  title               text not null,
  status              text not null default 'draft' check (status in ('draft', 'active', 'archived')),
  summary             text,                                 -- one or two sentences under the price
  description         text not null default '',             -- HTML
  details             text[] not null default '{}',
  fit_note            text,
  care                text,
  attributes          jsonb not null default '{}'::jsonb,   -- filterable facts, e.g. {"material": ["Silk"], "occasion": ["Evening"]}
  price               int not null default 0 check (price >= 0),        -- cents
  compare_at          int check (compare_at >= 0),                      -- cents
  primary_category_id uuid references public.categories (id) on delete set null,
  seo_title           text,
  seo_description     text,
  sort                int not null default 0,
  is_demo             boolean not null default false,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index products_status_idx on public.products (status, sort);

create table public.product_categories (
  product_id  uuid not null references public.products (id) on delete cascade,
  category_id uuid not null references public.categories (id) on delete cascade,
  primary key (product_id, category_id)
);
create index product_categories_cat_idx on public.product_categories (category_id);

create table public.product_images (
  id         uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  media_id   uuid not null references public.media (id) on delete cascade,
  colour     text,                     -- shown only for this colour; null = every colour
  sort       int not null default 0
);
create index product_images_product_idx on public.product_images (product_id, sort);

create table public.variants (
  id         uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  colour     text not null default '',
  size       text not null default '',
  sku        text,
  price      int check (price >= 0),  -- cents; null = the product's price
  stock      int not null default 0,
  sort       int not null default 0,
  unique (product_id, colour, size)
);
create index variants_product_idx on public.variants (product_id, sort);

create table public.product_links (
  product_id uuid not null references public.products (id) on delete cascade,
  linked_id  uuid not null references public.products (id) on delete cascade,
  kind       text not null default 'look' check (kind in ('look', 'related')),
  sort       int not null default 0,
  primary key (product_id, linked_id, kind)
);

-- ---------------------------------------------------------------- content
create table public.pages (
  id              uuid primary key default gen_random_uuid(),
  slug            text not null unique,
  title           text not null,
  template        text not null default 'sections' check (template in ('sections', 'care', 'legal', 'plain')),
  sections        jsonb not null default '[]'::jsonb,
  body            text not null default '',
  seo_title       text,
  seo_description text,
  status          text not null default 'published' check (status in ('published', 'draft')),
  is_demo         boolean not null default false,
  updated_at      timestamptz not null default now()
);

create table public.posts (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique,
  title        text not null,
  excerpt      text not null default '',
  body         text not null default '',
  cover_id     uuid references public.media (id) on delete set null,
  author       text,
  status       text not null default 'published' check (status in ('published', 'draft')),
  published_at timestamptz not null default now(),
  is_demo      boolean not null default false
);
create index posts_published_idx on public.posts (status, published_at desc);

create table public.menus (
  key        text primary key,         -- primary, care, brand, legal, suggestions
  name       text not null default '',
  items      jsonb not null default '[]'::jsonb,  -- [{ "title", "url", "items": [...] }]
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- bespoke atelier
create sequence public.bespoke_ref_seq;

create table public.bespoke_requests (
  id           uuid primary key default gen_random_uuid(),
  ref          text not null unique default ('NV-' || lpad(nextval('public.bespoke_ref_seq')::text, 4, '0')),
  status       text not null default 'New Request' check (status in (
                 'New Request', 'Under Review', 'Consultation Required', 'Proposal Sent',
                 'Awaiting Customer Approval', 'Approved', 'In Production', 'Completed', 'Declined')),
  user_id      uuid references auth.users (id) on delete set null,
  name         text not null,
  email        text not null,
  phone        text,
  country      text,
  contact_pref text,
  occasion     text,
  event_date   date,
  design       jsonb not null default '{}'::jsonb,
  budget       text,
  units        text not null default 'cm' check (units in ('cm', 'in')),
  measurements jsonb not null default '{}'::jsonb,   -- private: never emailed, never shown outside the desk and the customer's account
  quote        jsonb,
  consent_at   timestamptz not null default now(),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  closed_at    timestamptz
);
create index bespoke_requests_status_idx on public.bespoke_requests (status, created_at desc);
create index bespoke_requests_email_idx on public.bespoke_requests (lower(email));

-- Reference images live in the private "bespoke" bucket.
create table public.bespoke_images (
  id         uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.bespoke_requests (id) on delete cascade,
  path       text not null,
  name       text,
  mime       text not null,
  size       int not null,
  created_at timestamptz not null default now()
);
create index bespoke_images_request_idx on public.bespoke_images (request_id);

create table public.bespoke_events (
  id         uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.bespoke_requests (id) on delete cascade,
  kind       text not null,             -- created, status, note, quote, payment
  detail     text not null default '',
  author     text,
  created_at timestamptz not null default now()
);
create index bespoke_events_request_idx on public.bespoke_events (request_id, created_at);

-- ---------------------------------------------------------------- orders
create sequence public.order_number_seq start 1001;

create table public.orders (
  id                 uuid primary key default gen_random_uuid(),
  number             int not null unique default nextval('public.order_number_seq'),
  kind               text not null default 'shop' check (kind in ('shop', 'bespoke')),
  user_id            uuid references auth.users (id) on delete set null,
  email              text not null,
  phone              text,
  status             text not null default 'pending' check (status in (
                       'pending', 'paid', 'shipped', 'completed', 'cancelled', 'refunded', 'failed')),
  currency           text not null default 'EUR',
  subtotal           int not null default 0,
  shipping           int not null default 0,
  total              int not null default 0,
  shipping_method    text,
  shipping_address   jsonb,
  billing_address    jsonb,
  note               text,
  payment_provider   text,
  payment_id         text,
  paid_at            timestamptz,
  tracking           text,
  stock_held         boolean not null default false,
  access_key         text not null default replace(gen_random_uuid()::text, '-', ''),
  bespoke_request_id uuid references public.bespoke_requests (id) on delete set null,
  bespoke_stage      int,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create index orders_user_idx on public.orders (user_id, created_at desc);
create index orders_email_idx on public.orders (lower(email));
create index orders_status_idx on public.orders (status, created_at desc);
create index orders_payment_idx on public.orders (payment_id);

create table public.order_items (
  id         uuid primary key default gen_random_uuid(),
  order_id   uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  variant_id uuid references public.variants (id) on delete set null,
  title      text not null,
  colour     text,
  size       text,
  sku        text,
  image      text,
  unit_price int not null,
  quantity   int not null check (quantity > 0)
);
create index order_items_order_idx on public.order_items (order_id);

create table public.order_events (
  id         uuid primary key default gen_random_uuid(),
  order_id   uuid not null references public.orders (id) on delete cascade,
  kind       text not null,
  detail     text not null default '',
  created_at timestamptz not null default now()
);
create index order_events_order_idx on public.order_events (order_id, created_at);

-- ---------------------------------------------------------------- customers' extras
create table public.reviews (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references public.products (id) on delete cascade,
  user_id     uuid references auth.users (id) on delete set null,
  order_id    uuid references public.orders (id) on delete set null,
  rating      int not null check (rating between 1 and 5),
  title       text,
  body        text not null,
  author_name text not null,
  status      text not null default 'pending' check (status in ('pending', 'published', 'hidden')),
  created_at  timestamptz not null default now(),
  unique (product_id, user_id)
);
create index reviews_product_idx on public.reviews (product_id, status);

create table public.wishlist (
  user_id    uuid not null references auth.users (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

create table public.subscribers (
  id              uuid primary key default gen_random_uuid(),
  email           text not null,
  status          text not null default 'pending' check (status in ('pending', 'confirmed', 'unsubscribed')),
  token           text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  source          text,
  created_at      timestamptz not null default now(),
  confirmed_at    timestamptz,
  unsubscribed_at timestamptz
);
create unique index subscribers_email_idx on public.subscribers (lower(email));

create table public.stock_alerts (
  id         uuid primary key default gen_random_uuid(),
  email      text not null,
  variant_id uuid not null references public.variants (id) on delete cascade,
  created_at timestamptz not null default now(),
  sent_at    timestamptz
);
create unique index stock_alerts_open_idx on public.stock_alerts (lower(email), variant_id) where sent_at is null;

create table public.contact_messages (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  email      text not null,
  topic      text,
  order_ref  text,
  message    text not null,
  handled    boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- stock
-- Takes stock for an order's lines once, when it is paid. Returns false if it already had.
create or replace function public.nv_take_stock(p_order uuid) returns boolean
language plpgsql set search_path = '' as $$
declare done boolean;
begin
  update public.orders set stock_held = true where id = p_order and not stock_held returning true into done;
  if done is null then return false; end if;
  update public.variants v set stock = greatest(v.stock - i.quantity, 0)
    from public.order_items i where i.order_id = p_order and i.variant_id = v.id;
  return true;
end $$;

-- ---------------------------------------------------------------- lock the Data API
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
  for t in select sequence_name from information_schema.sequences where sequence_schema = 'public' loop
    execute format('revoke all on sequence public.%I from anon, authenticated', t);
  end loop;
end $$;
revoke execute on function public.nv_take_stock(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------- storage buckets
-- media: public product, page and journal photographs.
-- bespoke: private reference images from bespoke requests (read only through the shop's server).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('media', 'media', true, 20971520, array['image/webp']),
  ('bespoke', 'bespoke', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'image/avif'])
on conflict (id) do nothing;

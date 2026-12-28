-- Optional Arabic copy for editable storefront content. English remains the source of truth.
alter table public.products add column if not exists translations jsonb not null default '{}'::jsonb;
alter table public.categories add column if not exists translations jsonb not null default '{}'::jsonb;
alter table public.pages add column if not exists translations jsonb not null default '{}'::jsonb;
alter table public.posts add column if not exists translations jsonb not null default '{}'::jsonb;
alter table public.menus add column if not exists ar_name text not null default '';

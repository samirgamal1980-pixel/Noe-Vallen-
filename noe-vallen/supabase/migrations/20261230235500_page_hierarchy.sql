-- Page relationships are independent of publication and menu visibility.
alter table public.pages
  add column parent_id uuid references public.pages (id) on delete set null;

create index pages_parent_idx on public.pages (parent_id);

create function public.check_page_parent_cycle() returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
  if new.parent_id is null then
    return new;
  end if;

  perform pg_advisory_xact_lock(171471325, 1);
  if exists (
    with recursive ancestors as (
      select id, parent_id from public.pages where id = new.parent_id
      union
      select p.id, p.parent_id from public.pages p join ancestors a on p.id = a.parent_id
    )
    select 1 from ancestors where id = new.id
  ) or new.parent_id = new.id then
    raise exception 'A page cannot be its own ancestor' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger pages_parent_no_cycle
before insert or update of parent_id on public.pages
for each row execute function public.check_page_parent_cycle();

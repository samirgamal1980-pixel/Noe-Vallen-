alter table public.variants
  add column reserved int not null default 0 check (reserved >= 0 and reserved <= stock);
alter table public.orders
  add column stock_reserved boolean not null default false;

do $$
declare
  pending_order record;
  item record;
  available int;
  can_reserve boolean;
begin
  for pending_order in
    select o.id from public.orders o
    where o.kind = 'shop' and o.status in ('pending', 'failed')
    order by o.created_at, o.id
    for update
  loop
    can_reserve := exists (select 1 from public.order_items i where i.order_id = pending_order.id);
    for item in
      select i.variant_id, sum(i.quantity)::int as quantity
      from public.order_items i
      where i.order_id = pending_order.id
      group by i.variant_id
      order by i.variant_id
    loop
      if item.variant_id is null then
        can_reserve := false;
        exit;
      end if;
      select v.stock - v.reserved into available
      from public.variants v where v.id = item.variant_id for update;
      if not found or available < item.quantity then
        can_reserve := false;
        exit;
      end if;
    end loop;
    if can_reserve then
      for item in
        select i.variant_id, sum(i.quantity)::int as quantity
        from public.order_items i
        where i.order_id = pending_order.id
        group by i.variant_id
        order by i.variant_id
      loop
        update public.variants set reserved = reserved + item.quantity where id = item.variant_id;
      end loop;
      update public.orders set stock_reserved = true where id = pending_order.id;
    end if;
  end loop;
end
$$;

create or replace function public.nv_reserve_shop_order_item() returns trigger
language plpgsql
set search_path = ''
as $$
declare
  order_kind text;
  order_status text;
  reserved_variant uuid;
begin
  select o.kind, o.status into order_kind, order_status
  from public.orders o where o.id = new.order_id for update;

  if not found then
    raise exception 'The order for this item does not exist.' using errcode = '23503';
  end if;
  if order_kind <> 'shop' or order_status <> 'pending' then
    return new;
  end if;
  if new.variant_id is null then
    raise exception 'A shop order item must reference a stock variant.' using errcode = '23514';
  end if;

  update public.variants v set reserved = v.reserved + new.quantity
  where v.id = new.variant_id and v.stock - v.reserved >= new.quantity
  returning v.id into reserved_variant;
  if reserved_variant is null then
    raise exception 'There is not enough stock for this order item.' using errcode = '23514';
  end if;

  update public.orders set stock_reserved = true where id = new.order_id and not stock_reserved;
  return new;
end
$$;

create trigger nv_reserve_shop_order_item_before_insert
before insert on public.order_items
for each row execute function public.nv_reserve_shop_order_item();

create or replace function public.nv_release_shop_reservation() returns trigger
language plpgsql
set search_path = ''
as $$
declare
  item record;
begin
  if old.kind = 'shop' and old.stock_reserved and old.status in ('pending', 'failed') and new.status = 'cancelled' then
    for item in
      select i.variant_id, sum(i.quantity)::int as quantity
      from public.order_items i
      where i.order_id = old.id and i.variant_id is not null
      group by i.variant_id
      order by i.variant_id
    loop
      update public.variants v set reserved = v.reserved - item.quantity
      where v.id = item.variant_id;
    end loop;
    new.stock_reserved := false;
  end if;
  return new;
end
$$;

create trigger nv_release_shop_reservation_before_cancel
before update of status on public.orders
for each row execute function public.nv_release_shop_reservation();

create or replace function public.nv_take_stock(p_order uuid) returns boolean
language plpgsql
set search_path = ''
as $$
declare
  was_reserved boolean;
  item record;
  available int;
  held int;
begin
  select o.stock_reserved into was_reserved
  from public.orders o where o.id = p_order and not o.stock_held for update;
  if not found then
    return false;
  end if;

  if not exists (select 1 from public.order_items i where i.order_id = p_order) then
    return false;
  end if;

  for item in
    select i.variant_id, sum(i.quantity)::int as quantity
    from public.order_items i
    where i.order_id = p_order
    group by i.variant_id
    order by i.variant_id
  loop
    if item.variant_id is null then
      return false;
    end if;
    select v.stock - v.reserved, v.reserved into available, held
    from public.variants v where v.id = item.variant_id for update;
    if not found or (was_reserved and held < item.quantity) or (not was_reserved and available < item.quantity) then
      return false;
    end if;
  end loop;

  for item in
    select i.variant_id, sum(i.quantity)::int as quantity
    from public.order_items i
    where i.order_id = p_order
    group by i.variant_id
    order by i.variant_id
  loop
    update public.variants v
    set stock = greatest(v.stock - item.quantity, 0),
        reserved = case when was_reserved then v.reserved - item.quantity else v.reserved end
    where v.id = item.variant_id;
  end loop;
  update public.orders set stock_held = true, stock_reserved = false where id = p_order;
  return true;
end
$$;

create or replace function public.nv_cancel_unpaid_shop_order(p_order uuid) returns boolean
language plpgsql
set search_path = ''
as $$
declare
  order_kind text;
  order_status text;
begin
  select o.kind, o.status
    into order_kind, order_status
  from public.orders o where o.id = p_order for update;

  if not found or order_kind <> 'shop' or order_status not in ('pending', 'failed') then
    return false;
  end if;

  update public.orders
  set status = 'cancelled', updated_at = now()
  where id = p_order;
  return true;
end
$$;

create or replace function public.nv_prevent_reserved_variant_delete() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (
    select 1
    from public.order_items i
    join public.orders o on o.id = i.order_id
    where i.variant_id = old.id
      and o.kind = 'shop'
      and o.status in ('pending', 'failed')
      and o.stock_reserved
  ) then
    raise exception 'A variant cannot be deleted while unpaid orders reserve its stock.'
      using errcode = '23503';
  end if;
  return old;
end
$$;

create trigger nv_prevent_reserved_variant_delete_before_delete
before delete on public.variants
for each row execute function public.nv_prevent_reserved_variant_delete();

revoke execute on function public.nv_reserve_shop_order_item() from public, anon, authenticated;
revoke execute on function public.nv_release_shop_reservation() from public, anon, authenticated;
revoke execute on function public.nv_take_stock(uuid) from public, anon, authenticated;
revoke execute on function public.nv_cancel_unpaid_shop_order(uuid) from public, anon, authenticated;
revoke execute on function public.nv_prevent_reserved_variant_delete() from public, anon, authenticated;

begin;

do $$
declare
  product_id uuid;
  variant_id uuid;
  order_id uuid;
  second_order_id uuid;
  stock_count int;
  reserved_count int;
  order_status text;
  was_reserved boolean;
begin
  insert into public.products (slug, title, status)
  values ('reservation-test-' || gen_random_uuid()::text, 'Reservation test', 'active')
  returning id into product_id;

  insert into public.variants (product_id, colour, size, stock)
  values (product_id, 'Test', 'One size', 1)
  returning id into variant_id;

  insert into public.orders (kind, email)
  values ('shop', 'reservation-test@example.com')
  returning id into order_id;

  insert into public.order_items (order_id, product_id, variant_id, title, unit_price, quantity)
  values (order_id, product_id, variant_id, 'Reservation test', 100, 1);

  select stock, reserved into stock_count, reserved_count
  from public.variants where id = variant_id;
  if stock_count <> 1 or reserved_count <> 1 then
    raise exception 'Pending order did not reserve one unit.';
  end if;

  select stock_reserved into was_reserved from public.orders where id = order_id;
  if not was_reserved then
    raise exception 'Order did not record its reservation.';
  end if;

  insert into public.orders (kind, email)
  values ('shop', 'reservation-test@example.com')
  returning id into second_order_id;

  begin
    insert into public.order_items (order_id, product_id, variant_id, title, unit_price, quantity)
    values (second_order_id, product_id, variant_id, 'Reservation test', 100, 1);
    raise exception 'A second order oversold the reserved unit.';
  exception when check_violation then
    null;
  end;

  begin
    delete from public.variants where id = variant_id;
    raise exception 'A reserved variant was deleted.';
  exception when foreign_key_violation then
    null;
  end;

  update public.orders set status = 'failed' where id = second_order_id;
  insert into public.order_items (order_id, product_id, variant_id, title, unit_price, quantity)
  values (second_order_id, product_id, variant_id, 'Reservation test', 100, 1);
  if public.nv_take_stock(second_order_id) then
    raise exception 'An unreserved legacy order consumed already-reserved stock.';
  end if;
  select stock, reserved into stock_count, reserved_count
  from public.variants where id = variant_id;
  if stock_count <> 1 or reserved_count <> 1 then
    raise exception 'A failed payment changed another order reservation.';
  end if;
  if not public.nv_cancel_unpaid_shop_order(second_order_id) then
    raise exception 'Unreserved failed order could not be cancelled.';
  end if;

  if not public.nv_cancel_unpaid_shop_order(order_id) then
    raise exception 'Unpaid order could not be cancelled.';
  end if;
  select stock, reserved into stock_count, reserved_count
  from public.variants where id = variant_id;
  select status into order_status from public.orders where id = order_id;
  if stock_count <> 1 or reserved_count <> 0 or order_status <> 'cancelled' then
    raise exception 'Cancellation did not release the reservation exactly once.';
  end if;

  insert into public.orders (kind, email)
  values ('shop', 'reservation-test@example.com')
  returning id into order_id;
  insert into public.order_items (order_id, product_id, variant_id, title, unit_price, quantity)
  values (order_id, product_id, variant_id, 'Reservation test', 100, 1);
  if not public.nv_take_stock(order_id) then
    raise exception 'Payment did not consume the reserved unit.';
  end if;
  if public.nv_take_stock(order_id) then
    raise exception 'Payment consumed stock more than once.';
  end if;

  select stock, reserved into stock_count, reserved_count
  from public.variants where id = variant_id;
  if stock_count <> 0 or reserved_count <> 0 then
    raise exception 'Paid order left incorrect on-hand or reserved stock.';
  end if;
end
$$;

rollback;

begin;

do $$
declare
  base_currency text;
begin
  select value->>'currency'
    into base_currency
    from public.settings
   where key = 'site'
   for update;

  base_currency := coalesce(base_currency, 'EUR');
  if base_currency = 'USD' then
    raise notice 'Store currency is already USD; catalog conversion skipped.';
    return;
  end if;
  if base_currency <> 'EUR' then
    raise exception 'Cannot convert store prices from unexpected currency %.', base_currency;
  end if;

  update public.products
     set price = round(price::numeric / 0.934596)::integer,
         compare_at = case when compare_at is null then null else round(compare_at::numeric / 0.934596)::integer end,
         cost_price = case when cost_price is null then null else round(cost_price::numeric / 0.934596)::integer end;

  update public.variants
     set price = case when price is null then null else round(price::numeric / 0.934596)::integer end,
         cost_price = case when cost_price is null then null else round(cost_price::numeric / 0.934596)::integer end;

  update public.settings
     set value = jsonb_set(
       value,
       '{rates}',
       coalesce((
         select jsonb_agg(
           case
             when jsonb_typeof(rate->'free_over') = 'number' then jsonb_set(
               case
                 when jsonb_typeof(rate->'price') = 'number'
                   then jsonb_set(rate, '{price}', to_jsonb(round((rate->>'price')::numeric / 0.934596)::integer), true)
                 else rate
               end,
               '{free_over}', to_jsonb(round((rate->>'free_over')::numeric / 0.934596)::integer), true
             )
             when jsonb_typeof(rate->'price') = 'number'
               then jsonb_set(rate, '{price}', to_jsonb(round((rate->>'price')::numeric / 0.934596)::integer), true)
             else rate
           end order by ordinal
         )
         from jsonb_array_elements(value->'rates') with ordinality as rows(rate, ordinal)
       ), '[]'::jsonb),
       true
     ),
     updated_at = now()
   where key = 'shipping'
     and jsonb_typeof(value->'rates') = 'array';

  update public.settings
     set value = jsonb_set(value, '{currency}', '"USD"'::jsonb, true),
         updated_at = now()
   where key = 'site';
  if not found then
    insert into public.settings (key, value, updated_at)
    values ('site', '{"currency":"USD"}'::jsonb, now());
  end if;

  insert into public.settings (key, value, updated_at)
  values (
    'currency_conversion',
    jsonb_build_object(
      'from', 'EUR',
      'to', 'USD',
      'rate', 1::numeric / 0.934596::numeric,
      'as_of', '2026-12-26',
      'source', 'open.er-api.com'
    ),
    now()
  )
  on conflict (key) do nothing;
end
$$;

commit;

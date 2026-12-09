create or replace function public.build_trusted_order_snapshot()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_line record;
  v_product record;
  v_variant jsonb;
  v_unit_price numeric(12,2);
  v_line_total numeric(12,2);
  v_subtotal numeric(12,2) := 0;
  v_delivery_fee numeric(10,2);
  v_snapshot jsonb := '[]'::jsonb;
  v_discount numeric(5,2);
begin
  if jsonb_typeof(new.items) <> 'array'
     or jsonb_array_length(new.items) < 1
     or jsonb_array_length(new.items) > 25 then
    raise exception 'Invalid order items' using errcode = '22023';
  end if;
  if exists (
    select 1 from jsonb_array_elements(new.items) as supplied(item)
    where nullif(supplied.item->>'product_id', '') is null
       or coalesce(supplied.item->>'quantity', '') !~ '^[0-9]+$'
  ) then
    raise exception 'Every order item must include a valid product and quantity' using errcode = '22023';
  end if;

  select z.delivery_fee into v_delivery_fee
  from public.shipping_zones z
  where z.is_active is true and lower(btrim(z.city)) = lower(btrim(new.city))
  limit 1;
  if not found then
    raise exception 'Delivery is not configured for this city yet' using errcode = '23514';
  end if;

  for v_line in
    select (supplied.item->>'product_id')::uuid as product_id,
      nullif(supplied.item->>'variant_id', '') as variant_id,
      sum((supplied.item->>'quantity')::integer)::integer as quantity
    from jsonb_array_elements(new.items) as supplied(item)
    group by (supplied.item->>'product_id')::uuid, nullif(supplied.item->>'variant_id', '')
    order by (supplied.item->>'product_id')::uuid, nullif(supplied.item->>'variant_id', '')
  loop
    if v_line.quantity < 1 or v_line.quantity > 50 then
      raise exception 'Invalid item quantity' using errcode = '22023';
    end if;

    -- Serialize simultaneous orders and read the latest inventory under the row lock.
    select p.name, p.sku, p.price, p.discount,
      p.flash_sale_discount, p.flash_sale_starts_at, p.flash_sale_ends_at,
      p.stock, p.variants
    into v_product
    from public.products p
    where p.id = v_line.product_id and p.is_active is true
    for update;

    if not found then
      raise exception 'A selected product is unavailable' using errcode = '23514';
    end if;

    v_variant := null;
    if v_line.variant_id is not null then
      select variants.item into v_variant
      from jsonb_array_elements(coalesce(v_product.variants, '[]'::jsonb)) as variants(item)
      where variants.item->>'id' = v_line.variant_id
        and coalesce((variants.item->>'is_active')::boolean, true) is true
      limit 1;
      if v_variant is null then
        raise exception 'The selected color is no longer available' using errcode = '23514';
      end if;
      if nullif(v_variant->>'stock', '') is not null
         and (v_variant->>'stock')::integer < v_line.quantity then
        raise exception 'Insufficient stock for selected color %', v_variant->>'color_name'
          using errcode = '23514';
      end if;

      if nullif(v_variant->>'stock', '') is not null then
        update public.products p
        set variants = (
          select coalesce(jsonb_agg(
            case
              when v.item->>'id' = v_line.variant_id
                and nullif(v.item->>'stock', '') is not null
              then jsonb_set(v.item, '{stock}',
                to_jsonb((v.item->>'stock')::integer - v_line.quantity), true)
              else v.item
            end order by v.ordinality
          ), '[]'::jsonb)
          from jsonb_array_elements(coalesce(p.variants, '[]'::jsonb))
            with ordinality as v(item, ordinality)
        )
        where p.id = v_line.product_id;
      end if;
    else
      if v_product.stock is not null and v_product.stock < v_line.quantity then
        raise exception 'Insufficient stock for product %', v_line.product_id using errcode = '23514';
      end if;
      if v_product.stock is not null then
        update public.products set stock = stock - v_line.quantity where id = v_line.product_id;
      end if;
    end if;

    v_discount := case
      when coalesce(v_product.flash_sale_discount, 0) > 0
       and v_product.flash_sale_starts_at <= now()
       and v_product.flash_sale_ends_at > now()
      then v_product.flash_sale_discount
      else least(100, greatest(0, coalesce(v_product.discount, 0)))
    end;
    v_unit_price := round(greatest(0, coalesce(v_product.price, 0)) * (1 - v_discount / 100), 2);
    v_line_total := v_unit_price * v_line.quantity;
    v_subtotal := v_subtotal + v_line_total;

    v_snapshot := v_snapshot || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object(
      'product_id', v_line.product_id, 'variant_id', v_line.variant_id,
      'color_name', v_variant->>'color_name', 'color_code', v_variant->>'color_code',
      'sku', v_product.sku, 'name', v_product.name, 'image_url', v_variant->>'image_url',
      'unit_price', v_unit_price, 'quantity', v_line.quantity, 'line_total', v_line_total
    )));
  end loop;

  new.items := v_snapshot;
  new.subtotal := v_subtotal;
  new.delivery_fee := v_delivery_fee;
  new.total := v_subtotal + v_delivery_fee;
  new.payment_method := 'cash_on_delivery';
  new.status := 'new';
  new.admin_notes := null;
  return new;
end;
$function$;

revoke all on function public.build_trusted_order_snapshot() from public, anon, authenticated;

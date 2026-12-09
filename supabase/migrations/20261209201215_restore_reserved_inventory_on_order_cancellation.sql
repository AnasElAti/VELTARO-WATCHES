create or replace function public.admin_update_order_status(
  p_order_id uuid,
  p_status text,
  p_admin_notes text default null
)
returns public.orders
language plpgsql
set search_path to ''
as $function$
declare
  v_order public.orders%rowtype;
  v_line record;
  v_variants jsonb;
  v_variant jsonb;
begin
  if (select auth.uid()) is distinct from '06342b8d-7b90-43d2-a17d-99121afb7922'::uuid then
    raise exception 'Not authorized to manage orders' using errcode='42501';
  end if;
  if p_status not in ('new','confirmed','shipped','delivered','cancelled') then
    raise exception 'Invalid order status' using errcode='22023';
  end if;
  if p_admin_notes is not null and char_length(p_admin_notes)>1000 then
    raise exception 'Admin notes are too long' using errcode='22023';
  end if;

  select * into v_order from public.orders where id=p_order_id for update;
  if not found then raise exception 'Order not found' using errcode='P0002'; end if;

  if v_order.status<>p_status then
    if not (
      (v_order.status='new' and p_status in ('confirmed','cancelled'))
      or (v_order.status='confirmed' and p_status in ('shipped','cancelled'))
      or (v_order.status='shipped' and p_status='delivered')
    ) then
      raise exception 'This order status transition is not allowed' using errcode='22023';
    end if;

    -- Stock is reserved by the order INSERT trigger. Confirmation must not deduct it again.
    if p_status='cancelled' and v_order.status in ('new','confirmed') then
      for v_line in
        select (lines.item->>'product_id')::uuid as product_id,
          nullif(lines.item->>'variant_id','') as variant_id,
          sum((lines.item->>'quantity')::integer)::integer as quantity
        from jsonb_array_elements(v_order.items) as lines(item)
        group by (lines.item->>'product_id')::uuid, nullif(lines.item->>'variant_id','')
        order by (lines.item->>'product_id')::uuid, nullif(lines.item->>'variant_id','')
      loop
        if v_line.quantity is null or v_line.quantity<1 then
          raise exception 'Invalid order quantity' using errcode='22023';
        end if;

        if v_line.variant_id is not null then
          select p.variants into v_variants
          from public.products p where p.id=v_line.product_id for update;
          if not found then
            raise exception 'A product in this order no longer exists' using errcode='P0002';
          end if;
          select variants.item into v_variant
          from jsonb_array_elements(coalesce(v_variants,'[]'::jsonb)) as variants(item)
          where variants.item->>'id'=v_line.variant_id;
          if v_variant is null then
            raise exception 'The selected color no longer exists' using errcode='23514';
          end if;

          -- NULL variant stock remains unlimited.
          if nullif(v_variant->>'stock','') is not null then
            select coalesce(jsonb_agg(
              case
                when item->>'id'=v_line.variant_id and nullif(item->>'stock','') is not null
                then jsonb_set(item,'{stock}',to_jsonb((item->>'stock')::integer+v_line.quantity),true)
                else item
              end order by ordinality
            ),'[]'::jsonb)
            into v_variants
            from jsonb_array_elements(coalesce(v_variants,'[]'::jsonb))
              with ordinality as variants(item,ordinality);
            update public.products set variants=v_variants where id=v_line.product_id;
          end if;
        else
          perform 1 from public.products p where p.id=v_line.product_id for update;
          if not found then
            raise exception 'A product in this order no longer exists' using errcode='P0002';
          end if;
          update public.products set stock=stock+v_line.quantity
          where id=v_line.product_id and stock is not null;
        end if;
      end loop;
    end if;
  end if;

  update public.orders
  set status=p_status,admin_notes=p_admin_notes,updated_at=now()
  where id=p_order_id returning * into v_order;
  return v_order;
end;
$function$;

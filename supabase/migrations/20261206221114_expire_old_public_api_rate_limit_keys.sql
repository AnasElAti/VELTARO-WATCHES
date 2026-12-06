create index if not exists public_api_rate_limits_updated_at_idx
  on private.public_api_rate_limits(updated_at);

create or replace function public.consume_public_api_rate_limit(
  p_key_hash text,
  p_max_requests integer,
  p_window_seconds integer
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_window_start timestamptz;
  v_request_count integer;
begin
  if (select auth.role()) is distinct from 'service_role' then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if p_key_hash is null or p_key_hash !~ '^[a-f0-9]{64}$'
     or p_max_requests not between 1 and 100
     or p_window_seconds not between 1 and 86400 then
    raise exception 'Invalid rate-limit parameters' using errcode = '22023';
  end if;

  delete from private.public_api_rate_limits
  where updated_at < now() - interval '2 days';

  v_window_start := to_timestamp(
    floor(extract(epoch from clock_timestamp()) / p_window_seconds) * p_window_seconds
  );

  insert into private.public_api_rate_limits(key_hash, window_start, request_count, updated_at)
  values (p_key_hash, v_window_start, 1, now())
  on conflict (key_hash) do update
    set window_start = excluded.window_start,
        request_count = case
          when private.public_api_rate_limits.window_start = excluded.window_start
            then private.public_api_rate_limits.request_count + 1
          else 1
        end,
        updated_at = now()
  returning request_count into v_request_count;

  return v_request_count <= p_max_requests;
end;
$function$;

revoke all on function public.consume_public_api_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_public_api_rate_limit(text, integer, integer) to service_role;

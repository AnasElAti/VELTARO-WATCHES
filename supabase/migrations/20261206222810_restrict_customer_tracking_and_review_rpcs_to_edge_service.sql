revoke execute on function public.track_customer_order(text, text) from anon;
revoke execute on function public.submit_verified_product_review(text, text, uuid, text, integer, text) from anon;
grant execute on function public.track_customer_order(text, text) to service_role;
grant execute on function public.submit_verified_product_review(text, text, uuid, text, integer, text) to service_role;

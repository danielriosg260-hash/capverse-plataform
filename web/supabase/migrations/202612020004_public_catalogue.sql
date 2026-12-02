begin;
-- A single statement reads editorial documents, per-SKU prices and stock from the same snapshot.
create function public.capverse_catalogue()
returns table(product_id text, document jsonb, variants jsonb)
language sql stable security definer set search_path = '' as $$
 select p.id, p.document, coalesce(jsonb_agg(v.document || jsonb_build_object(
   'unitPriceCop', i.unit_price_cop, 'stock', i.stock,
   'disponible', coalesce((v.document->>'disponible')::boolean, false) and i.stock > 0
 ) order by v.sku) filter (where v.sku is not null), '[]'::jsonb)
 from public.capverse_products p left join public.capverse_variants v on v.product_id = p.id
 left join public.capverse_inventory i on i.sku = v.sku group by p.id, p.document;
$$;
revoke all on function public.capverse_catalogue() from public, anon, authenticated;
grant execute on function public.capverse_catalogue() to anon, authenticated;
commit;

begin;
-- No table replacement: preserve existing accounts, designs and preference documents.
create function public.capverse_merge_preferences(favorite_ids jsonb, cart_items jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare buyer uuid := auth.uid(); saved public.capverse_preferences%rowtype; merged_ids jsonb; merged_cart jsonb;
begin
 if buyer is null then raise exception 'Authentication required' using errcode = '42501'; end if;
 if favorite_ids is null or jsonb_typeof(favorite_ids) <> 'array' or jsonb_array_length(favorite_ids) > 100
   or cart_items is null or jsonb_typeof(cart_items) <> 'object' or octet_length(cart_items::text) > 10000 then
   raise exception 'Invalid preferences' using errcode = '22023';
 end if;
 if exists (select 1 from jsonb_array_elements(favorite_ids) v where jsonb_typeof(v) <> 'string'
   or not exists (select 1 from public.capverse_products p where p.id = v #>> '{}'))
   or exists (select 1 from jsonb_each(cart_items) c where jsonb_typeof(c.value) <> 'number'
     or c.value::text !~ '^(10|[1-9])$' or not exists (select 1 from public.capverse_variants v where v.sku = c.key)) then
   raise exception 'Unknown product or invalid quantity' using errcode = '22023';
 end if;
 -- The owner lock also serializes the first insert; no read/modify/write race on two devices.
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('preferences:' || buyer::text, 0));
 select * into saved from public.capverse_preferences where owner = buyer for update;
 select coalesce(jsonb_agg(id order by id), '[]'::jsonb) into merged_ids from (
   select distinct value as id from jsonb_array_elements(coalesce(saved.favorites, '[]'::jsonb) || favorite_ids)
 ) ids;
 -- Reduce repeated SKUs before constructing the final object (jsonb concatenation alone loses larger quantities).
 select coalesce(jsonb_object_agg(sku, quantity), '{}'::jsonb) into merged_cart from (
   select key as sku, max(value::text::integer) as quantity from (
     select * from jsonb_each(coalesce(saved.cart, '{}'::jsonb)) union all select * from jsonb_each(cart_items)
   ) quantities group by key
 ) maxima;
 insert into public.capverse_preferences(owner, favorites, cart) values (buyer, merged_ids, merged_cart)
 on conflict (owner) do update set favorites = excluded.favorites, cart = excluded.cart;
end;
$$;
-- Only the atomic RPC may write preferences now; owner SELECT remains protected by RLS.
revoke insert, update on public.capverse_preferences from authenticated;
revoke all on function public.capverse_merge_preferences(jsonb,jsonb) from public, anon, authenticated;
grant execute on function public.capverse_merge_preferences(jsonb,jsonb) to authenticated;

alter table public.capverse_designs add column revision bigint not null default 1 check (revision > 0);
create function public.capverse_save_design_versioned(design jsonb, expected_revision bigint)
returns bigint language plpgsql security definer set search_path = '' as $$
declare buyer uuid := auth.uid(); saved public.capverse_designs%rowtype; next_revision bigint;
begin
 if buyer is null then raise exception 'Authentication required' using errcode = '42501'; end if;
 if expected_revision is null or expected_revision < 0 then raise exception 'Invalid revision' using errcode = '22023'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('design:' || buyer::text || ':' || coalesce(design->>'id',''), 0));
 select * into saved from public.capverse_designs where owner = buyer and design_id = (design->>'id')::uuid for update;
 if found and saved.document = design then return saved.revision; end if;
 if coalesce(saved.revision, 0) <> expected_revision then raise exception 'Design changed on another device' using errcode = '40001'; end if;
 if saved.updated_at > (design->>'updated')::timestamptz then raise exception 'Newer design exists' using errcode = '40001'; end if;
 -- Reuse the original validation. Its timestamp rule cannot silently skip an update after the check above.
 perform public.capverse_save_design(design);
 next_revision := coalesce(saved.revision, 0) + 1;
 update public.capverse_designs set revision = next_revision where owner = buyer and design_id = (design->>'id')::uuid;
 return next_revision;
end;
$$;
revoke all on function public.capverse_save_design(jsonb) from authenticated;
revoke all on function public.capverse_save_design_versioned(jsonb,bigint) from public, anon, authenticated;
grant execute on function public.capverse_save_design_versioned(jsonb,bigint) to authenticated;
commit;

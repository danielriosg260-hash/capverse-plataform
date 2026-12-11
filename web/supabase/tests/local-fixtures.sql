-- Local isolated fixtures for web/supabase/tests/local-integration.mjs.
-- Never run against a remote project. It only changes the local development database.
begin;
update public.capverse_inventory set stock = 8 where sku in ('urban-noir', 'urban-carbon');
update public.capverse_inventory set stock = 4 where sku = 'luxury-profond';
update public.capverse_inventory set stock = 1 where sku = 'gold-plata';
update public.capverse_inventory set stock = 0
  where sku not in ('urban-noir', 'urban-carbon', 'luxury-profond', 'gold-plata');
commit;

-- Authorized TEST project only. All fixtures and inventory changes roll back, including on failure.
-- Run after the five schema migrations (and the optional encoding correction); this is a PostgreSQL test, not an email-delivery test.
begin;
create temporary table capverse_test_ids as select gen_random_uuid() a, gen_random_uuid() b, gen_random_uuid() design, gen_random_uuid() request;
grant select on capverse_test_ids to authenticated, anon;
insert into auth.users(id, email) select a, 'capverse-a-' || a || '@example.invalid' from capverse_test_ids
 union all select b, 'capverse-b-' || b || '@example.invalid' from capverse_test_ids;
create function pg_temp.expect_error(command text, expected text) returns void language plpgsql as $$
begin
 begin execute command;
 exception when others then
   if sqlstate = expected then return; end if;
   raise exception 'Expected SQLSTATE %, got %', expected, sqlstate;
 end;
 raise exception 'Expected SQLSTATE %, command unexpectedly succeeded', expected;
end; $$;
create function pg_temp.assert_true(ok boolean, message text) returns void language plpgsql as $$
begin if ok is distinct from true then raise exception '%', message; end if; end; $$;
-- Controlled stock, never production stock; changes remain in this transaction only.
update public.capverse_inventory set stock = 3 where sku in ('urban-noir','urban-carbon');
set local role anon;
select pg_temp.assert_true((select count(*) = 6 from public.capverse_catalogue()), 'Public catalogue must contain six products');
select pg_temp.expect_error($cmd$select public.capverse_merge_preferences('[]','{}')$cmd$, '42501');
select pg_temp.expect_error($cmd$select * from public.capverse_orders$cmd$, '42501');
reset role;
select set_config('request.jwt.claim.sub', a::text, true) from capverse_test_ids;
set local role authenticated;
select public.capverse_merge_preferences('["urban-001"]','{"urban-noir":2}');
select public.capverse_merge_preferences('["urban-002"]','{"urban-noir":1,"urban-carbon":3}');
select pg_temp.assert_true((select cart->>'urban-noir' = '2' and jsonb_array_length(favorites) = 2 from public.capverse_preferences), 'Atomic union/max merge failed');
select pg_temp.expect_error($cmd$select public.capverse_merge_preferences('["unknown"]','{}')$cmd$, '22023');
select pg_temp.expect_error($cmd$update public.capverse_inventory set stock=100$cmd$, '42501');
select pg_temp.expect_error($cmd$update public.capverse_orders set total_cop=1$cmd$, '42501');
select pg_temp.expect_error($cmd$update public.capverse_preferences set cart='{}'$cmd$, '42501');
insert into public.capverse_profiles(owner, display_name) select a, 'Owner A' from capverse_test_ids;
select pg_temp.expect_error($cmd$insert into public.capverse_profiles(owner,display_name) select b, 'Intruder' from capverse_test_ids$cmd$, '42501');
select public.capverse_place_order(request, '[{"sku":"urban-noir","quantity":1,"quote":30000}]') from capverse_test_ids;
select public.capverse_place_order(request, '[{"sku":"urban-noir","quantity":1,"quote":30000}]') from capverse_test_ids;
select pg_temp.assert_true((select count(*)=1 from public.capverse_orders), 'Retry created duplicate order');
select pg_temp.expect_error($cmd$select public.capverse_place_order(gen_random_uuid(), '[{"sku":"urban-noir","quantity":1,"quote":1}]')$cmd$, 'P0002');
select pg_temp.expect_error($cmd$select public.capverse_place_order(gen_random_uuid(), '[{"sku":"urban-noir","quantity":11,"quote":30000}]')$cmd$, '22023');
select pg_temp.expect_error($cmd$select public.capverse_place_order(gen_random_uuid(), '[{"sku":"urban-carbon","quantity":4,"quote":30000}]')$cmd$, 'P0001');
select public.capverse_save_design_versioned(jsonb_build_object('schema',1,'id',design,'productId','urban-001','versionModelo','urban-pilot-v1','name','SQL fixture','updated',now()), 0) from capverse_test_ids;
select pg_temp.expect_error($cmd$select public.capverse_save_design_versioned(jsonb_build_object('schema',1,'id',design,'productId','urban-001','versionModelo','urban-pilot-v1','name','Stale fixture','updated',now()), 0) from capverse_test_ids$cmd$, '40001');
reset role;
select pg_temp.assert_true((select stock=2 from public.capverse_inventory where sku='urban-noir'), 'Retry or failed quote reserved extra stock');
select pg_temp.assert_true((select stock=3 from public.capverse_inventory where sku='urban-carbon'), 'Failed order changed stock');
select set_config('request.jwt.claim.sub', b::text, true) from capverse_test_ids;
set local role authenticated;
select pg_temp.assert_true((select count(*)=0 from public.capverse_profiles), 'Profile leaked across owners');
select pg_temp.assert_true((select count(*)=0 from public.capverse_orders), 'Order leaked across owners');
select pg_temp.assert_true((select count(*)=0 from public.capverse_designs), 'Design leaked across owners');
select pg_temp.assert_true((select count(*)=0 from public.capverse_preferences), 'Preferences leaked across owners');
reset role;
rollback;

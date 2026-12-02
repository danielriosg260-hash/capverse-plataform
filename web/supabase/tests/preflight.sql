-- Read-only. Returns one row so an empty final result cannot hide earlier schema checks.
select jsonb_build_object(
 'database', current_database(),
 'role', current_user,
 'tables', coalesce((select jsonb_agg(jsonb_build_object('name', tablename, 'rls', rowsecurity) order by tablename) from pg_tables where schemaname='public' and tablename like 'capverse_%'), '[]'::jsonb),
 'columns', coalesce((select jsonb_agg(jsonb_build_object('table',table_name,'column',column_name,'type',data_type) order by table_name,ordinal_position) from information_schema.columns where table_schema='public' and table_name like 'capverse_%'), '[]'::jsonb),
 'policies', coalesce((select jsonb_agg(jsonb_build_object('table',tablename,'name',policyname,'roles',roles,'command',cmd,'using',qual,'check',with_check) order by tablename,policyname) from pg_policies where schemaname='public' and tablename like 'capverse_%'), '[]'::jsonb),
 'functions', coalesce((select jsonb_agg(jsonb_build_object('name',routine_name,'grantee',grantee,'privilege',privilege_type) order by routine_name,grantee) from information_schema.routine_privileges where specific_schema='public' and routine_name like 'capverse_%'), '[]'::jsonb)
) as capverse_preflight;

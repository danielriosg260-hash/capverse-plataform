begin;

create table public.capverse_inventory (
  sku text primary key,
  name text not null,
  unit_price_cop integer not null check (unit_price_cop > 0),
  stock integer not null default 0 check (stock >= 0)
);

create table public.capverse_orders (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references auth.users on delete cascade,
  request_id uuid not null,
  created_at timestamptz not null default now(),
  total_cop bigint not null check (total_cop > 0),
  items jsonb not null,
  unique (owner, request_id)
);

create table public.capverse_designs (
  owner uuid not null references auth.users on delete cascade,
  design_id uuid not null,
  updated_at timestamptz not null,
  document jsonb not null,
  primary key (owner, design_id)
);

alter table public.capverse_inventory enable row level security;
alter table public.capverse_orders enable row level security;
alter table public.capverse_designs enable row level security;

revoke all on public.capverse_inventory, public.capverse_orders, public.capverse_designs from anon, authenticated;
grant select on public.capverse_orders, public.capverse_designs to authenticated;
create policy read_own_orders on public.capverse_orders for select to authenticated using ((select auth.uid()) = owner);
create policy read_own_designs on public.capverse_designs for select to authenticated using ((select auth.uid()) = owner);

create function public.capverse_place_order(request_id uuid, lines jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  buyer uuid := auth.uid();
  result uuid;
  total bigint := 0;
  snapshot jsonb := '[]'::jsonb;
  line record;
  variant public.capverse_inventory%rowtype;
begin
  if buyer is null or request_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  -- Serialize retries for this buyer before checking stock.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(buyer::text, 0));
  select orders.id into result from public.capverse_orders orders
    where orders.owner = buyer and orders.request_id = capverse_place_order.request_id;
  if found then return result; end if;
  if lines is null or jsonb_typeof(lines) <> 'array' then
    raise exception 'Invalid order lines' using errcode = '22023';
  end if;
  if jsonb_array_length(lines) not between 1 and 18 or octet_length(lines::text) > 5000 then
    raise exception 'Invalid order size' using errcode = '22023';
  end if;
  if exists (select 1 from jsonb_array_elements(lines) item
    where coalesce(item->>'sku', '') !~ '^[a-z0-9-]{1,64}$'
    or jsonb_typeof(item->'quantity') is distinct from 'number'
    or coalesce(item->>'quantity', '') !~ '^(10|[1-9])$'
    or jsonb_typeof(item->'quote') is distinct from 'number'
    or coalesce(item->>'quote', '') !~ '^[1-9][0-9]{0,9}$') then
    raise exception 'Invalid SKU or quantity' using errcode = '22023';
  end if;
  for line in select item->>'sku' as sku, sum((item->>'quantity')::integer)::integer as quantity,
      min((item->>'quote')::bigint) as min_quote, max((item->>'quote')::bigint) as max_quote
    from jsonb_array_elements(lines) item group by 1 order by 1
  loop
    if line.quantity > 10 then raise exception 'Invalid quantity' using errcode = '22023'; end if;
    select * into variant from public.capverse_inventory i where i.sku = line.sku for update;
    if not found or variant.stock < line.quantity then
      raise exception 'Variant unavailable';
    end if;
    if variant.unit_price_cop <> line.min_quote or variant.unit_price_cop <> line.max_quote then
      raise exception 'Price changed' using errcode = 'P0002';
    end if;
    update public.capverse_inventory i set stock = stock - line.quantity where i.sku = line.sku;
    total := total + variant.unit_price_cop::bigint * line.quantity;
    snapshot := snapshot || jsonb_build_array(jsonb_build_object(
      'sku', variant.sku, 'name', variant.name, 'quantity', line.quantity, 'unit_price_cop', variant.unit_price_cop
    ));
  end loop;
  insert into public.capverse_orders(owner, request_id, total_cop, items)
    values (buyer, request_id, total, snapshot) returning id into result;
  return result;
end;
$$;

create function public.capverse_save_design(design jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  buyer uuid := auth.uid();
  modified timestamptz;
begin
  if buyer is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  if design is null or jsonb_typeof(design) <> 'object' or octet_length(design::text) > 1000000
    or design->'schema' is distinct from '1'::jsonb
    or coalesce(design->>'productId', '') <> 'urban-001'
    or coalesce(design->>'versionModelo', '') <> 'urban-pilot-v1'
    or coalesce(length(btrim(design->>'name')), 0) not between 1 and 60
    or coalesce(design->>'id', '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    or not (design ? 'updated') then
      raise exception 'Invalid design' using errcode = '22023';
  end if;
  modified := (design->>'updated')::timestamptz;
  if modified is null or not isfinite(modified) or modified > now() + interval '1 day' then
    raise exception 'Invalid timestamp' using errcode = '22023';
  end if;
  insert into public.capverse_designs as saved(owner, design_id, updated_at, document)
    values (buyer, (design->>'id')::uuid, modified, design)
    on conflict (owner, design_id) do update set
      updated_at = excluded.updated_at, document = excluded.document
      where saved.updated_at <= excluded.updated_at;
end;
$$;

revoke all on function public.capverse_place_order(uuid, jsonb), public.capverse_save_design(jsonb) from public, anon, authenticated;
grant execute on function public.capverse_place_order(uuid, jsonb), public.capverse_save_design(jsonb) to authenticated;

insert into public.capverse_inventory(sku, name, unit_price_cop) values
  ('urban-noir', 'Urban Cap Classic · Negro tinta', 30000),
  ('urban-carbon', 'Urban Cap Classic · Carbón', 30000),
  ('urban-pizarra', 'Urban Cap Classic · Gris pizarra', 30000),
  ('luxury-profond', 'Luxury Mesh Pro · Negro profundo', 45000),
  ('luxury-carbon', 'Luxury Mesh Pro · Carbón oscuro', 45000),
  ('luxury-grafito', 'Luxury Mesh Pro · Grafito', 45000),
  ('midnight-profond', 'Midnight Shadow · Negro profundo', 55000),
  ('midnight-ahumado', 'Midnight Shadow · Negro ahumado', 55000),
  ('midnight-carbon', 'Midnight Shadow · Carbón', 55000),
  ('gold-profond', 'Gold Label Premium · Negro profundo', 85000),
  ('gold-plata', 'Gold Label Premium · Plata', 85000),
  ('gold-plata-clara', 'Gold Label Premium · Plata clara', 85000),
  ('street-tinta', 'Street Weaver · Negro tinta', 65000),
  ('street-carbon', 'Street Weaver · Carbón oscuro', 65000),
  ('street-grafito', 'Street Weaver · Grafito oscuro', 65000),
  ('obsidian-profond', 'Obsidian Elite · Negro profundo', 110000),
  ('obsidian-onix', 'Obsidian Elite · Negro ónix', 110000),
  ('obsidian-mineral', 'Obsidian Elite · Negro mineral', 110000);

commit;

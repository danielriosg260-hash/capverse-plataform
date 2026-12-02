begin;
create table public.capverse_profiles (
 owner uuid primary key references auth.users(id) on delete cascade,
 display_name text not null default '' check (char_length(display_name) <= 80)
);
create table public.capverse_preferences (
 owner uuid primary key references auth.users(id) on delete cascade,
 favorites jsonb not null default '[]'::jsonb check (jsonb_typeof(favorites) = 'array' and jsonb_array_length(favorites) <= 100 and octet_length(favorites::text) <= 10000),
 cart jsonb not null default '{}'::jsonb check (jsonb_typeof(cart) = 'object' and octet_length(cart::text) <= 10000)
);
alter table public.capverse_profiles enable row level security;
alter table public.capverse_preferences enable row level security;
revoke all on public.capverse_profiles, public.capverse_preferences from anon, authenticated;
grant select, insert, update on public.capverse_profiles, public.capverse_preferences to authenticated;
create policy own_profile_read on public.capverse_profiles for select to authenticated using ((select auth.uid()) = owner);
create policy own_profile_insert on public.capverse_profiles for insert to authenticated with check ((select auth.uid()) = owner);
create policy own_profile_update on public.capverse_profiles for update to authenticated using ((select auth.uid()) = owner) with check ((select auth.uid()) = owner);
create policy own_preferences_read on public.capverse_preferences for select to authenticated using ((select auth.uid()) = owner);
create policy own_preferences_insert on public.capverse_preferences for insert to authenticated with check ((select auth.uid()) = owner);
create policy own_preferences_update on public.capverse_preferences for update to authenticated using ((select auth.uid()) = owner) with check ((select auth.uid()) = owner);
alter table public.capverse_orders add column status text not null default 'registered'
 check (status in ('registered','processing','fulfilled','cancelled'));
commit;

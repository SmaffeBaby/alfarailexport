create table public.site_home_feature (
  id smallint primary key default 1 check (id = 1),
  settings jsonb not null default '{}'::jsonb
    check (jsonb_typeof(settings) = 'object' and octet_length(settings::text) <= 1500000),
  revision integer not null default 0 check (revision >= 0)
);

insert into public.site_home_feature default values;

alter table public.site_home_feature enable row level security;

revoke all on public.site_home_feature from public, anon, authenticated;
grant select on public.site_home_feature to anon, authenticated;
grant update (settings, revision) on public.site_home_feature to authenticated;

create policy "Anyone can read the home feature"
  on public.site_home_feature for select to anon, authenticated using (true);

create policy "Administrators can update the home feature"
  on public.site_home_feature for update to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

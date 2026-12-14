create table public.site_header (
  id smallint primary key default 1 check (id = 1),
  settings jsonb not null default '{}'::jsonb
    check (jsonb_typeof(settings) = 'object' and octet_length(settings::text) <= 300000),
  revision integer not null default 0 check (revision >= 0)
);

insert into public.site_header default values;

alter table public.site_header enable row level security;

revoke all on public.site_header from public, anon, authenticated;
grant select on public.site_header to anon, authenticated;
grant update (settings, revision) on public.site_header to authenticated;

create policy "Anyone can read the header"
  on public.site_header for select to anon, authenticated using (true);

create policy "Administrators can update the header"
  on public.site_header for update to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

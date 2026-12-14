create table public.site_home_editorial (
  id smallint primary key default 1 check (id = 1),
  company_settings jsonb check (company_settings is null or (
    jsonb_typeof(company_settings) = 'object' and octet_length(company_settings::text) <= 40000
  )),
  company_revision integer not null default 0 check (company_revision >= 0),
  news_settings jsonb check (news_settings is null or (
    jsonb_typeof(news_settings) = 'object' and jsonb_typeof(news_settings->'items') = 'array'
    and jsonb_array_length(news_settings->'items') <= 40 and octet_length(news_settings::text) <= 800000
  )),
  news_revision integer not null default 0 check (news_revision >= 0)
);

insert into public.site_home_editorial default values;

alter table public.site_home_editorial enable row level security;
revoke all on public.site_home_editorial from public, anon, authenticated;
grant select on public.site_home_editorial to anon, authenticated;
grant update (company_settings, company_revision, news_settings, news_revision) on public.site_home_editorial to authenticated;

create policy "Anyone can read the home company and news"
  on public.site_home_editorial for select to anon, authenticated using (true);
create policy "Administrators can update the home company and news"
  on public.site_home_editorial for update to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

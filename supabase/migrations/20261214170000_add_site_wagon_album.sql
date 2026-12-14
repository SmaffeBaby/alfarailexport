create table public.site_wagon_album (
  id smallint primary key default 1 check (id = 1),
  categories jsonb
    check (categories is null or (
      jsonb_typeof(categories) = 'array'
      and jsonb_array_length(categories) <= 40
      and octet_length(categories::text) <= 100000
    )),
  photo text not null default ''
    check (photo = '' or (
      octet_length(photo) <= 800000
      and photo ~ '^data:image/webp;base64,[A-Za-z0-9+/]+={0,2}$'
    )),
  revision integer not null default 0 check (revision >= 0)
);

insert into public.site_wagon_album default values;

alter table public.site_wagon_album enable row level security;

revoke all on public.site_wagon_album from public, anon, authenticated;
grant select on public.site_wagon_album to anon, authenticated;
grant update (categories, photo, revision) on public.site_wagon_album to authenticated;

create policy "Anyone can read the wagon album"
  on public.site_wagon_album for select to anon, authenticated using (true);

create policy "Administrators can update the wagon album"
  on public.site_wagon_album for update to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

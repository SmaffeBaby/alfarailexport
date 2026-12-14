create table public.site_geography (
  id smallint primary key default 1 check (id = 1),
  title text check (char_length(btrim(title)) between 1 and 80),
  accent text check (char_length(accent) <= 80),
  description text check (char_length(btrim(description)) between 1 and 1500),
  map_alt text check (char_length(map_alt) <= 250),
  map_image text not null default '' check (map_image = '' or (
    octet_length(map_image) <= 800000
    and map_image ~ '^data:image/webp;base64,[A-Za-z0-9+/]+={0,2}$'
  )),
  contact_name text not null default '' check (char_length(contact_name) <= 100),
  contact_role text not null default '' check (char_length(contact_role) <= 100),
  contact_phone text not null default '' check (char_length(contact_phone) <= 40),
  contact_email text not null default '' check (char_length(contact_email) <= 254),
  revision integer not null default 0 check (revision >= 0)
);

insert into public.site_geography default values;

alter table public.site_geography enable row level security;

revoke all on public.site_geography from public, anon, authenticated;
grant select on public.site_geography to anon, authenticated;
grant update (title, accent, description, map_alt, map_image, contact_name, contact_role, contact_phone, contact_email, revision)
  on public.site_geography to authenticated;

create policy "Anyone can read the site geography"
  on public.site_geography for select to anon, authenticated using (true);

create policy "Administrators can update the site geography"
  on public.site_geography for update to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

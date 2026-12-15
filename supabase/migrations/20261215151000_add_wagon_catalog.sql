create table public.site_wagons (
  id uuid primary key default gen_random_uuid(),
  model text not null check (char_length(btrim(model)) between 1 and 80),
  category text not null check (category ~ '^[a-z0-9-]{1,60}$'),
  purpose text not null default '' check (char_length(purpose) <= 300),
  manufacturer text not null default '' check (char_length(manufacturer) <= 200),
  capacity numeric(7, 2) check (capacity > 0),
  volume numeric(8, 2) check (volume > 0),
  door_width integer check (door_width between 1 and 100000),
  door_height integer check (door_height between 1 and 100000),
  body_length integer check (body_length between 1 and 100000),
  body_width integer check (body_width between 1 and 100000),
  year integer check (year between 1800 and 2200),
  notes text not null default '' check (char_length(notes) <= 2000),
  photo text not null default '' check (photo = '' or photo ~ '^wagon-album/catalog-[a-f0-9-]{36}-[a-f0-9]{64}\.webp$'),
  is_example boolean not null default false,
  revision integer not null default 0 check (revision >= 0),
  created_at timestamptz not null default now()
);

alter table public.site_wagons enable row level security;
revoke all on public.site_wagons from public, anon, authenticated;
grant select on public.site_wagons to anon, authenticated;
grant insert, update, delete on public.site_wagons to authenticated;

create policy "Anyone can read the wagon catalog"
  on public.site_wagons for select to anon, authenticated using (true);

create policy "Administrators can manage the wagon catalog"
  on public.site_wagons for all to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- These rows reproduce the reference cards. Their repeated specifications are mockup data.
insert into public.site_wagons (
  id, model, category, purpose, manufacturer, capacity, volume, door_width, door_height,
  body_length, body_width, year, is_example
)
select id::uuid, model, category, 'Тарно-штучные и пакетированные грузы', 'КВСЗ ОАО Румыния',
  68, 150, 3900, 2862, 17492, 2790, 2008, true
from (values
  ('00000000-0000-4000-8000-000000000001', '11-7038', 'covered-wagon'),
  ('00000000-0000-4000-8000-000000000002', '11-9962-01', 'covered-wagon'),
  ('00000000-0000-4000-8000-000000000003', '11-2163', 'covered-wagon'),
  ('00000000-0000-4000-8000-000000000004', '11-2164', 'covered-wagon'),
  ('00000000-0000-4000-8000-000000000005', '11-7038', 'covered-wagon'),
  ('00000000-0000-4000-8000-000000000006', '10-475', 'insulated-wagon'),
  ('00000000-0000-4000-8000-000000000007', '10-4022', 'insulated-wagon'),
  ('00000000-0000-4000-8000-000000000008', '12-1000', 'open-wagon'),
  ('00000000-0000-4000-8000-000000000009', '11-066-04', 'covered-wagon'),
  ('00000000-0000-4000-8000-000000000010', '11-066-05', 'covered-wagon')
) as examples(id, model, category);

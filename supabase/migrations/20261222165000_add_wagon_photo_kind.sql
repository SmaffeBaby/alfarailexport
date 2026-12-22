alter table public.site_wagons
  add column photo_kind text not null default 'photo' check (photo_kind in ('photo', 'diagram'));

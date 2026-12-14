alter table public.site_wagon_album
  add column category_photos jsonb not null default '{}'::jsonb
  check (
    jsonb_typeof(category_photos) = 'object'
    and category_photos - array['covered-wagon', 'grain-wagon', 'open-wagon', 'flat-wagon', 'insulated-wagon'] = '{}'::jsonb
    and octet_length(category_photos::text) <= 4000200
    and not jsonb_path_exists(
      category_photos,
      '$.* ? (@.type() != "string" || !(@ like_regex "^data:image/webp;base64,[A-Za-z0-9+/]+={0,2}$"))'
    )
  );

grant update (category_photos) on public.site_wagon_album to authenticated;

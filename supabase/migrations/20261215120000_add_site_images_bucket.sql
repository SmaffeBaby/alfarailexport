insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-images', 'site-images', true, 600000, array['image/svg+xml', 'image/webp'])
on conflict (id) do nothing;

create policy "Administrators can upload versioned site images"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'site-images'
    and (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
    and name ~ '^(site-header|home-feature|home-services|wagon-album|wagon-category-grid|home-geography|site-footer)/[a-z0-9][a-z0-9-]{0,79}-[a-f0-9]{64}\.(svg|webp)$'
  );

alter table public.site_wagon_album
  drop constraint site_wagon_album_photo_check,
  add constraint site_wagon_album_photo_check check (
    photo = '' or photo ~ '^wagon-album/photo-[a-f0-9]{64}\.webp$'
    or (octet_length(photo) <= 800000 and photo ~ '^data:image/webp;base64,[A-Za-z0-9+/]+={0,2}$')
  ),
  drop constraint site_wagon_album_category_photos_check,
  add constraint site_wagon_album_category_photos_check check (
    jsonb_typeof(category_photos) = 'object'
    and category_photos - array['covered-wagon', 'grain-wagon', 'open-wagon', 'flat-wagon', 'insulated-wagon'] = '{}'::jsonb
    and octet_length(category_photos::text) <= 4000200
    and not jsonb_path_exists(
      category_photos,
      '$.* ? (@.type() != "string" || !(@ like_regex "^(data:image/webp;base64,[A-Za-z0-9+/]+={0,2}|wagon-category-grid/[a-z0-9-]+-[a-f0-9]{64}[.]webp)$"))'
    )
  );

alter table public.site_geography
  drop constraint site_geography_map_image_check,
  add constraint site_geography_map_image_check check (
    map_image = '' or map_image ~ '^home-geography/map-[a-f0-9]{64}\.webp$'
    or (octet_length(map_image) <= 800000 and map_image ~ '^data:image/webp;base64,[A-Za-z0-9+/]+={0,2}$')
  );

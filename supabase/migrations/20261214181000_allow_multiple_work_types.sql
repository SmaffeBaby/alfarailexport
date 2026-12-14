alter table public.site_work_types
  drop constraint site_work_types_items_check,
  add constraint site_work_types_items_check check (
    items is null or (
      jsonb_typeof(items) = 'array'
      and jsonb_array_length(items) <= 40
      and octet_length(items::text) <= 1000000
    )
  );

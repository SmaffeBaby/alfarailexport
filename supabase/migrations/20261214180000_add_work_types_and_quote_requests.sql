create table public.site_work_types (
  id smallint primary key default 1 check (id = 1),
  title text check (char_length(btrim(title)) between 1 and 100),
  items jsonb check (items is null or (
    jsonb_typeof(items) = 'array' and jsonb_array_length(items) = 4 and octet_length(items::text) <= 100000
  )),
  revision integer not null default 0 check (revision >= 0)
);

create table public.site_quote_settings (
  id smallint primary key default 1 check (id = 1),
  settings jsonb check (settings is null or (
    jsonb_typeof(settings) = 'object' and octet_length(settings::text) <= 8000
  )),
  revision integer not null default 0 check (revision >= 0)
);

insert into public.site_work_types default values;
insert into public.site_quote_settings default values;

create table public.site_quote_requests (
  id uuid primary key,
  contact text not null check (char_length(contact) between 1 and 254),
  comment text not null default '' check (char_length(comment) <= 2000),
  created_at timestamptz not null default current_timestamp
);

create index on public.site_quote_requests (created_at desc, id desc);

alter table public.site_work_types enable row level security;
alter table public.site_quote_settings enable row level security;
alter table public.site_quote_requests enable row level security;

revoke all on public.site_work_types, public.site_quote_settings, public.site_quote_requests from public, anon, authenticated;
grant select on public.site_work_types, public.site_quote_settings to anon, authenticated;
grant select on public.site_quote_requests to authenticated;
grant update (title, items, revision) on public.site_work_types to authenticated;
grant update (settings, revision) on public.site_quote_settings to authenticated;

create policy "Anyone can read the work types"
  on public.site_work_types for select to anon, authenticated using (true);
create policy "Administrators can update the work types"
  on public.site_work_types for update to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create policy "Anyone can read the quote form settings"
  on public.site_quote_settings for select to anon, authenticated using (true);
create policy "Administrators can update the quote form settings"
  on public.site_quote_settings for update to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create policy "Administrators can read quote requests"
  on public.site_quote_requests for select to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create function public.submit_quote_request(request_id uuid, contact_value text, comment_value text)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  cleaned_contact text := btrim(coalesce(contact_value, ''));
  cleaned_comment text := btrim(coalesce(comment_value, ''));
begin
  if request_id is null or char_length(cleaned_contact) > 254 or char_length(cleaned_comment) > 2000
    or not (cleaned_contact ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
      or (cleaned_contact ~ '^\+?[0-9[:space:]().-]+$'
        and char_length(regexp_replace(cleaned_contact, '[^0-9]', '', 'g')) between 7 and 15))
  then
    raise exception 'Invalid quote request' using errcode = '22023';
  end if;

  insert into public.site_quote_requests (id, contact, comment)
  values (request_id, cleaned_contact, cleaned_comment)
  on conflict (id) do nothing;
end;
$function$;

revoke all on function public.submit_quote_request(uuid, text, text) from public, anon, authenticated;
grant execute on function public.submit_quote_request(uuid, text, text) to anon, authenticated;

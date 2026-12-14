alter table public.site_home_editorial
  add column contacts_settings jsonb check (contacts_settings is null or (
    jsonb_typeof(contacts_settings) = 'object' and octet_length(contacts_settings::text) <= 12000
  )),
  add column contacts_revision integer not null default 0 check (contacts_revision >= 0),
  add column footer_settings jsonb check (footer_settings is null or (
    jsonb_typeof(footer_settings) = 'object' and octet_length(footer_settings::text) <= 300000
  )),
  add column footer_revision integer not null default 0 check (footer_revision >= 0);

grant update (contacts_settings, contacts_revision, footer_settings, footer_revision)
  on public.site_home_editorial to authenticated;

create function public.save_site_contacts(
  expected_contacts_revision integer,
  new_contacts_settings jsonb,
  expected_header_revision integer,
  new_phone text
)
returns table (contacts_revision integer, contacts_settings jsonb)
language plpgsql
security invoker
set search_path = ''
as $function$
begin
  if new_contacts_settings is null or (new_phone is not null and (
    char_length(new_phone) > 40 or new_phone !~ '^\+?[0-9[:space:]().-]+$'
    or char_length(regexp_replace(new_phone, '[^0-9]', '', 'g')) not between 7 and 15
  )) then
    raise exception 'Invalid contacts settings' using errcode = '22023';
  end if;

  update public.site_home_editorial as editorial
     set contacts_settings = new_contacts_settings,
         contacts_revision = editorial.contacts_revision + 1
   where editorial.id = 1 and editorial.contacts_revision = expected_contacts_revision
   returning editorial.contacts_revision, editorial.contacts_settings
        into contacts_revision, contacts_settings;
  if not found then
    raise exception 'Contacts changed' using errcode = '40001';
  end if;

  if new_phone is not null then
    update public.site_header as header
       set settings = jsonb_set(header.settings, '{phone}', to_jsonb(new_phone)),
           revision = header.revision + 1
     where header.id = 1 and header.revision = expected_header_revision;
    if not found then
      raise exception 'Header changed' using errcode = '40001';
    end if;
  end if;

  return next;
end;
$function$;

revoke all on function public.save_site_contacts(integer, jsonb, integer, text) from public, anon, authenticated;
grant execute on function public.save_site_contacts(integer, jsonb, integer, text) to authenticated;

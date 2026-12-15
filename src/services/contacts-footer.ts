import { supabase } from './supabase'
import { storeSiteImage } from './site-image-storage'
import {
  defaultContacts, defaultFooter, readContactsSettings, readFooterSettings, type ContactsRecord, type FooterRecord,
} from '../utils/contacts-footer'

export async function fetchContacts(signal: AbortSignal): Promise<ContactsRecord> {
  if (!supabase) return defaultContacts
  const { data, error } = await supabase.from('site_home_editorial')
    .select('contacts_revision, contacts_settings').eq('id', 1).abortSignal(signal).single()
  if (error) throw new Error('Не удалось загрузить контакты.')
  return { revision: data.contacts_revision, settings: readContactsSettings(data.contacts_settings) }
}

export async function saveContacts({ record, phone, headerRevision }: {
  record: ContactsRecord; phone: string | null; headerRevision: number
}): Promise<ContactsRecord> {
  if (!supabase) throw new Error('Подключение к Supabase не настроено.')
  const { data, error } = await supabase.rpc('save_site_contacts', {
    expected_contacts_revision: record.revision,
    new_contacts_settings: record.settings,
    expected_header_revision: headerRevision,
    new_phone: phone,
  }).single()
  if (error?.code === '40001') throw new Error('Контакты или хедер изменились в другой вкладке. Скопируйте свои правки и обновите страницу.')
  if (error || !data) throw new Error('Не удалось сохранить контакты.')
  const saved = data as { contacts_revision: number; contacts_settings: unknown }
  return { revision: saved.contacts_revision, settings: readContactsSettings(saved.contacts_settings) }
}

export async function fetchFooter(signal: AbortSignal): Promise<FooterRecord> {
  if (!supabase) return defaultFooter
  const { data, error } = await supabase.from('site_home_editorial')
    .select('footer_revision, footer_settings').eq('id', 1).abortSignal(signal).single()
  if (error) throw new Error('Не удалось загрузить настройки футера.')
  return { revision: data.footer_revision, settings: readFooterSettings(data.footer_settings) }
}

export async function saveFooter(record: FooterRecord): Promise<FooterRecord> {
  if (!supabase) throw new Error('Подключение к Supabase не настроено.')
  const logoSvg = await storeSiteImage('site-footer', 'logo', record.settings.logoSvg)
  const { data, error } = await supabase.from('site_home_editorial')
    .update({ footer_settings: { ...record.settings, logoSvg }, footer_revision: record.revision + 1 }).eq('id', 1)
    .eq('footer_revision', record.revision).select('footer_revision, footer_settings').maybeSingle()
  if (error) throw new Error('Не удалось сохранить футер.')
  if (!data) throw new Error('Настройки изменились в другой вкладке. Скопируйте свои правки и обновите страницу.')
  return { revision: data.footer_revision, settings: readFooterSettings(data.footer_settings) }
}

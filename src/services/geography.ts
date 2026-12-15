import type { GeographyRecord } from '../types/geography'
import { defaultGeography } from '../utils/geography'
import { readSiteImage } from '../utils/site-image'
import { storeSiteImage } from './site-image-storage'
import { supabase } from './supabase'

const columns = 'revision, title, accent, description, map_image, map_alt, contact_name, contact_role, contact_phone, contact_email'

function readGeography(data: {
  revision: number
  title: string | null
  accent: string | null
  description: string | null
  map_image: unknown
  map_alt: string | null
  contact_name: string
  contact_role: string
  contact_phone: string
  contact_email: string
}): GeographyRecord {
  return {
    revision: data.revision,
    title: data.title ?? defaultGeography.title,
    accent: data.accent ?? defaultGeography.accent,
    description: data.description ?? defaultGeography.description,
    mapImage: readSiteImage(data.map_image),
    mapAlt: data.map_alt ?? defaultGeography.mapAlt,
    contactName: data.contact_name,
    contactRole: data.contact_role,
    contactPhone: data.contact_phone,
    contactEmail: data.contact_email,
  }
}

export async function fetchGeography(signal: AbortSignal): Promise<GeographyRecord> {
  if (!supabase) return defaultGeography
  const { data, error } = await supabase.from('site_geography')
    .select(columns).eq('id', 1).abortSignal(signal).single()
  if (error) throw new Error('Не удалось загрузить настройки географии деятельности.')
  return readGeography(data)
}

export async function saveGeography(geography: GeographyRecord): Promise<GeographyRecord> {
  if (!supabase) throw new Error('Подключение к Supabase не настроено.')
  const mapImage = await storeSiteImage('home-geography', 'map', geography.mapImage)
  const { data, error } = await supabase.from('site_geography')
    .update({
      revision: geography.revision + 1,
      title: geography.title,
      accent: geography.accent,
      description: geography.description,
      map_image: mapImage,
      map_alt: geography.mapAlt,
      contact_name: geography.contactName,
      contact_role: geography.contactRole,
      contact_phone: geography.contactPhone,
      contact_email: geography.contactEmail,
    })
    .eq('id', 1).eq('revision', geography.revision).select(columns).maybeSingle()
  if (error) throw new Error('Не удалось сохранить географию деятельности.')
  if (!data) throw new Error('Настройки изменились в другой вкладке. Скопируйте свои правки и обновите страницу.')
  return readGeography(data)
}

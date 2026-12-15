import type { HeaderRecord } from '../types/header'
import { defaultHeader, readHeaderSettings } from '../utils/header-settings'
import { storeSiteImage } from './site-image-storage'
import { supabase } from './supabase'

export async function fetchHeader(signal: AbortSignal): Promise<HeaderRecord> {
  if (!supabase) return { revision: 0, settings: defaultHeader }
  const { data, error } = await supabase.from('site_header')
    .select('settings, revision').eq('id', 1).abortSignal(signal).single()
  if (error) throw new Error('Не удалось загрузить настройки хедера.')
  return { revision: data.revision, settings: readHeaderSettings(data.settings) }
}

export async function saveHeader(record: HeaderRecord): Promise<HeaderRecord> {
  if (!supabase) throw new Error('Подключение к Supabase не настроено.')
  const settings = readHeaderSettings(record.settings)
  const [logoSvg, searchSvg, chevronSvg] = await Promise.all([
    storeSiteImage('site-header', 'logo', settings.logoSvg),
    storeSiteImage('site-header', 'search', settings.searchSvg),
    storeSiteImage('site-header', 'chevron', settings.chevronSvg),
  ])
  const { data, error } = await supabase.from('site_header')
    .update({ settings: { ...settings, logoSvg, searchSvg, chevronSvg }, revision: record.revision + 1 })
    .eq('id', 1).eq('revision', record.revision)
    .select('settings, revision').maybeSingle()
  if (error) throw new Error('Не удалось сохранить хедер. Проверьте подключение и права доступа.')
  if (!data) throw new Error('Сохранение недоступно. Хедер мог измениться в другой вкладке. Скопируйте свои правки и обновите страницу.')
  return { revision: data.revision, settings: readHeaderSettings(data.settings) }
}

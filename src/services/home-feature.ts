import type { HomeFeatureRecord } from '../types/home-feature'
import { defaultHomeFeature, readHomeFeature } from '../utils/home-feature'
import { storeSiteImage } from './site-image-storage'
import { supabase } from './supabase'

export async function fetchHomeFeature(signal: AbortSignal): Promise<HomeFeatureRecord> {
  if (!supabase) return { revision: 0, settings: defaultHomeFeature }
  const { data, error } = await supabase.from('site_home_feature')
    .select('settings, revision').eq('id', 1).abortSignal(signal).single()
  if (error) throw new Error('Не удалось загрузить настройки первого экрана.')
  return { revision: data.revision, settings: readHomeFeature(data.settings) }
}

export async function saveHomeFeature(record: HomeFeatureRecord): Promise<HomeFeatureRecord> {
  if (!supabase) throw new Error('Подключение к Supabase не настроено.')
  const settings = readHomeFeature(record.settings)
  const [graphics, services] = await Promise.all([
    Promise.all(Object.entries(settings.graphics).map(async ([name, source]) =>
      [name, await storeSiteImage('home-feature', name, source)] as const)),
    Promise.all(settings.services.map(async (service) => ({
      ...service, iconSvg: await storeSiteImage('home-services', service.id, service.iconSvg),
    }))),
  ])
  const { data, error } = await supabase.from('site_home_feature')
    .update({ settings: { ...settings, graphics: Object.fromEntries(graphics), services }, revision: record.revision + 1 })
    .eq('id', 1).eq('revision', record.revision).select('settings, revision').maybeSingle()
  if (error) throw new Error('Не удалось сохранить первый экран.')
  if (!data) throw new Error('Настройки изменились в другой вкладке. Скопируйте свои правки и обновите страницу.')
  return { revision: data.revision, settings: readHomeFeature(data.settings) }
}

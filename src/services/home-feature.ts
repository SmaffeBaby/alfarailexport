import type { HomeFeatureRecord } from '../types/home-feature'
import { defaultHomeFeature, readHomeFeature } from '../utils/home-feature'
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
  const { data, error } = await supabase.from('site_home_feature')
    .update({ settings: readHomeFeature(record.settings), revision: record.revision + 1 })
    .eq('id', 1).eq('revision', record.revision).select('settings, revision').maybeSingle()
  if (error) throw new Error('Не удалось сохранить первый экран.')
  if (!data) throw new Error('Настройки изменились в другой вкладке. Скопируйте свои правки и обновите страницу.')
  return { revision: data.revision, settings: readHomeFeature(data.settings) }
}

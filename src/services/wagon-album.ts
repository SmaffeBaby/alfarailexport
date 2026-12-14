import type { WagonAlbumRecord } from '../types/wagon-album'
import { defaultWagonAlbum, readWagonCategories, readWagonPhoto } from '../utils/wagon-album'
import { supabase } from './supabase'

function readAlbum(data: { revision: number; categories: unknown; photo: unknown }): WagonAlbumRecord {
  return {
    revision: data.revision,
    categories: readWagonCategories(data.categories),
    photo: readWagonPhoto(data.photo),
  }
}

export async function fetchWagonAlbum(signal: AbortSignal): Promise<WagonAlbumRecord> {
  if (!supabase) return defaultWagonAlbum
  const { data, error } = await supabase.from('site_wagon_album')
    .select('revision, categories, photo').eq('id', 1).abortSignal(signal).single()
  if (error) throw new Error('Не удалось загрузить настройки альбома вагонов.')
  return readAlbum(data)
}

export async function saveWagonAlbum(album: WagonAlbumRecord): Promise<WagonAlbumRecord> {
  if (!supabase) throw new Error('Подключение к Supabase не настроено.')
  const { data, error } = await supabase.from('site_wagon_album')
    .update({ categories: album.categories, photo: album.photo, revision: album.revision + 1 })
    .eq('id', 1).eq('revision', album.revision).select('revision, categories, photo').maybeSingle()
  if (error) throw new Error('Не удалось сохранить альбом вагонов.')
  if (!data) throw new Error('Настройки изменились в другой вкладке. Скопируйте свои правки и обновите страницу.')
  return readAlbum(data)
}

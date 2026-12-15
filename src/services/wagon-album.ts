import type { WagonAlbumRecord } from '../types/wagon-album'
import { readSiteImage } from '../utils/site-image'
import { defaultWagonAlbum, readWagonCategories, readWagonCategoryPhotos } from '../utils/wagon-album'
import { storeSiteImage } from './site-image-storage'
import { supabase } from './supabase'

const albumColumns = 'revision, categories, category_photos, photo'

function readAlbum(data: { revision: number; categories: unknown; category_photos: unknown; photo: unknown }): WagonAlbumRecord {
  return {
    revision: data.revision,
    categories: readWagonCategories(data.categories),
    categoryPhotos: readWagonCategoryPhotos(data.category_photos),
    photo: readSiteImage(data.photo),
  }
}

export async function fetchWagonAlbum(signal: AbortSignal): Promise<WagonAlbumRecord> {
  if (!supabase) return defaultWagonAlbum
  const { data, error } = await supabase.from('site_wagon_album')
    .select(albumColumns).eq('id', 1).abortSignal(signal).single()
  if (error) throw new Error('Не удалось загрузить настройки альбома вагонов.')
  return readAlbum(data)
}

export async function saveWagonAlbum(album: WagonAlbumRecord): Promise<WagonAlbumRecord> {
  if (!supabase) throw new Error('Подключение к Supabase не настроено.')
  const [photo, categoryPhotos] = await Promise.all([
    storeSiteImage('wagon-album', 'photo', album.photo),
    Promise.all(Object.entries(album.categoryPhotos).map(async ([name, source]) =>
      [name, await storeSiteImage('wagon-category-grid', name, source)] as const)),
  ])
  const { data, error } = await supabase.from('site_wagon_album')
    .update({
      categories: album.categories,
      category_photos: Object.fromEntries(categoryPhotos),
      photo,
      revision: album.revision + 1,
    })
    .eq('id', 1).eq('revision', album.revision).select(albumColumns).maybeSingle()
  if (error) throw new Error('Не удалось сохранить альбом вагонов.')
  if (!data) throw new Error('Настройки изменились в другой вкладке. Скопируйте свои правки и обновите страницу.')
  return readAlbum(data)
}

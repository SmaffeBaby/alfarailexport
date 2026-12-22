import { queryOptions } from '@tanstack/react-query'
import type { Wagon } from '../types/wagon-catalog'
import { storeSiteImage } from './site-image-storage'
import { supabase } from './supabase'

const columns = 'id, model, category, purpose, manufacturer, capacity, volume, door_width, door_height, body_length, body_width, year, notes, photo, photo_kind, is_example, revision'
const batchSize = 500

async function fetchWagons(signal: AbortSignal): Promise<Wagon[]> {
  if (!supabase) return []
  const wagons: Wagon[] = []
  for (let offset = 0; ; offset += batchSize) {
    const { data, error } = await supabase.from('site_wagons').select(columns)
      .order('created_at', { ascending: false }).order('id')
      .range(offset, offset + batchSize - 1).abortSignal(signal)
    if (error) throw new Error('Не удалось загрузить каталог вагонов.')
    wagons.push(...data)
    if (data.length < batchSize) return wagons
  }
}

export const wagonCatalogQuery = queryOptions({
  queryKey: ['site-wagons'],
  queryFn: ({ signal }) => fetchWagons(signal),
})

export async function saveWagon({ wagon, isNew }: { wagon: Wagon; isNew: boolean }) {
  if (!supabase) throw new Error('Подключение к Supabase не настроено.')
  const { id, revision, ...fields } = wagon
  const photo = await storeSiteImage('wagon-album', `catalog-${id}`, wagon.photo)
  const row = { ...fields, photo, revision: revision + 1 }
  const query = supabase.from('site_wagons')
  const { data, error } = await (isNew
    ? query.insert({ ...row, id })
    : query.update(row).eq('id', id).eq('revision', revision))
    .select(columns).maybeSingle()
  if (error) throw new Error('Не удалось сохранить вагон. Проверьте поля и попробуйте ещё раз.')
  if (!data) throw new Error('Карточка изменилась в другой вкладке. Обновите список перед сохранением.')
  return data
}

export async function deleteWagon({ id, revision }: Wagon) {
  if (!supabase) throw new Error('Подключение к Supabase не настроено.')
  const { data, error } = await supabase.from('site_wagons').delete()
    .eq('id', id).eq('revision', revision).select('id').maybeSingle()
  if (error || !data) throw new Error('Не удалось удалить вагон. Обновите список и попробуйте ещё раз.')
}

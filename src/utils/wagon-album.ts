import { wagonCategoryCards } from '../assets/wagon-categories'
import type { WagonAlbumRecord, WagonCategory, WagonCategoryPhotos } from '../types/wagon-album'
import { isHeaderLink } from './header-settings'
import { readSiteImage } from './site-image'

export const wagonCategoryLimit = 40
export const wagonLabelLimit = 100

export const defaultWagonAlbum: WagonAlbumRecord = {
  revision: 0,
  categories: [
    ['open-wagon', 'Полувагон'],
    ['flat-wagon', 'Платформа'],
    ['insulated-wagon', 'Вагон-термос'],
    ['tank-container', 'Контейнер-цистерна'],
    ['transporter', 'Транспортер'],
    ['hopper', 'Хоппер'],
    ['dump-wagon', 'Думпкар'],
    ['tank-wagon', 'Цистерна'],
    ['covered-wagon', 'Крытый вагон'],
  ].map(([id, label]) => ({ id, label, href: '' })),
  categoryPhotos: {},
  photo: '',
}

export function readWagonCategories(value: unknown): WagonCategory[] {
  if (!Array.isArray(value)) return defaultWagonAlbum.categories
  const categories = new Map<string, WagonCategory>()
  for (const entry of value.slice(0, wagonCategoryLimit)) {
    if (!entry || typeof entry !== 'object') continue
    const { id, label, href } = entry as Record<string, unknown>
    if (typeof id !== 'string' || !/^[a-z0-9-]{1,60}$/iu.test(id) || categories.has(id)) continue
    if (typeof label !== 'string' || !label.trim() || label.trim().length > wagonLabelLimit) continue
    categories.set(id, { id, label: label.trim(), href: typeof href === 'string' && isHeaderLink(href) ? href : '' })
  }
  return [...categories.values()]
}

export function readWagonCategoryPhotos(value: unknown): WagonCategoryPhotos {
  if (!value || typeof value !== 'object') return {}
  const photos: WagonCategoryPhotos = {}
  for (const { id } of wagonCategoryCards) {
    const photo = readSiteImage((value as Record<string, unknown>)[id])
    if (photo) photos[id] = photo
  }
  return photos
}

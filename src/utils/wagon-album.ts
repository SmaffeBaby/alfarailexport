import { wagonCategoryCards } from '../assets/wagon-categories'
import type { WagonAlbumRecord, WagonCategory, WagonCategoryPhotos } from '../types/wagon-album'
import { isHeaderLink } from './header-settings'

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

export function readWagonPhoto(value: unknown) {
  return typeof value === 'string' && value.length <= 800_000
    && /^data:image\/webp;base64,[A-Za-z0-9+/]+={0,2}$/u.test(value) ? value : ''
}

export function readWagonCategoryPhotos(value: unknown): WagonCategoryPhotos {
  if (!value || typeof value !== 'object') return {}
  const photos: WagonCategoryPhotos = {}
  for (const { id } of wagonCategoryCards) {
    const photo = readWagonPhoto((value as Record<string, unknown>)[id])
    if (photo) photos[id] = photo
  }
  return photos
}

export async function prepareWagonPhoto(file: File) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 12 * 1024 * 1024) {
    throw new Error('Выберите фото JPG, PNG или WebP размером до 12 МБ.')
  }

  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('Файл не удалось открыть как изображение.')
  })
  try {
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Не удалось подготовить фотографию.')
    for (const maxSide of [1600, 1200, 900]) {
      const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
      canvas.width = Math.max(1, Math.round(bitmap.width * scale))
      canvas.height = Math.max(1, Math.round(bitmap.height * scale))
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
      const photo = readWagonPhoto(canvas.toDataURL('image/webp', 0.84))
      if (photo) return photo
    }
    throw new Error('Фото не удалось сжать для загрузки. Выберите изображение меньшего размера.')
  } finally {
    bitmap.close()
  }
}

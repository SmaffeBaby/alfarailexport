import { wagonExamplePhotos } from '../assets/wagon-catalog'
import { rasterImageSrc } from '../services/site-image-storage'
import type { Wagon, WagonNumberField, WagonRanges } from '../types/wagon-catalog'
import { defaultWagonAlbum } from './wagon-album'

export const wagonNumberFields = {
  capacity: { label: 'Г/П, тн', step: 0.01, min: 0.01, max: 99999.99 },
  volume: { label: 'Объём кузова, м³', step: 0.01, min: 0.01, max: 999999.99 },
  door_width: { label: 'Дверной проём Ш, мм', step: 1, min: 1, max: 100000 },
  door_height: { label: 'Дверной проём В, мм', step: 1, min: 1, max: 100000 },
  body_length: { label: 'Длина кузова, мм', step: 1, min: 1, max: 100000 },
  body_width: { label: 'Ширина кузова, мм', step: 1, min: 1, max: 100000 },
  year: { label: 'Год НП', step: 1, min: 1800, max: 2200 },
} satisfies Record<WagonNumberField, { label: string; step: number; min: number; max: number }>

export const wagonNumberKeys = Object.keys(wagonNumberFields) as WagonNumberField[]

export function hasWagonSpecValue(value: string | number | null): boolean {
  return value !== null && (typeof value !== 'string' || !/^[-–—]?$/u.test(value.trim()))
}

export function wagonDoorSpec(wagon: Wagon, label = 'Дверной проём (Ш×В), мм'): [string, string | number | null] {
  const { door_width: width, door_height: height } = wagon
  if (width !== null && height !== null) return [label, `${width} × ${height}`]
  if (width !== null) return ['Ширина дверного проёма, мм', width]
  return ['Высота дверного проёма, мм', height]
}

export const catalogCategoryLabels = new Map([
  ...defaultWagonAlbum.categories.map(({ id, label }) => [id, label] as const),
  ['grain-wagon', 'Зерновоз'],
])

export function wagonPhoto(wagon: Wagon) {
  return rasterImageSrc(wagon.photo) || wagonExamplePhotos.get(wagon.id) || ''
}

export function wagonCatalogHref(href: string) {
  return href === '#catalog' || href === '/#catalog' ? '/wagon-album' : href
}

export function wagonCategoryHref(category: string) {
  return `/wagon-album?${new URLSearchParams({ category })}`
}

export function normalizeWagonSearch(value: string) {
  return value.trim().toLocaleLowerCase('ru').replaceAll('ё', 'е').replace(/[‐‑‒–—−]/gu, '-')
}

export function wagonMatchesRanges(wagon: Wagon, ranges: WagonRanges) {
  return wagonNumberKeys.every((key) => {
    const [min, max] = ranges[key] ?? [null, null]
    if (min === null && max === null) return true
    const value = wagon[key]
    return value !== null && (min === null || value >= min) && (max === null || value <= max)
  })
}

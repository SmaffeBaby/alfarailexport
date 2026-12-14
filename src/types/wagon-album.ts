import type { wagonCategoryCards } from '../assets/wagon-categories'

export type WagonCategory = { id: string; label: string; href: string }
export type WagonCategoryCardId = (typeof wagonCategoryCards)[number]['id']
export type WagonCategoryPhotos = Partial<Record<WagonCategoryCardId, string>>

export type WagonAlbumRecord = {
  revision: number
  categories: WagonCategory[]
  categoryPhotos: WagonCategoryPhotos
  photo: string
}

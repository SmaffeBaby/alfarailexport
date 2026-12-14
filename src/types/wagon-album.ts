export type WagonCategory = { id: string; label: string; href: string }

export type WagonAlbumRecord = {
  revision: number
  categories: WagonCategory[]
  photo: string
}

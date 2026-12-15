import { queryOptions } from '@tanstack/react-query'
import { fetchWagonAlbum } from '../services/wagon-album'
import { publicMediaQuery } from './public-media'

export const wagonAlbumQuery = queryOptions({
  queryKey: ['site-wagon-album'],
  queryFn: ({ signal }) => fetchWagonAlbum(signal),
})

export const publicWagonAlbumQuery = publicMediaQuery('site-wagon-album', 'site_wagon_album', fetchWagonAlbum)

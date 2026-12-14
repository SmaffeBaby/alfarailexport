import { queryOptions } from '@tanstack/react-query'
import { fetchWagonAlbum } from '../services/wagon-album'

export const wagonAlbumQuery = queryOptions({
  queryKey: ['site-wagon-album'],
  queryFn: ({ signal }) => fetchWagonAlbum(signal),
})

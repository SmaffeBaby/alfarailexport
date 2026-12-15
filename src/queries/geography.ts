import { queryOptions } from '@tanstack/react-query'
import { fetchGeography } from '../services/geography'
import { publicMediaQuery } from './public-media'

export const geographyQuery = queryOptions({
  queryKey: ['site-geography'],
  queryFn: ({ signal }) => fetchGeography(signal),
})

export const publicGeographyQuery = publicMediaQuery('site-geography', 'site_geography', fetchGeography)

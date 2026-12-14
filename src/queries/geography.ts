import { queryOptions } from '@tanstack/react-query'
import { fetchGeography } from '../services/geography'

export const geographyQuery = queryOptions({
  queryKey: ['site-geography'],
  queryFn: ({ signal }) => fetchGeography(signal),
})

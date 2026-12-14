import { queryOptions } from '@tanstack/react-query'
import { fetchHeader } from '../services/header'

export const headerQuery = queryOptions({
  queryKey: ['site-header'],
  queryFn: ({ signal }) => fetchHeader(signal),
})

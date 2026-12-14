import { queryOptions } from '@tanstack/react-query'
import { fetchHomeFeature } from '../services/home-feature'

export const homeFeatureQuery = queryOptions({
  queryKey: ['site-home-feature'],
  queryFn: ({ signal }) => fetchHomeFeature(signal),
})

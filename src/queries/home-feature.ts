import { queryOptions } from '@tanstack/react-query'
import { fetchHomeFeature } from '../services/home-feature'
import { publicMediaQuery } from './public-media'

export const homeFeatureQuery = queryOptions({
  queryKey: ['site-home-feature'],
  queryFn: ({ signal }) => fetchHomeFeature(signal),
})

export const publicHomeFeatureQuery = publicMediaQuery('site-home-feature', 'site_home_feature', fetchHomeFeature)

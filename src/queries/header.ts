import { queryOptions } from '@tanstack/react-query'
import { fetchHeader } from '../services/header'
import { publicMediaQuery } from './public-media'

export const headerQuery = queryOptions({
  queryKey: ['site-header'],
  queryFn: ({ signal }) => fetchHeader(signal),
})

export const publicHeaderQuery = publicMediaQuery('site-header', 'site_header', fetchHeader)

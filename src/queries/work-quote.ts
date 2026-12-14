import { queryOptions } from '@tanstack/react-query'
import { fetchQuoteSettings, fetchWorkTypes } from '../services/work-quote'

export const workTypesQuery = queryOptions({
  queryKey: ['site-work-types'],
  queryFn: ({ signal }) => fetchWorkTypes(signal),
})

export const quoteSettingsQuery = queryOptions({
  queryKey: ['site-quote-settings'],
  queryFn: ({ signal }) => fetchQuoteSettings(signal),
})

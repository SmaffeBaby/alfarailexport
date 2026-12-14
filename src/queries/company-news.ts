import { queryOptions } from '@tanstack/react-query'
import { fetchCompanyOverview, fetchNews } from '../services/company-news'

export const companyOverviewQuery = queryOptions({
  queryKey: ['site-company-overview'],
  queryFn: ({ signal }) => fetchCompanyOverview(signal),
})

export const newsQuery = queryOptions({
  queryKey: ['site-news'],
  queryFn: ({ signal }) => fetchNews(signal),
})

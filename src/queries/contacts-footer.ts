import { queryOptions } from '@tanstack/react-query'
import { fetchContacts, fetchFooter } from '../services/contacts-footer'
import { publicMediaQuery } from './public-media'

export const contactsQuery = queryOptions({
  queryKey: ['site-contacts'],
  queryFn: ({ signal }) => fetchContacts(signal),
})

export const footerQuery = queryOptions({
  queryKey: ['site-footer'],
  queryFn: ({ signal }) => fetchFooter(signal),
})

export const publicFooterQuery = publicMediaQuery('site-footer', 'site_home_editorial', fetchFooter, 'footer_revision')

import { queryOptions } from '@tanstack/react-query'
import { fetchContacts, fetchFooter } from '../services/contacts-footer'

export const contactsQuery = queryOptions({
  queryKey: ['site-contacts'],
  queryFn: ({ signal }) => fetchContacts(signal),
})

export const footerQuery = queryOptions({
  queryKey: ['site-footer'],
  queryFn: ({ signal }) => fetchFooter(signal),
})

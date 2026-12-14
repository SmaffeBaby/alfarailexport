import { createFileRoute } from '@tanstack/react-router'
import { Admin } from '../pages/admin'
import type { AdminSection } from '../types/home-feature'

export const Route = createFileRoute('/admin')({
  validateSearch: (search: Record<string, unknown>): { section?: AdminSection } =>
    search.section === 'home' || search.section === 'services' || search.section === 'wagon-album' || search.section === 'geography'
      || search.section === 'work-types' || search.section === 'quote' || search.section === 'company' || search.section === 'news'
      || search.section === 'contacts' || search.section === 'footer'
      ? { section: search.section } : {},
  component: AdminRoute,
})

function AdminRoute() {
  const { section } = Route.useSearch()
  return <Admin section={section} />
}

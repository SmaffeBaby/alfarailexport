import { createFileRoute } from '@tanstack/react-router'
import { Admin } from '../pages/admin'
import type { HomeEditorSection } from '../types/home-feature'

export const Route = createFileRoute('/admin')({
  validateSearch: (search: Record<string, unknown>): { section?: HomeEditorSection | 'wagon-album' } =>
    search.section === 'home' || search.section === 'services' || search.section === 'wagon-album'
      ? { section: search.section } : {},
  component: AdminRoute,
})

function AdminRoute() {
  const { section } = Route.useSearch()
  return <Admin section={section} />
}

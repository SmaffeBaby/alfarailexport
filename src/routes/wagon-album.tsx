import { createFileRoute } from '@tanstack/react-router'
import { WagonCatalogPage } from '../pages/wagon-catalog-page'

export const Route = createFileRoute('/wagon-album')({
  validateSearch: (search: Record<string, unknown>): { category?: string } => ({
    category: typeof search.category === 'string' && /^[a-z0-9-]{1,60}$/u.test(search.category)
      ? search.category : undefined,
  }),
  component: WagonCatalogRoute,
})

function WagonCatalogRoute() {
  const { category } = Route.useSearch()
  return <WagonCatalogPage initialCategory={category} key={category} />
}

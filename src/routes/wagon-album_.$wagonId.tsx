import { createFileRoute } from '@tanstack/react-router'
import { WagonDetailPage } from '../pages/wagon-detail-page'

export const Route = createFileRoute('/wagon-album_/$wagonId')({
  component: WagonDetailRoute,
})

function WagonDetailRoute() {
  const { wagonId } = Route.useParams()
  return <WagonDetailPage key={wagonId} wagonId={wagonId} />
}

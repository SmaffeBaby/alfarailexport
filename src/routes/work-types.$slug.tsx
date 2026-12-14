import { createFileRoute } from '@tanstack/react-router'
import { WorkTypePage } from '../pages/work-type-page'

export const Route = createFileRoute('/work-types/$slug')({
  component: WorkTypeRoute,
})

function WorkTypeRoute() {
  const { slug } = Route.useParams()
  return <WorkTypePage slug={slug} />
}

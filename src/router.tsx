import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider, createRouter } from '@tanstack/react-router'
import { createRoot } from 'react-dom/client'
import '@fontsource/montserrat/cyrillic-500.css'
import '@fontsource/montserrat/cyrillic-600.css'
import '@fontsource/montserrat/latin-500.css'
import '@fontsource/montserrat/latin-600.css'
import '@fontsource/unbounded/cyrillic-900.css'
import '@fontsource/unbounded/latin-900.css'
import { routeTree } from './routeTree.gen'
import { loadSiteFonts } from './utils/load-site-fonts'
import './styles.css'

const router = createRouter({ routeTree })
const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

async function startApplication() {
  await loadSiteFonts()
  createRoot(document.getElementById('root')!).render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
}

void startApplication()

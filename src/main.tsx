import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query'
import { RouterProvider, createRootRoute, createRoute, createRouter } from '@tanstack/react-router'
import { createRoot } from 'react-dom/client'
import './styles.css'

type AppInfo = {
  name: string
  version: string
  generated_at: number
}

async function fetchInfo(signal: AbortSignal): Promise<AppInfo> {
  const response = await fetch('/api/info', { signal })
  if (!response.ok) throw new Error('API недоступен')
  return response.json()
}

async function checkReadiness(signal: AbortSignal): Promise<boolean> {
  const response = await fetch('/api/health', { signal })
  if (response.status === 503) return false
  if (!response.ok) throw new Error('Статус Redis неизвестен')
  return true
}

function Home() {
  const info = useQuery({ queryKey: ['info'], queryFn: ({ signal }) => fetchInfo(signal) })
  const readiness = useQuery({ queryKey: ['health'], queryFn: ({ signal }) => checkReadiness(signal) })

  const apiStatus = info.isPending ? 'Проверяем…' : info.isError ? 'Недоступен' : 'Работает'
  const redisStatus = readiness.isPending ? 'Проверяем…'
    : readiness.isError ? 'Неизвестен' : readiness.data ? 'Подключён' : 'Недоступен'

  function refresh() {
    void info.refetch()
    void readiness.refetch()
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-6 py-12">
      <h1 className="text-4xl font-semibold tracking-tight">Alfrail Export</h1>
      <section aria-label="Состояние сервисов" className="mt-8 rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold">Состояние сервисов</h2>
        <dl aria-live="polite" className="mt-3 divide-y divide-slate-100">
          <div className="flex items-center justify-between gap-4 py-3">
            <dt>Axum API</dt>
            <dd>{apiStatus}</dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-3">
            <dt>Redis</dt>
            <dd>{redisStatus}</dd>
          </div>
          {info.data && (
            <div className="flex items-center justify-between gap-4 py-3">
              <dt>Версия API</dt>
              <dd>{info.data.version}</dd>
            </div>
          )}
        </dl>
        <button type="button" onClick={refresh} disabled={info.isFetching || readiness.isFetching}
          className="mt-5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 disabled:opacity-50">
          Обновить
        </button>
      </section>
    </main>
  )
}

const rootRoute = createRootRoute()
const homeRoute = createRoute({ getParentRoute: () => rootRoute, path: '/', component: Home })
const router = createRouter({ routeTree: rootRoute.addChildren([homeRoute]) })
const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={queryClient}>
    <RouterProvider router={router} />
  </QueryClientProvider>,
)

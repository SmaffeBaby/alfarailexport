import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { SiteFooter } from '../components/shared/site-footer/site-footer'
import { SiteHeader } from '../components/shared/site-header/site-header'
import { workTypesQuery } from '../queries/work-quote'
import { defaultWorkTypes } from '../utils/work-quote'
import './work-type-page.css'

export function WorkTypePage({ slug }: { slug: string }) {
  const query = useQuery(workTypesQuery)
  const data = query.data ?? defaultWorkTypes
  const work = data.items.find((item) => item.slug === slug)
  const loading = !work && query.isPending
  const loadError = !work && !query.data && query.isError
  const title = work?.title ?? (loading || loadError ? data.title : 'Тип работ не найден')

  useEffect(() => {
    const previousTitle = document.title
    document.title = `${title} — Alfrail Export`
    return () => { document.title = previousTitle }
  }, [title])

  return (
    <div className="work-type-page">
      <SiteHeader homeAnchors />
      <main className="work-type-page-content">
        <Link to="/" hash="work-types" className="work-type-page-back">← {data.title}</Link>
        <h1>{title}</h1>
        {loading && <p role="status">Загружаем страницу…</p>}
        {loadError && (
          <div>
            <p role="alert">{query.error.message}</p>
            <button type="button" className="work-type-page-quote" onClick={() => void query.refetch()}>Повторить</button>
          </div>
        )}
        {work && (
          <>
            <p>{work.description}</p>
            <Link to="/" hash="request" className="work-type-page-quote">Рассчитать стоимость</Link>
          </>
        )}
      </main>
      <SiteFooter homeAnchors />
    </div>
  )
}

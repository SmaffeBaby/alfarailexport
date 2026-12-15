import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { SiteFooter } from '../components/shared/site-footer/site-footer'
import { SiteHeader } from '../components/shared/site-header/site-header'
import { RelatedWagons, RelatedWagonsButton } from '../components/wagon-detail/related-wagons'
import { WagonGallery } from '../components/wagon-detail/wagon-gallery'
import { publicHeaderQuery } from '../queries/header'
import { publicWagonAlbumQuery } from '../queries/wagon-album'
import { wagonCatalogQuery } from '../services/wagon-catalog'
import type { Wagon } from '../types/wagon-catalog'
import { defaultHeader } from '../utils/header-settings'
import { catalogCategoryLabels } from '../utils/wagon-catalog'
import {
  isWagonDetailExample, relatedWagonLabel, wagonDetailExampleDescription, wagonGallery, wagonSpecifications,
} from '../utils/wagon-detail'
import './wagon-catalog-page.css'
import './wagon-detail-page.css'

function BackToAlbum() {
  return <Link to="/wagon-album" search={{}} className="wagon-detail-back">
    <span className="wagon-detail-chevron" aria-hidden="true" /> Назад
  </Link>
}

export function WagonDetailPage({ wagonId }: { wagonId: string }) {
  const query = useQuery(wagonCatalogQuery)
  const wagon = query.data?.find(({ id }) => id === wagonId)
  const model = wagon?.model

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [wagonId])

  useEffect(() => {
    const previousTitle = document.title
    document.title = model ? `Вагон ${model} — Альфа Рэйл Экспорт` : 'Альбом вагонов — Альфа Рэйл Экспорт'
    return () => { document.title = previousTitle }
  }, [model])

  return (
    <div className="wagon-catalog wagon-detail">
      <SiteHeader homeAnchors compactOnScroll />
      {wagon && query.data ? <WagonDetails wagon={wagon} wagons={query.data} /> :
        <main className="wagon-detail-message">
          <BackToAlbum />
          {query.isPending ? <p role="status">Загружаем вагон…</p> : query.isError ? <>
            <p role="alert">{query.error.message}</p>
            <button type="button" className="wagon-catalog-reset" onClick={() => void query.refetch()}>Повторить</button>
          </> : <h1>Вагон не найден</h1>}
        </main>}
      <SiteFooter homeAnchors />
    </div>
  )
}

function WagonDetails({ wagon, wagons }: { wagon: Wagon; wagons: Wagon[] }) {
  const { data: header } = useQuery(publicHeaderQuery)
  const { data: album } = useQuery(publicWagonAlbumQuery)
  const { requestHref, requestLabel } = header?.settings ?? defaultHeader
  const category = album?.categories.find(({ id }) => id === wagon.category)?.label ??
    catalogCategoryLabels.get(wagon.category) ?? wagon.category
  const related = wagons.filter(({ id, category }) => id !== wagon.id && category === wagon.category)
  const relatedLabel = relatedWagonLabel(wagon.category)
  const example = isWagonDetailExample(wagon)
  const description = example ? [...wagonDetailExampleDescription, wagon.notes].filter(Boolean) : [wagon.notes].filter(Boolean)

  return (
    <main className="wagon-detail-main">
      <div className="wagon-detail-layout">
        <WagonGallery images={wagonGallery(wagon)} />
        <div className="wagon-detail-info">
          <BackToAlbum />
          <h1>Вагон {wagon.model}</h1>
          {example ? <p className="wagon-detail-intro">Крытый вагон — тип грузового вагона, закрытый со всех сторон.
            Предназначен для обеспечения сохранности перевозимого груза в неблагоприятных метеоусловиях, защиты
            от кражи и механических повреждений.</p> : wagon.purpose && <p className="wagon-detail-intro">{wagon.purpose}</p>}
          <div className="wagon-detail-actions">
            <a className="wagon-detail-request" href={requestHref.startsWith('#') ? `/${requestHref}` : requestHref}>
              {requestLabel}
            </a>
            <RelatedWagonsButton wagons={related} label={relatedLabel} />
          </div>
          <section aria-labelledby="wagon-specs-title">
            <h2 className="wagon-detail-section-title" id="wagon-specs-title">Характеристики</h2>
            <dl className="wagon-detail-specs">
              {wagonSpecifications(wagon, category).map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{label === 'Категория' ?
                    <Link to="/wagon-album" search={{ category: wagon.category }}>{category}</Link> :
                    value === '' || value === null ? '—' : value}</dd>
                </div>
              ))}
            </dl>
            {wagon.is_example && <p className="wagon-detail-example">Пример из макета</p>}
          </section>
          {description.length > 0 && <section aria-labelledby="wagon-description-title">
            <h2 className="wagon-detail-section-title" id="wagon-description-title">Описание</h2>
            <div className="wagon-detail-description">
              {description.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
            </div>
          </section>}
        </div>
      </div>
      <RelatedWagons wagons={related} label={relatedLabel} />
    </main>
  )
}

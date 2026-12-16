import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { SiteFooter } from '../components/shared/site-footer/site-footer'
import { SiteHeader } from '../components/shared/site-header/site-header'
import { WagonCard } from '../components/wagon-catalog/wagon-card'
import { WagonCategories, WagonFilterSelect, WagonRangeFilter } from '../components/wagon-catalog/wagon-filters'
import { WagonPagination } from '../components/wagon-catalog/wagon-pagination'
import { WagonSearch } from '../components/wagon-catalog/wagon-search'
import { sortWagons, WagonSort, type WagonSortOrder } from '../components/wagon-catalog/wagon-sort'
import { publicWagonAlbumQuery } from '../queries/wagon-album'
import { wagonCatalogQuery } from '../services/wagon-catalog'
import type { WagonRanges } from '../types/wagon-catalog'
import { catalogCategoryLabels, normalizeWagonSearch, wagonMatchesRanges, wagonNumberKeys } from '../utils/wagon-catalog'
import './wagon-catalog-page.css'

const pageSize = 10
const pluralRules = new Intl.PluralRules('ru')
const categoryOrder = ['open-wagon', 'flat-wagon', 'insulated-wagon', 'tank-container', 'hopper', 'dump-wagon', 'tank-wagon', 'covered-wagon']
const emptyRange = [null, null] as const

export function WagonCatalogPage({ initialCategory }: { initialCategory?: string }) {
  const query = useQuery(wagonCatalogQuery)
  const { data: album } = useQuery(publicWagonAlbumQuery)
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(initialCategory ? [initialCategory] : [])
  const [purpose, setPurpose] = useState('')
  const [manufacturer, setManufacturer] = useState('')
  const [ranges, setRanges] = useState<WagonRanges>({})
  const [sort, setSort] = useState<WagonSortOrder>('default')
  const [pagination, setPagination] = useState({ page: 1, through: 1 })
  const [filtersOpen, setFiltersOpen] = useState(false)
  const filtersToggle = useRef<HTMLButtonElement>(null)
  const heading = useRef<HTMLDivElement>(null)
  const results = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const element = heading.current
    const main = element?.parentElement
    if (!element || !main) return

    const measure = () => main.style.setProperty('--catalog-heading-height', `${element.offsetHeight}px`)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const previousTitle = document.title
    document.title = 'Альбом вагонов — Альфа Рэйл Экспорт'
    return () => { document.title = previousTitle }
  }, [])

  const wagons = query.data ?? []
  const categoryLabels = new Map(catalogCategoryLabels)
  for (const { id, label } of album?.categories ?? []) categoryLabels.set(id, label)
  const counts = new Map<string, number>()
  for (const { category } of wagons) counts.set(category, (counts.get(category) ?? 0) + 1)
  const categories = [...new Set([...categoryOrder, ...counts.keys(), ...selected])].map((id) =>
    ({ id, label: categoryLabels.get(id) ?? id, count: counts.get(id) ?? 0 }))
  const purposes = [...new Set(wagons.map((wagon) => wagon.purpose).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ru'))
  const manufacturers = [...new Set(wagons.map((wagon) => wagon.manufacturer).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ru'))
  const searchTerms = normalizeWagonSearch(search).split(/\s+/u).filter(Boolean)

  const filtered = sortWagons(wagons.filter((wagon) => {
    if (selected.length && !selected.includes(wagon.category)) return false
    if (purpose && wagon.purpose !== purpose) return false
    if (manufacturer && wagon.manufacturer !== manufacturer) return false
    if (!wagonMatchesRanges(wagon, ranges)) return false
    const searchable = normalizeWagonSearch([wagon.model, wagon.purpose, wagon.manufacturer, wagon.notes,
      categoryLabels.get(wagon.category)].join(' '))
    return searchTerms.every((term) => searchable.includes(term))
  }), sort)

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize))
  const page = Math.min(pagination.page, pageCount)
  const shownThrough = Math.min(pagination.through, pageCount)
  const visible = filtered.slice((page - 1) * pageSize, shownThrough * pageSize)
  const wagonNoun = { one: 'вагон', few: 'вагона' }[pluralRules.select(filtered.length) as 'one' | 'few'] ?? 'вагонов'
  const hasFilters = Boolean(search || selected.length || purpose || manufacturer ||
    Object.values(ranges).some(([from, to]) => from !== null || to !== null))

  function resetPage() {
    setPagination({ page: 1, through: 1 })
    if (results.current && heading.current &&
      results.current.getBoundingClientRect().top < heading.current.getBoundingClientRect().bottom) {
      results.current.scrollIntoView({ block: 'start' })
    }
  }

  function resetFilters() {
    setSearch('')
    setSelected([])
    setPurpose('')
    setManufacturer('')
    setRanges({})
    resetPage()
  }

  return (
    <div className="wagon-catalog">
      <div className="wagon-catalog-screen">
        <SiteHeader homeAnchors />
        <main className="wagon-catalog-main">
          <div className="wagon-catalog-heading" ref={heading}>
            <div>
              <h1>Альбом вагонов</h1>
              {query.data && <p className="wagon-catalog-count" role="status">{filtered.length} {wagonNoun}</p>}
            </div>
            <div className="wagon-catalog-actions">
              <WagonSort value={sort} onChange={(value) => { setSort(value); resetPage() }} />
              <button type="button" ref={filtersToggle} className="wagon-catalog-filters-toggle"
                aria-expanded={filtersOpen} aria-controls="wagon-catalog-filters"
                onClick={() => {
                  if (!filtersOpen) heading.current?.parentElement?.scrollIntoView({ block: 'start' })
                  setFiltersOpen(!filtersOpen)
                }}>
                {filtersOpen ? 'Скрыть фильтры' : 'Фильтры'}
              </button>
            </div>
          </div>
          <div className="wagon-catalog-layout">
            <aside id="wagon-catalog-filters" className="wagon-catalog-filters" data-open={filtersOpen}
              aria-label="Фильтры каталога" onKeyDown={(event) => {
                const toggle = filtersToggle.current
                if (event.key === 'Escape' && !event.defaultPrevented && filtersOpen && toggle?.getClientRects().length) {
                  setFiltersOpen(false)
                  toggle.focus()
                }
              }}>
              <WagonSearch value={search} onChange={(value) => { setSearch(value); resetPage() }} />
              <WagonCategories categories={categories} selected={selected} onToggle={(id) => {
                setSelected((current) => current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id])
                resetPage()
              }} />
              <WagonFilterSelect label="Назначение" options={purposes} value={purpose}
                onChange={(value) => { setPurpose(value); resetPage() }} />
              <WagonFilterSelect label="Изготовитель" options={manufacturers} value={manufacturer}
                onChange={(value) => { setManufacturer(value); resetPage() }} />
              {wagonNumberKeys.map((field) => (
                <WagonRangeFilter key={field} field={field} wagons={wagons} value={ranges[field] ?? [...emptyRange]}
                  onChange={(value) => { setRanges((current) => ({ ...current, [field]: value })); resetPage() }} />
              ))}
              {hasFilters && <button className="wagon-catalog-reset" type="button" onClick={resetFilters}>Сбросить фильтры</button>}
            </aside>
            <div className="wagon-catalog-results" ref={results} role="region" aria-label="Вагоны" tabIndex={0}>
              {query.isPending && <p role="status">Загружаем вагоны…</p>}
              {query.isError && !query.data && <div>
                <p role="alert">{query.error.message}</p>
                <button className="wagon-catalog-reset" type="button" onClick={() => void query.refetch()}>Повторить</button>
              </div>}
              {query.data && !visible.length && <p>{hasFilters ? 'По вашим параметрам вагоны не найдены.' : 'В каталоге пока нет вагонов.'}</p>}
              <ul className="wagon-catalog-cards" role="list">
                {visible.map((wagon) => <li key={wagon.id}><WagonCard wagon={wagon} /></li>)}
              </ul>
              <WagonPagination pageCount={pageCount} shownThrough={shownThrough} onPage={(value) => {
                setPagination({ page: value, through: value })
                results.current?.focus({ preventScroll: true })
                results.current?.scrollIntoView({ block: 'start' })
              }} onMore={() => setPagination((current) => ({
                ...current,
                through: Math.min(current.through + 1, pageCount),
              }))} />
            </div>
          </div>
        </main>
      </div>
      <SiteFooter homeAnchors />
    </div>
  )
}

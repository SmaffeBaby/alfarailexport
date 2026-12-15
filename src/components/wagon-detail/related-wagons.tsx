import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import arrow from '../../assets/wagon-detail/arrow.svg'
import type { Wagon } from '../../types/wagon-catalog'
import { normalizeWagonSearch } from '../../utils/wagon-catalog'
import { Carousel } from '../home/carousel/carousel'
import { WagonCard } from '../wagon-catalog/wagon-card'
import { WagonSearch } from '../wagon-catalog/wagon-search'
import { WagonDialog } from './wagon-dialog'

export function RelatedWagons({ wagons, label }: { wagons: Wagon[]; label: string }) {
  if (!wagons.length) return null

  return (
    <section className="wagon-related" aria-labelledby="related-wagons-title">
      <Carousel id="related-wagons" title={<>Другие <strong>{label}</strong></>}
        barClassName="wagon-related-bar" trackClassName="wagon-related-track"
        previousLabel="Предыдущий вагон" nextLabel="Следующий вагон" previousIcon={arrow} nextIcon={arrow}>
        {wagons.map((wagon) => <li key={wagon.id}><WagonCard wagon={wagon} related /></li>)}
      </Carousel>
    </section>
  )
}

export function RelatedWagonsButton({ wagons, label }: { wagons: Wagon[]; label: string }) {
  const [open, setOpen] = useState(false)
  if (!wagons.length) return null

  return (
    <>
      <button type="button" className="wagon-related-button" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <span>Другие {label} <strong>{wagons.length}</strong></span>
        <span className="wagon-detail-chevron" aria-hidden="true" />
      </button>
      {open && <RelatedWagonsDialog wagons={wagons} label={label} onDismiss={() => setOpen(false)} />}
    </>
  )
}

function RelatedWagonsDialog({ wagons, label, onDismiss }: {
  wagons: Wagon[]
  label: string
  onDismiss: () => void
}) {
  const [search, setSearch] = useState('')
  const term = normalizeWagonSearch(search)
  const matches = wagons.filter(({ model }) => normalizeWagonSearch(model).includes(term))

  return (
    <WagonDialog className="wagon-related-drawer" label={`Другие ${label}`} onDismiss={onDismiss}>
      <h2>Другие<br />{label} <strong>{wagons.length}</strong></h2>
      <WagonSearch value={search} onChange={setSearch} label="Поиск по модели вагона" />
      <div className="wagon-related-list">
        {matches.length ? <ul role="list">
          {matches.map(({ id, model }) => (
            <li key={id}>
              <Link to="/wagon-album/$wagonId" params={{ wagonId: id }}>
                {model}
                <span className="wagon-detail-chevron" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul> : <p role="status">Вагоны не найдены.</p>}
      </div>
    </WagonDialog>
  )
}

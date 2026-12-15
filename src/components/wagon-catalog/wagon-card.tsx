import { Link } from '@tanstack/react-router'
import type { Wagon } from '../../types/wagon-catalog'
import { wagonPhoto } from '../../utils/wagon-catalog'

export function wagonCardSpecs(wagon: Wagon) {
  const { purpose, capacity, volume, door_width, door_height, body_length, body_width, manufacturer, year, notes } = wagon
  const door = door_width || door_height ? `${door_width ?? '—'}×${door_height ?? '—'}` : null
  return [
    ['Назначение', purpose],
    ['Г/П, тн', capacity],
    ['Объём кузова, м³', volume],
    ['Дверной проём (Ш×В), мм', door],
    ['Длина кузова, мм', body_length],
    ['Ширина кузова, мм', body_width],
    ['Изготовитель', manufacturer],
    ['Год НП', year],
    ['Примечание', [notes, wagon.is_example && 'Пример из макета'].filter(Boolean).join(' · ')],
  ] as const
}

export function WagonCard({ wagon, related = false }: { wagon: Wagon; related?: boolean }) {
  const { model } = wagon
  const photo = wagonPhoto(wagon)
  const Heading = related ? 'h3' : 'h2'

  return (
    <article className="wagon-catalog-card">
      <Link to="/wagon-album/$wagonId" params={{ wagonId: wagon.id }} className="wagon-card-link"
        aria-label={`Вагон ${model} — подробнее`} />
      <div className="wagon-catalog-card-visual">
        {photo ? <img src={photo} alt={`Вагон ${model}`} width={425} height={200} loading="lazy" />
          : <div className="wagon-catalog-card-placeholder">Фото не добавлено</div>}
        <Heading>{model}</Heading>
      </div>
      <dl>
        {wagonCardSpecs(wagon).map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value === '' || value === null ? '—' : value}</dd>
          </div>
        ))}
      </dl>
    </article>
  )
}

import type { Wagon } from '../../types/wagon-catalog'
import { wagonPhoto } from '../../utils/wagon-catalog'

export function WagonCard({ wagon }: { wagon: Wagon }) {
  const { model, purpose, capacity, volume, door_width, door_height, body_length, body_width, manufacturer, year, notes } = wagon
  const photo = wagonPhoto(wagon)
  const door = door_width || door_height ? `${door_width ?? '—'}×${door_height ?? '—'}` : null
  const specs = [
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

  return (
    <article className="wagon-catalog-card">
      <div className="wagon-catalog-card-visual">
        {photo ? <img src={photo} alt={`Вагон ${model}`} width={425} height={200} loading="lazy" />
          : <div className="wagon-catalog-card-placeholder">Фото не добавлено</div>}
        <h2>{model}</h2>
      </div>
      <dl>
        {specs.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value || '—'}</dd>
          </div>
        ))}
      </dl>
    </article>
  )
}

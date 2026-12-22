import { Link } from '@tanstack/react-router'
import type { Wagon } from '../../types/wagon-catalog'
import { hasWagonSpecValue, wagonDoorSpec, wagonPhoto } from '../../utils/wagon-catalog'

export function wagonCardSpecs(wagon: Wagon) {
  const { purpose, capacity, volume, body_length, body_width, manufacturer, year, notes } = wagon
  const remarks = [notes, wagon.is_example ? 'Пример из макета' : ''].filter(hasWagonSpecValue)
  const specs = [
    ['Назначение', purpose],
    ['Г/П, тн', capacity],
    ['Объём кузова, м³', volume],
    wagonDoorSpec(wagon),
    ['Длина кузова, мм', body_length],
    ['Ширина кузова, мм', body_width],
    ['Изготовитель', manufacturer],
    ['Год НП', year],
    ['Примечание', remarks.join(' · ')],
  ] as const
  return specs.filter(([, value]) => hasWagonSpecValue(value))
}

export function WagonCard({ wagon, related = false }: { wagon: Wagon; related?: boolean }) {
  const { model } = wagon
  const photo = wagonPhoto(wagon)
  const specs = wagonCardSpecs(wagon)
  const Heading = related ? 'h3' : 'h2'

  return (
    <article className="wagon-catalog-card">
      <Link to="/wagon-album/$wagonId" params={{ wagonId: wagon.id }} className="wagon-card-link"
        aria-label={`Вагон ${model} — подробнее`} />
      <div className="wagon-catalog-card-visual">
        <div className="wagon-catalog-card-image-frame">
          {photo ? <img src={photo} alt={`${wagon.photo_kind === 'diagram' ? 'Чертёж вагона' : 'Вагон'} ${model}`}
            data-fit={wagon.photo_kind === 'diagram' ? 'contain' : undefined} width={425} height={200} loading="lazy" />
            : <div className="wagon-catalog-card-placeholder">Фото не добавлено</div>}
        </div>
        <Heading>{model}</Heading>
      </div>
      {specs.length > 0 && <dl>
        {specs.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>}
    </article>
  )
}

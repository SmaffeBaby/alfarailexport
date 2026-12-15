import chevron from '../../assets/wagon-catalog/chevron.svg'
import type { Wagon } from '../../types/wagon-catalog'

const options = {
  default: 'По умолчанию',
  'model-asc': 'Модель по возрастанию',
  'model-desc': 'Модель по убыванию',
  capacity: 'Сначала грузоподъёмные',
  year: 'Сначала новые по году НП',
}

export type WagonSortOrder = keyof typeof options
const modelOrder = new Intl.Collator('ru', { numeric: true, sensitivity: 'base' })

export function sortWagons(wagons: Wagon[], order: WagonSortOrder) {
  switch (order) {
    case 'model-asc': return [...wagons].sort((a, b) => modelOrder.compare(a.model, b.model))
    case 'model-desc': return [...wagons].sort((a, b) => modelOrder.compare(b.model, a.model))
    case 'capacity': return [...wagons].sort((a, b) => (b.capacity ?? -1) - (a.capacity ?? -1))
    case 'year': return [...wagons].sort((a, b) => (b.year ?? -1) - (a.year ?? -1))
    default: return wagons
  }
}

export function WagonSort({ value, onChange }: { value: WagonSortOrder; onChange: (value: WagonSortOrder) => void }) {
  return (
    <label className="wagon-catalog-sort">
      <span>Сортировка</span>
      <span className="wagon-catalog-select">
        <select value={value} onChange={(event) => onChange(event.currentTarget.value as WagonSortOrder)}>
          {Object.entries(options).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
        </select>
        <img src={chevron} width={24} height={24} alt="" />
      </span>
    </label>
  )
}

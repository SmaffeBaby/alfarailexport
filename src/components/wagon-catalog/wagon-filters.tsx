import { useId, useRef, useState } from 'react'
import checkmark from '../../assets/wagon-catalog/checked.svg'
import chevron from '../../assets/wagon-catalog/chevron.svg'
import type { Wagon, WagonNumberField, WagonRange } from '../../types/wagon-catalog'
import { normalizeWagonSearch, wagonNumberFields } from '../../utils/wagon-catalog'
import { WagonSearch } from './wagon-search'

export function WagonCategories({ categories, selected, onToggle }: {
  categories: { id: string; label: string; count: number }[]
  selected: string[]
  onToggle: (id: string) => void
}) {
  return (
    <details className="wagon-catalog-categories" open>
      <summary>Категории <img src={chevron} width={24} height={24} alt="" /></summary>
      <div>
        {categories.map(({ id, label, count }) => (
          <label key={id}>
            <input type="checkbox" checked={selected.includes(id)} onChange={() => onToggle(id)} />
            <span className="wagon-catalog-check" aria-hidden="true"><img src={checkmark} width={30} height={30} alt="" /></span>
            <span>{label} ({count})</span>
          </label>
        ))}
      </div>
    </details>
  )
}

export function WagonFilterSelect({ label, options, value, onChange }: {
  label: string
  options: string[]
  value: string
  onChange: (value: string) => void
}) {
  const [search, setSearch] = useState('')
  const details = useRef<HTMLDetailsElement>(null)
  const summary = useRef<HTMLElement>(null)
  const heading = useId()
  const filtered = options.filter((option) => normalizeWagonSearch(option).includes(normalizeWagonSearch(search)))

  function close() {
    if (details.current?.open) {
      details.current.open = false
      setSearch('')
    }
  }

  return (
    <div className="wagon-catalog-filter">
      <h2 id={heading}>{label}</h2>
      <details className="wagon-catalog-picker" ref={details}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) close()
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && event.currentTarget.open) {
            event.preventDefault()
            close()
            summary.current?.focus()
          }
        }}>
        <summary ref={summary} aria-describedby={heading}>{value || 'Все'} <img src={chevron} width={24} height={24} alt="" /></summary>
        <div className="wagon-catalog-picker-menu">
          <WagonSearch value={search} onChange={setSearch} label={`Поиск: ${label}`} />
          <div className="wagon-catalog-picker-options">
            {['', ...filtered].map((option) => (
              <button type="button" key={option} aria-pressed={option === value} onClick={() => {
                onChange(option)
                close()
                summary.current?.focus()
              }}>{option || 'Все'}</button>
            ))}
          </div>
        </div>
      </details>
    </div>
  )
}

export function WagonRangeFilter({ field, wagons, value, onChange }: {
  field: WagonNumberField
  wagons: Wagon[]
  value: WagonRange
  onChange: (value: WagonRange) => void
}) {
  const { label, step, min: inputMin } = wagonNumberFields[field]
  const values = wagons.flatMap((wagon) => wagon[field] ?? [])
  const [lower, upper] = value
  const min = Math.min(inputMin, ...values, lower ?? Infinity, upper ?? Infinity)
  const max = Math.max(min + step, ...values, lower ?? -Infinity, upper ?? -Infinity)
  const currentMin = Math.min(lower ?? min, upper ?? max)
  const currentMax = Math.max(upper ?? max, currentMin)
  const start = (currentMin - min) / (max - min) * 100
  const end = (currentMax - min) / (max - min) * 100

  return (
    <fieldset className="wagon-catalog-filter wagon-catalog-range">
      <legend>{label}</legend>
      <div className="wagon-catalog-range-sliders">
        <div className="wagon-catalog-range-track" style={{
          background: `linear-gradient(to right, #d0d0db ${start}%, #ec2227 ${start}% ${end}%, #d0d0db ${end}%)`,
        }} />
        <input type="range" min={min} max={max} step={step} value={currentMin} disabled={!values.length}
          aria-label={`${label}: нижняя граница ползунка`}
          onChange={(event) => onChange([Math.min(event.currentTarget.valueAsNumber, currentMax), upper])} />
        <input type="range" min={min} max={max} step={step} value={currentMax} disabled={!values.length}
          aria-label={`${label}: верхняя граница ползунка`}
          onChange={(event) => onChange([lower, Math.max(event.currentTarget.valueAsNumber, currentMin)])} />
      </div>
      <div className="wagon-catalog-range-inputs">
        <input type="number" step={step} value={lower ?? ''} placeholder={values.length ? String(min) : 'От'}
          aria-label={`${label}: от`} onChange={(event) => onChange([event.currentTarget.value === '' ? null : event.currentTarget.valueAsNumber, upper])} />
        <input type="number" step={step} value={upper ?? ''} placeholder={values.length ? String(max) : 'До'}
          aria-label={`${label}: до`} onChange={(event) => onChange([lower, event.currentTarget.value === '' ? null : event.currentTarget.valueAsNumber])} />
      </div>
    </fieldset>
  )
}

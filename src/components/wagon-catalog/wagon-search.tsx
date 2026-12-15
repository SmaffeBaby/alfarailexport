import searchIcon from '../../assets/wagon-catalog/search.svg'

export function WagonSearch({ value, onChange, label = 'Поиск по альбому' }: {
  value: string
  onChange: (value: string) => void
  label?: string
}) {
  return (
    <label className="wagon-catalog-search">
      <span className="sr-only">{label}</span>
      <input type="search" value={value} onChange={(event) => onChange(event.currentTarget.value)}
        placeholder="Поиск" />
      <img src={searchIcon} width={24} height={24} alt="" />
    </label>
  )
}

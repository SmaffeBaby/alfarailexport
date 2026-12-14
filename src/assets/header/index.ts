import type { HeaderImageField } from '../../types/header'
import logo from './logo.svg?no-inline'
import search from './search.svg?no-inline'
import chevron from './chevron.svg?no-inline'

type HeaderImage = { id: HeaderImageField; label: string; src: string; width: number; height: number }

export const headerImages = [
  { id: 'logoSvg', label: 'Логотип', src: logo, width: 208, height: 100 },
  { id: 'searchSvg', label: 'Иконка поиска', src: search, width: 24, height: 24 },
  { id: 'chevronSvg', label: 'Стрелка пункта «О компании»', src: chevron, width: 4, height: 3 },
] as const satisfies readonly HeaderImage[]

export function headerImageSrc(image: HeaderImage, source: string) {
  // SVGs are loaded only as images, where the browser disables scripts and external resources.
  return source ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(source)}` : image.src
}

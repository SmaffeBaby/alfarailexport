import { homeGraphics, serviceIcons, type HomeGraphic } from '../assets/home'
import type { HomeFeatureSettings, HomeService } from '../types/home-feature'
import { isHeaderLink, isSvgSource } from './header-settings'

const defaultServices: [HomeService['artwork'], string][] = [
  ['wagon', 'Перевозка грузов\nв крытых вагонах'],
  ['truck', 'Перевозка грузов автотранспортом'],
  ['calculator', 'Расчет железнодорожных тарифов'],
  ['payment', 'Оплата провозных платежей'],
  ['tracking', 'Отслеживание вагонов и контейнеров'],
  ['storage', 'Хранение, складирование грузов'],
  ['documents', 'Оформление документации'],
  ['transfer', 'Перевалка грузов'],
]

export const defaultHomeFeature: HomeFeatureSettings = {
  titleLines: [
    { id: 'title-1', text: 'Организатор перевозок' },
    { id: 'title-2', text: 'грузов железнодорожным' },
    { id: 'title-3', text: 'транспортом' },
  ],
  actions: [
    { id: 'quote', label: 'Рассчитать стоимость', href: '#request' },
    { id: 'services', label: 'Наши услуги', href: '#services' },
  ],
  servicesTitle: 'Наши услуги',
  services: defaultServices.map(([artwork, label]) => ({ id: artwork, artwork, label, href: '', iconSvg: '' })),
  metrics: [
    { id: 'metric-1', value: '3000+', label: 'Счастливых клиентов' },
    { id: 'metric-2', value: '100%', label: 'Успешных перевозок' },
    { id: 'metric-3', value: '50+', label: 'Штат сотрудников' },
    { id: 'metric-4', value: '2011', label: 'Год основания' },
  ],
  graphics: {},
}

function object(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}
}

function text(value: unknown, limit: number, fallback = '') {
  const clean = typeof value === 'string' ? value.trim() : ''
  return clean && clean.length <= limit ? clean : fallback
}

function href(value: unknown, fallback = '') {
  const clean = text(value, 2048)
  return isHeaderLink(clean) ? clean : fallback
}

function svg(value: unknown) {
  const clean = typeof value === 'string' ? value.trim() : ''
  return clean && isSvgSource(clean) ? clean : ''
}

function readRows<T extends object>(
  rows: unknown[],
  prefix: string,
  read: (row: Record<string, unknown>, index: number) => T | undefined,
): (T & { id: string })[] {
  const ids = new Set<string>()
  return rows.flatMap((item, index) => {
    const row = object(item)
    const id = text(row.id, 80, `${prefix}-${index + 1}`)
    const normalized = read(row, index)
    if (!normalized || ids.has(id)) return []
    ids.add(id)
    return [{ ...normalized, id }]
  })
}

export function readHomeFeature(value: unknown): HomeFeatureSettings {
  const data = object(value)
  const graphics = object(data.graphics)
  const defaults = defaultHomeFeature
  const serviceIds = new Set<string>()
  const services = Array.isArray(data.services) ? data.services.flatMap((item): HomeService[] => {
    const row = object(item)
    const id = text(row.id, 80)
    const label = text(row.label, 160)
    if (!id || !label || serviceIds.has(id)) return []
    serviceIds.add(id)
    const artwork = typeof row.artwork === 'string' && Object.hasOwn(serviceIcons, row.artwork)
      ? row.artwork as HomeService['artwork'] : ''
    return [{ id, label, artwork, href: href(row.href), iconSvg: svg(row.iconSvg) }]
  }) : defaults.services
  const legacyTitle = text(data.title, 280)
  const titleRows = Array.isArray(data.titleLines) ? data.titleLines
    : legacyTitle ? legacyTitle.split(/\r?\n/u).map((text) => ({ text }))
      : defaults.titleLines
  const titleLines = readRows(titleRows, 'title', (row) => ({ text: text(row.text, 280) }))
  const actions = Array.isArray(data.actions)
    ? readRows(data.actions, 'action', (row) => {
      const label = text(row.label, 80)
      const address = href(row.href)
      return label && address ? { label, href: address } : undefined
    })
    : defaults.actions.map((fallback, index) => {
      const row = object(index === 0 ? data.quote : data.servicesAction)
      return { id: fallback.id, label: text(row.label, 80, fallback.label), href: href(row.href, fallback.href) }
    })
  const metrics = Array.isArray(data.metrics) ? readRows(data.metrics, 'metric', (row, index) => {
    const fallback = !row.id ? defaults.metrics[index] : undefined
    const value = text(row.value, 16, fallback?.value)
    const label = text(row.label, 100, fallback?.label)
    return value && label ? { value, label } : undefined
  }) : defaults.metrics

  return {
    titleLines,
    actions,
    servicesTitle: text(data.servicesTitle, 100, defaults.servicesTitle),
    services,
    metrics,
    graphics: Object.fromEntries((Object.keys(homeGraphics) as HomeGraphic[])
      .map((key) => [key, svg(graphics[key])]).filter(([, value]) => value)),
  }
}

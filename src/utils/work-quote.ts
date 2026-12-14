import type { QuoteRecord, QuoteSettings, WorkType, WorkTypesRecord } from '../types/work-quote'

export const workTypeLimit = 40
export const workTitleLimit = 100
export const workDescriptionLimit = 4000
export const quoteContactLimit = 254
export const quoteCommentLimit = 2000

export const defaultWorkTypes: WorkTypesRecord = {
  revision: 0,
  title: 'Типы работ',
  items: [
    {
      slug: 'predostavlenie-sostava',
      title: 'Предоставление состава',
      description: 'Подберём подвижной состав под ваш груз и маршрут перевозки. Для расчёта укажите, какой груз нужно перевезти, объём, станции отправления и назначения и планируемые сроки.',
    },
    {
      slug: 'oplata-platezhey',
      title: 'Оплата платежей',
      description: 'Поможем рассчитать и оплатить железнодорожные провозные платежи. Укажите маршрут, вид груза и тип вагона, чтобы мы могли уточнить условия перевозки.',
    },
    {
      slug: 'usluga-gruzootpravitelya',
      title: 'Услуга грузоотправителя',
      description: 'Поможем организовать отправку груза по железной дороге и подготовить перевозочные документы. Сообщите станцию отправления, вид груза и желаемую дату отправки.',
    },
    {
      slug: 'usluga-gruzopoluchatelya',
      title: 'Услуга грузополучателя',
      description: 'Поможем организовать приём груза на станции назначения и оформить документы. Для уточнения условий укажите станцию назначения и сведения о грузе.',
    },
  ],
}

export const quoteFields = {
  title: { label: 'Первая строка заголовка', limit: 80 },
  accent: { label: 'Выделенный текст заголовка', limit: 120 },
  description: { label: 'Описание', limit: 600 },
  contactLabel: { label: 'Подсказка для контакта', limit: 80 },
  commentLabel: { label: 'Подсказка для комментария', limit: 80 },
  submitLabel: { label: 'Текст кнопки', limit: 80 },
} as const

export const quoteFieldNames = Object.keys(quoteFields) as (keyof QuoteSettings)[]

export const defaultQuote: QuoteRecord = {
  revision: 0,
  settings: {
    title: 'Нужен расчет',
    accent: 'стоимости\nперевозки?',
    description: 'Оставьте заявку, и наши специалисты подготовят коммерческое предложение в течение 24 часов.',
    contactLabel: 'Email или телефон',
    commentLabel: 'Комментарий',
    submitLabel: 'Получить расчет',
  },
}

function readText(value: unknown, limit: number, fallback: string, optional = false) {
  if (typeof value !== 'string') return fallback
  const clean = value.trim()
  return clean.length <= limit && (clean || optional) ? clean : fallback
}

export function readWorkTypes(data: { revision: number; title: unknown; items: unknown }): WorkTypesRecord {
  const items = new Map<string, WorkType>()
  const rows: unknown[] = Array.isArray(data.items) ? data.items : defaultWorkTypes.items
  for (const value of rows.slice(0, workTypeLimit)) {
    if (!value || typeof value !== 'object') continue
    const { slug, title, description } = value as Record<string, unknown>
    if (typeof slug !== 'string' || slug.length > 80 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(slug) || items.has(slug)) continue

    const fallback = defaultWorkTypes.items.find((item) => item.slug === slug)
    const name = readText(title, workTitleLimit, fallback?.title ?? '')
    const text = readText(description, workDescriptionLimit, fallback?.description ?? '')
    if (name && text) items.set(slug, { slug, title: name, description: text })
  }
  return {
    revision: data.revision,
    title: readText(data.title, workTitleLimit, defaultWorkTypes.title),
    items: [...items.values()],
  }
}

export function readQuoteSettings(value: unknown): QuoteSettings {
  const saved = value && typeof value === 'object' ? value as Record<string, unknown> : {}
  return Object.fromEntries(quoteFieldNames.map((field) => [
    field, readText(saved[field], quoteFields[field].limit, defaultQuote.settings[field], field === 'accent'),
  ])) as QuoteSettings
}

export function isQuoteContact(value: string) {
  if (value.length > quoteContactLimit) return false
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(value)) return true
  return /^\+?[\d\s().-]+$/u.test(value) && /^\d{7,15}$/u.test(value.replace(/\D/g, ''))
}

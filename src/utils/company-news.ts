import { headerLinkMaxLength, isHeaderLink } from './header-settings'

export const companyFields = {
  title: { label: 'Первая часть заголовка', limit: 80, multiline: false },
  accent: { label: 'Выделенная часть заголовка', limit: 120, multiline: false },
  lead: { label: 'Краткое описание', limit: 300, multiline: true },
  description: { label: 'Основной текст', limit: 2000, multiline: true },
  services: { label: 'Текст об услугах', limit: 1500, multiline: true },
  buttonLabel: { label: 'Текст кнопки', limit: 80, multiline: false },
  buttonHref: { label: 'Ссылка кнопки', limit: headerLinkMaxLength, multiline: false },
} as const

type CompanySettings = Record<keyof typeof companyFields, string>
export type CompanyRecord = { revision: number; settings: CompanySettings }
export type NewsItem = { id: string; title: string; summary: string; date: string; href: string }
export type NewsRecord = { revision: number; title: string; items: NewsItem[] }

export const companyFieldNames = Object.keys(companyFields) as (keyof CompanySettings)[]
export const newsItemLimit = 40
export const newsTitleLimit = 180
export const newsSummaryLimit = 600

export const defaultCompany: CompanyRecord = {
  revision: 0,
  settings: {
    title: 'Компания',
    accent: '«Альфа Рэйл Экспорт»',
    lead: 'Один из крупнейших частных операторов грузовых железнодорожных перевозок России',
    description: 'Перевозка грузов железнодорожным транспортом — во внутрироссийском и международном сообщении по всей сети железных дорог с шириной колеи 1520 мм: в России, странах СНГ, Балтии, Грузии, Туркменистане, а также в/из Польши, Китая, КНДР, Монголии, Афганистана, Ирана.\n\nУже более 15 лет мы являемся надежным партнером крупнейших грузоотправителей и предоставляем услуги полного цикла: подачу вагонов под погрузку, оплату провозных платежей, оформление всей документации, организацию работы по хранению и складированию грузов.',
    services: 'Оказываем услуги по перевозке грузов железнодорожным транспортом непрофессиональным участникам: терминальная обработка, погрузочно-разгрузочные работы, выполнение функций грузоотправителя с оформлением всей документации.',
    buttonLabel: 'О компании',
    buttonHref: '#company-details',
  },
}

export const defaultNews: NewsRecord = {
  revision: 0,
  title: 'Новости',
  items: [
    {
      id: 'container-dvzd',
      title: 'Двукратный рост контейнерных отправок в полувагонах на ДВЖД',
      summary: 'На Дальневосточной железной дороге зафиксирован значительный рост отправок контейнеров в полувагонах. Погрузка таких грузов…',
      date: '2026-06-04',
      href: '',
    },
    {
      id: 'rzd-crisis',
      title: 'Кризис в РЖД: на грани системного сбоя',
      summary: 'Корни кризиса: от внутренних ошибок до внешних вызовов. Проблемы РЖД носят системный характер и…',
      date: '2025-09-05',
      href: '',
    },
    {
      id: 'plastic-sleepers',
      title: 'Когда шпалы станут пластиковыми: экологичное будущее железных дорог и путь к устойчивой инфраструктуре',
      summary: 'Российская железнодорожная сеть — одна из крупнейших в мире. Её общая протяжённость превышает 80…',
      date: '2025-08-05',
      href: '',
    },
    {
      id: 'composite-rails',
      title: 'Россия запускает эру композитных рельсов: БАМ стал полигоном будущего',
      summary: 'В 2024 году российская железнодорожная отрасль пережила один из самых значимых прорывов за последние…',
      date: '2025-08-05',
      href: '',
    },
  ],
}

function readText(value: unknown, limit: number, fallback = '') {
  if (typeof value !== 'string') return fallback
  const text = value.trim()
  return text && text.length <= limit ? text : fallback
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}
}

export function readCompanySettings(value: unknown): CompanySettings {
  const saved = record(value)
  const settings = { ...defaultCompany.settings }
  for (const field of companyFieldNames) {
    if (field === 'accent' && saved.accent === '') settings.accent = ''
    else settings[field] = readText(saved[field], companyFields[field].limit, settings[field])
  }
  if (!isHeaderLink(settings.buttonHref)) settings.buttonHref = defaultCompany.settings.buttonHref
  return settings
}

export function isNewsDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/u.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

export function readNewsSettings(value: unknown): Omit<NewsRecord, 'revision'> {
  const saved = record(value)
  const rows: unknown[] = Array.isArray(saved.items) ? saved.items : defaultNews.items
  const items = new Map<string, NewsItem>()
  for (const value of rows.slice(0, newsItemLimit)) {
    const row = record(value)
    const id = readText(row.id, 80)
    const title = readText(row.title, newsTitleLimit)
    const summary = readText(row.summary, newsSummaryLimit)
    const href = readText(row.href, headerLinkMaxLength)
    if (!id || !title || !summary || !isNewsDate(row.date) || items.has(id)) continue
    items.set(id, { id, title, summary, date: row.date, href: isHeaderLink(href) ? href : '' })
  }
  return { title: readText(saved.title, 80, defaultNews.title), items: [...items.values()] }
}

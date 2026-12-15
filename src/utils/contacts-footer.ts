import { defaultHomeFeature } from './home-feature'
import { headerLabelMaxLength, headerLinkMaxLength, isHeaderLink, isSvgSource } from './header-settings'

export const contactFields = {
  title: { label: 'Заголовок блока', limit: 80, type: 'text' },
  address: { label: 'Адрес', limit: 300, type: 'text' },
  email: { label: 'Электронная почта', limit: 254, type: 'email' },
  mapLink: { label: 'Ссылка на адрес в Яндекс Картах', limit: headerLinkMaxLength, type: 'url' },
  mapWidget: { label: 'Адрес виджета Яндекс Карт', limit: headerLinkMaxLength, type: 'url' },
} as const

type ContactSettings = Record<keyof typeof contactFields, string>
export type ContactsRecord = { revision: number; settings: ContactSettings }

export const footerFields = {
  logoLabel: { label: 'Описание логотипа', limit: headerLabelMaxLength },
  logoHref: { label: 'Ссылка логотипа', limit: headerLinkMaxLength },
  copyright: { label: 'Текст об авторских правах', limit: 220 },
  credit: { label: 'Текст о разработчике', limit: 100 },
  developer: { label: 'Название разработчика', limit: 100 },
  developerHref: { label: 'Ссылка разработчика', limit: headerLinkMaxLength },
} as const

export const footerLinkGroups = { services: 'Услуги', navigation: 'Разделы сайта', legal: 'Правовые документы' } as const
type FooterLinkGroup = keyof typeof footerLinkGroups
export type FooterLink = { id: string; label: string; href: string }
export type FooterSettings = Record<keyof typeof footerFields, string> & Record<FooterLinkGroup, FooterLink[]> & { logoSvg: string }
export type FooterRecord = { revision: number; settings: FooterSettings }

export const contactFieldNames = Object.keys(contactFields) as (keyof ContactSettings)[]
export const footerFieldNames = Object.keys(footerFields) as (keyof typeof footerFields)[]
export const footerGroupNames = Object.keys(footerLinkGroups) as FooterLinkGroup[]
export const footerLinkLimit = 24

export const defaultContacts: ContactsRecord = {
  revision: 0,
  settings: {
    title: 'Контакты',
    address: '197341, г. Санкт-Петербург, ул. Афонская, д. 2',
    email: 'zdotdel@alfarail.ru',
    mapLink: 'https://yandex.ru/maps/2/saint-petersburg/house/afonskaya_ulitsa_2/Z0kYdQdjQEcGQFhqfXxwdn9gZw==/?ll=30.305712%2C60.017557&utm_medium=mapframe&utm_source=maps&z=15.75',
    mapWidget: 'https://yandex.ru/map-widget/v1/?ll=30.305712%2C60.017557&mode=whatshere&whatshere%5Bpoint%5D=30.303921%2C60.017333&whatshere%5Bzoom%5D=17&z=15.75',
  },
}

export const defaultFooter: FooterRecord = {
  revision: 0,
  settings: {
    logoSvg: '',
    logoLabel: '',
    logoHref: '',
    copyright: `© ${new Date().getFullYear()} Альфа Рэйл Экспорт. Все права защищены.`,
    credit: 'Разработано в',
    developer: 'Light',
    developerHref: '',
    services: defaultHomeFeature.services.map(({ id, label, href }) => ({ id, label: label.replaceAll('\n', ' '), href: href || '#services' })),
    navigation: [
      { id: 'catalog', label: 'Альбом вагонов', href: '#catalog' },
      { id: 'company', label: 'О компании', href: '#company' },
      { id: 'news', label: 'Новости', href: '#news' },
      { id: 'documents', label: 'Нормативные документы', href: '' },
      { id: 'vacancies', label: 'Вакансии', href: '' },
      { id: 'partners', label: 'Партнеры', href: '' },
      { id: 'reference', label: 'Справочная информация', href: '' },
      { id: 'contacts', label: 'Контакты', href: '#contacts' },
    ],
    legal: [
      { id: 'privacy', label: 'Политика конфиденциальности', href: '' },
      { id: 'agreement', label: 'Пользовательское соглашение', href: '' },
    ],
  },
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}
}

function readText(value: unknown, limit: number, fallback = '') {
  if (typeof value !== 'string') return fallback
  const text = value.trim()
  return text.length <= limit ? text : fallback
}

export function isContactEmail(value: string) {
  return value.length <= contactFields.email.limit && /^[^\s@?&#:]+@[^\s@?&#:]+\.[^\s@?&#:]+$/u.test(value)
}

export function isContactPhone(value: string) {
  return /^\+?[\d\s().-]+$/u.test(value) && /^\d{7,15}$/u.test(value.replace(/\D/g, ''))
}

export function isYandexMapUrl(value: string, widget = false) {
  if (!isHeaderLink(value) || !value.startsWith('https://') || !URL.canParse(value)) return false
  const url = new URL(value)
  if (!['yandex.ru', 'yandex.com'].includes(url.hostname) || url.username || url.password || url.port) return false
  return widget ? url.pathname.startsWith('/map-widget/') : url.pathname.startsWith('/maps/')
}

export function readContactsSettings(value: unknown): ContactSettings {
  const raw = asRecord(value)
  const defaults = defaultContacts.settings
  const settings = { ...defaults }
  for (const field of contactFieldNames) settings[field] = readText(raw[field], contactFields[field].limit) || defaults[field]
  if (!isContactEmail(settings.email)) settings.email = defaults.email
  if (!isYandexMapUrl(settings.mapLink)) settings.mapLink = defaults.mapLink
  if (!isYandexMapUrl(settings.mapWidget, true)) settings.mapWidget = defaults.mapWidget
  return settings
}

function readFooterLinks(value: unknown, fallback: FooterLink[]) {
  if (!Array.isArray(value)) return fallback
  const links = new Map<string, FooterLink>()
  for (const item of value.slice(0, footerLinkLimit)) {
    const raw = asRecord(item)
    const id = readText(raw.id, 80)
    const label = readText(raw.label, headerLabelMaxLength)
    const href = readText(raw.href, headerLinkMaxLength)
    if (id && label && !links.has(id)) links.set(id, { id, label, href: isHeaderLink(href) ? href : '' })
  }
  return [...links.values()]
}

export function readFooterSettings(value: unknown): FooterSettings {
  const raw = asRecord(value)
  const defaults = defaultFooter.settings
  const settings = { ...defaults }
  for (const field of footerFieldNames) settings[field] = readText(raw[field], footerFields[field].limit, defaults[field])
  for (const group of footerGroupNames) settings[group] = readFooterLinks(raw[group], defaults[group])
  for (const field of ['logoHref', 'developerHref'] as const) if (!isHeaderLink(settings[field])) settings[field] = ''
  settings.logoSvg = typeof raw.logoSvg === 'string' && isSvgSource(raw.logoSvg) ? raw.logoSvg : ''
  return settings
}

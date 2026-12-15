import { headerImages } from '../assets/header'
import { isStoredImage } from '../services/site-image-storage'
import type { HeaderLink, HeaderSettings, HeaderTextSettings } from '../types/header'

export const headerFields = [
  { id: 'logoLabel', label: 'Описание логотипа', value: 'Альфа Рэйл Экспорт' },
  { id: 'logoHref', label: 'Ссылка логотипа', value: '/', link: true },
  { id: 'searchLabel', label: 'Название кнопки поиска', value: 'Поиск по меню' },
  { id: 'servicesLabel', label: 'Название пункта «Услуги»', value: 'Услуги' },
  { id: 'servicesHref', label: 'Ссылка пункта «Услуги»', value: '#services', link: true },
  { id: 'catalogLabel', label: 'Название пункта «Альбом вагонов»', value: 'Альбом вагонов' },
  { id: 'catalogHref', label: 'Ссылка пункта «Альбом вагонов»', value: '#catalog', link: true },
  { id: 'companyLabel', label: 'Название пункта «О компании»', value: 'О компании' },
  { id: 'companyHref', label: 'Ссылка пункта «О компании»', value: '#company', link: true },
  { id: 'contactsLabel', label: 'Название пункта «Контакты»', value: 'Контакты' },
  { id: 'contactsHref', label: 'Ссылка пункта «Контакты»', value: '#contacts', link: true },
  { id: 'phone', label: 'Телефон', value: '+7 (812) 331-90-93' },
  { id: 'requestLabel', label: 'Текст кнопки заявки', value: 'Оставить заявку' },
  { id: 'requestHref', label: 'Ссылка кнопки заявки', value: '#request', link: true },
] as const

export const svgMaxBytes = 64 * 1024
export const headerLabelMaxLength = 160
export const headerLinkMaxLength = 2048

export function headerPhoneHref(phone: string) {
  return 'tel:' + phone.replace(/[^+\d]/g, '')
}

export function isHeaderLink(value: string) {
  if (value.length > headerLinkMaxLength) return false
  if (/[\s\\\x00-\x1f\x7f]/u.test(value)) return false
  if (/^(\/(?!\/)|#[\w-])/u.test(value)) return true
  if (/^tel:\+?[\d()-]+$/iu.test(value)) return true
  return /^https?:\/\/[^/]+/iu.test(value) && URL.canParse(value)
}

function readAdditionalLinks(raw: unknown): HeaderLink[] {
  if (!Array.isArray(raw)) return []
  const links: HeaderLink[] = []
  const ids = new Set<string>()

  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue
    const { id, label, href } = entry as Record<string, unknown>
    if (typeof id !== 'string' || !/^[\da-f-]{36}$/iu.test(id) || ids.has(id)) continue
    if (typeof label !== 'string' || typeof href !== 'string') continue
    const title = label.trim()
    const address = href.trim()
    if (!title || title.length > headerLabelMaxLength || !isHeaderLink(address)) continue
    ids.add(id)
    links.push({ id, label: title, href: address })
  }
  return links
}

export function isSvg(source: string) {
  if (new TextEncoder().encode(source).length > svgMaxBytes || /<!DOCTYPE/iu.test(source)) return false
  const document = new DOMParser().parseFromString(source, 'image/svg+xml')
  return document.documentElement.localName === 'svg'
    && document.documentElement.namespaceURI === 'http://www.w3.org/2000/svg'
    && !document.getElementsByTagName('parsererror').length
}

export function isSvgSource(source: string) {
  return isStoredImage(source) && source.endsWith('.svg') || isSvg(source)
}

export function readHeaderSettings(raw: unknown) {
  const values = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {}
  const settings = {} as HeaderTextSettings

  for (const field of headerFields) {
    const stored = values[field.id]
    const value = typeof stored === 'string' ? stored.trim() : ''
    settings[field.id] = value && value.length <= headerLinkMaxLength && (!('link' in field) || isHeaderLink(value))
      && (field.id !== 'phone' || /\d/u.test(value)) ? value : field.value
  }
  for (const image of headerImages) {
    const value = values[image.id]
    settings[image.id] = typeof value === 'string' && value && isSvgSource(value) ? value : ''
  }

  return { ...settings, additionalLinks: readAdditionalLinks(values.additionalLinks) }
}

export const defaultHeader = readHeaderSettings({})


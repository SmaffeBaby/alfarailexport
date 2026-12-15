import { supabase, supabaseUrl } from './supabase'

const bucket = 'site-images'
const components = ['site-header', 'home-feature', 'home-services', 'wagon-album', 'wagon-category-grid', 'home-geography', 'site-footer'] as const
type Component = typeof components[number]
const pathPattern = new RegExp(`^(?:${components.join('|')})/[a-z0-9][a-z0-9-]{0,79}-[a-f0-9]{64}\\.(svg|webp)$`, 'u')
export const webpPrefix = 'data:image/webp;base64,'

export function isStoredImage(value: string) {
  return pathPattern.test(value)
}

export function storedImageUrl(path: string) {
  return `${supabaseUrl.replace(/\/$/u, '')}/storage/v1/object/public/${bucket}/${path}`
}

export function rasterImageSrc(source: string) {
  return isStoredImage(source) ? storedImageUrl(source) : source
}

export async function storeSiteImage(component: Component, name: string, source: string) {
  if (!source || isStoredImage(source)) return source
  if (!supabase) throw new Error('Подключение к Supabase не настроено.')

  const isWebp = source.startsWith(webpPrefix)
  const contentType = isWebp ? 'image/webp' : 'image/svg+xml'
  const bytes = isWebp
    ? Uint8Array.from(atob(source.slice(webpPrefix.length)), (character) => character.charCodeAt(0))
    : new TextEncoder().encode(source)
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
  const version = Array.from(hash, (byte) => byte.toString(16).padStart(2, '0')).join('')
  const filename = name.replace(/([a-z])([A-Z])/gu, '$1-$2').toLowerCase()
    .replace(/[^a-z0-9]+/gu, '-').replace(/^-|-$/gu, '').slice(0, 80) || 'image'
  const path = `${component}/${filename}-${version}.${isWebp ? 'webp' : 'svg'}`
  const { error } = await supabase.storage.from(bucket).upload(path, bytes, {
    cacheControl: '31536000',
    contentType,
    upsert: false,
  })
  if (error && error.status !== 409 && error.statusCode !== '409' && error.statusCode !== 'ResourceAlreadyExists') {
    throw new Error('Не удалось сохранить изображение в Supabase Storage.')
  }
  return path
}

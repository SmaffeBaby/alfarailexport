import { isStoredImage, storedImageUrl } from '../services/site-image-storage'

export function graphicSource(source: string, fallback = '') {
  if (isStoredImage(source)) return storedImageUrl(source)
  return source ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(source)}` : fallback
}

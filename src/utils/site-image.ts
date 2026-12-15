import { isStoredImage } from '../services/site-image-storage'

export const siteImageAccept = 'image/jpeg,image/png,image/webp'

export function readSiteImage(value: unknown) {
  return typeof value === 'string' && (isStoredImage(value) && value.endsWith('.webp')
    || value.length <= 800_000 && /^data:image\/webp;base64,[A-Za-z0-9+/]+={0,2}$/u.test(value)) ? value : ''
}

export async function prepareSiteImage(file: File) {
  if (!siteImageAccept.split(',').includes(file.type) || file.size > 12 * 1024 * 1024) {
    throw new Error('Выберите фото JPG, PNG или WebP размером до 12 МБ.')
  }

  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('Файл не удалось открыть как изображение.')
  })
  try {
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Не удалось подготовить фотографию.')
    for (const maxSide of [1600, 1200, 900]) {
      const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
      canvas.width = Math.max(1, Math.round(bitmap.width * scale))
      canvas.height = Math.max(1, Math.round(bitmap.height * scale))
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
      const photo = readSiteImage(canvas.toDataURL('image/webp', 0.84))
      if (photo) return photo
    }
    throw new Error('Фото не удалось сжать для загрузки. Выберите изображение меньшего размера.')
  } finally {
    bitmap.close()
  }
}

import { useLayoutEffect, useRef, useState } from 'react'
import galleryArrow from '../../assets/wagon-detail/gallery-arrow.svg'
import type { WagonImage } from '../../utils/wagon-detail'
import { Carousel } from '../home/carousel/carousel'
import { WagonDialog } from './wagon-dialog'

export function WagonGallery({ images }: { images: WagonImage[] }) {
  const [preview, setPreview] = useState<WagonImage | null>(null)
  const railRef = useRef<HTMLDivElement>(null)
  const galleryRef = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    const rail = railRef.current
    const gallery = galleryRef.current
    if (!rail || !gallery) return

    // Reserve room for the gallery while its sticky wrapper has zero height.
    const measure = () => {
      rail.style.setProperty('--wagon-gallery-height', `${Math.ceil(gallery.getBoundingClientRect().height)}px`)
    }
    const observer = new ResizeObserver(measure)
    measure()
    observer.observe(gallery)
    return () => observer.disconnect()
  }, [])

  return (
    <div className="wagon-gallery-column" ref={railRef}>
      <div className="wagon-gallery-pin">
        <section ref={galleryRef} className="wagon-detail-gallery" aria-label="Галерея вагона">
          {images.length ? <Carousel id="wagon-photos" title="Изображения вагона"
            barClassName="wagon-gallery-controls" trackClassName="wagon-gallery-track"
            previousLabel="Предыдущее изображение" nextLabel="Следующее изображение"
            previousIcon={galleryArrow} nextIcon={galleryArrow} thumbnails={images}>
            {images.map((image, index) => (
              <li key={image.src}>
                <button type="button" className="wagon-gallery-image" aria-label={`Увеличить. ${image.label}`}
                  onClick={() => setPreview(image)}>
                  <img src={image.src} alt={image.label} data-fit={image.fit} width={745} height={675}
                    loading={index === 0 ? 'eager' : 'lazy'} />
                </button>
              </li>
            ))}
          </Carousel> : <div className="wagon-gallery-placeholder">Фото не добавлено</div>}
        </section>
      </div>
      {preview && <WagonDialog className="wagon-photo-dialog" label={preview.label} onDismiss={() => setPreview(null)}>
        <img src={preview.src} alt={preview.label} data-fit={preview.fit} />
      </WagonDialog>}
    </div>
  )
}

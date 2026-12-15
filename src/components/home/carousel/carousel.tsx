import { Children, useEffect, useRef, useState, type ReactNode } from 'react'
import { homeGraphics } from '../../../assets/home'
import { carouselStep, useCarouselDrag } from '../../../composables/use-carousel-drag'
import './carousel.css'

export function Carousel({ id, title, barClassName, trackClassName, previousLabel, nextLabel,
  previousIcon, nextIcon = homeGraphics.next, thumbnails, children }: {
  id: string
  title: ReactNode
  barClassName: string
  trackClassName: string
  previousLabel: string
  nextLabel: string
  previousIcon?: string
  nextIcon?: string
  thumbnails?: { src: string; label: string }[]
  children: ReactNode
}) {
  const track = useRef<HTMLUListElement>(null)
  const drag = useCarouselDrag()
  const count = Children.count(children)
  const [edges, setEdges] = useState({ start: true, end: count === 0 })
  const [active, setActive] = useState(0)

  function syncEdges() {
    const list = track.current
    if (!list) return
    const start = list.scrollLeft <= 1
    const end = list.scrollLeft >= list.scrollWidth - list.clientWidth - 1
    setEdges((current) => current.start === start && current.end === end ? current : { start, end })
    if (thumbnails) {
      const step = carouselStep(list)
      setActive(step ? Math.min(count - 1, Math.round(list.scrollLeft / step)) : 0)
    }
  }

  useEffect(() => {
    const list = track.current
    if (!list) return
    const observer = new ResizeObserver(syncEdges)
    observer.observe(list)
    syncEdges()
    return () => observer.disconnect()
  }, [count])

  function scroll(direction: -1 | 1) {
    const list = track.current
    if (list) list.scrollBy({ left: direction * carouselStep(list) })
  }

  return (
    <>
      <div className={barClassName}>
        <h2 id={`${id}-title`}>{title}</h2>
        <div className="carousel-controls">
          <button type="button" aria-label={previousLabel} aria-controls={`${id}-track`}
            disabled={edges.start} className="carousel-prev" onClick={() => scroll(-1)}>
            <img src={previousIcon ?? (edges.start ? homeGraphics.previous : homeGraphics.next)}
              alt="" width={24} height={24} data-custom={Boolean(previousIcon)} />
          </button>
          <button type="button" aria-label={nextLabel} aria-controls={`${id}-track`}
            disabled={edges.end} className="carousel-next" onClick={() => scroll(1)}>
            <img src={nextIcon} alt="" width={24} height={24} />
          </button>
        </div>
      </div>
      <ul ref={track} id={`${id}-track`} className={`carousel-track ${trackClassName}`} tabIndex={0} role="list"
        aria-labelledby={`${id}-title`} onScroll={syncEdges} {...drag}>
        {children}
      </ul>
      {thumbnails && thumbnails.length > 1 && <div className="carousel-thumbnails" role="group" aria-label="Миниатюры">
        {thumbnails.map(({ src, label }, index) => (
          <button key={src} type="button" aria-label={label} aria-current={active === index || undefined}
            aria-controls={`${id}-track`} onClick={() => {
              const list = track.current
              if (list) list.scrollTo({ left: index * carouselStep(list) })
            }}>
            <img src={src} alt="" width={100} height={100} />
          </button>
        ))}
      </div>}
    </>
  )
}

import { useRef, type MouseEvent, type PointerEvent } from 'react'

type TrackPointer = PointerEvent<HTMLUListElement>
type Gesture = { id: number; x: number; left: number; dragging: boolean }

export function carouselStep(track: HTMLUListElement) {
  const slide = track.firstElementChild
  if (!slide) return 0
  const gap = Number.parseFloat(getComputedStyle(track).columnGap) || 0
  return slide.getBoundingClientRect().width + gap
}

export function useCarouselDrag() {
  const gesture = useRef<Gesture | null>(null)
  const suppressClick = useRef(false)

  function onPointerDown(event: TrackPointer) {
    if (event.pointerType !== 'mouse' || event.button !== 0) return
    suppressClick.current = false
    const track = event.currentTarget
    if (track.scrollWidth - track.clientWidth <= 1) return
    gesture.current = { id: event.pointerId, x: event.clientX, left: track.scrollLeft, dragging: false }
  }

  function onPointerMove(event: TrackPointer) {
    const active = gesture.current
    if (!active || active.id !== event.pointerId) return
    if (!(event.buttons & 1)) {
      finish(event)
      return
    }
    const distance = event.clientX - active.x
    const track = event.currentTarget
    if (!active.dragging) {
      if (Math.abs(distance) < 6) return
      active.dragging = true
      suppressClick.current = true
      track.setPointerCapture(event.pointerId)
      track.dataset.dragging = 'true'
    }
    event.preventDefault()
    track.scrollLeft = active.left - distance
  }

  function finish(event: TrackPointer) {
    const active = gesture.current
    if (!active || active.id !== event.pointerId) return
    gesture.current = null
    if (!active.dragging) return
    const track = event.currentTarget
    const step = carouselStep(track)
    const target = step ? Math.round(track.scrollLeft / step) * step : track.scrollLeft
    delete track.dataset.dragging
    if (track.hasPointerCapture(event.pointerId)) track.releasePointerCapture(event.pointerId)
    track.scrollTo({ left: target })
  }

  function onPointerLeave(event: TrackPointer) {
    if (!gesture.current?.dragging) finish(event)
  }

  function onClickCapture(event: MouseEvent<HTMLUListElement>) {
    if (!suppressClick.current || event.detail === 0) return
    suppressClick.current = false
    event.preventDefault()
    event.stopPropagation()
  }

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp: finish,
    onPointerCancel: finish,
    onLostPointerCapture: finish,
    onPointerLeave,
    onClickCapture,
    onDragStart: (event: MouseEvent) => event.preventDefault(),
  }
}

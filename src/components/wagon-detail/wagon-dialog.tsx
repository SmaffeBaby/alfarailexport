import { useLayoutEffect, useRef, type ReactNode } from 'react'

export function WagonDialog({ className, label, onDismiss, children }: {
  className: string
  label: string
  onDismiss: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)

  useLayoutEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
  }, [])

  return (
    <dialog ref={ref} className={`wagon-dialog ${className}`} aria-label={label} onClose={onDismiss}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return
        const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect()
        if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
          event.currentTarget.close()
        }
      }}>
      <form method="dialog" className="wagon-dialog-close">
        <button type="submit" aria-label="Закрыть" />
      </form>
      {children}
    </dialog>
  )
}

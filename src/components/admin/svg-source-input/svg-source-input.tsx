import { useEffect, useRef, useState } from 'react'
import { isStoredImage, storedImageUrl } from '../../../services/site-image-storage'
import { isSvg } from '../../../utils/header-settings'

export function SvgSourceInput({ id, label, value, onChange, className }: {
  id?: string
  label?: string
  value: string
  onChange: (value: string) => void
  className: string
}) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const pendingRequest = useRef<AbortController | null>(null)
  const storedPath = isStoredImage(value) ? value : ''

  useEffect(() => () => pendingRequest.current?.abort(), [value])

  async function loadSource() {
    const request = new AbortController()
    pendingRequest.current = request
    setLoading(true)
    setError('')
    try {
      const response = await fetch(storedImageUrl(storedPath), { signal: request.signal })
      if (!response.ok) throw new Error()
      const source = await response.text()
      if (!isSvg(source)) throw new Error()
      request.signal.throwIfAborted()
      onChange(source)
    } catch {
      if (!request.signal.aborted) setError('Не удалось загрузить SVG-код.')
    } finally {
      if (pendingRequest.current === request) {
        pendingRequest.current = null
        setLoading(false)
      }
    }
  }

  return (
    <>
      <textarea id={id} aria-label={label} rows={3} className={className} spellCheck={false} disabled={loading}
        placeholder={storedPath ? 'SVG сохранён в Storage' : undefined} value={storedPath ? '' : value}
        onChange={(event) => onChange(event.currentTarget.value)} />
      {storedPath && (
        <button type="button" className="text-sm underline" disabled={loading} onClick={() => void loadSource()}>
          {loading ? 'Загружаем SVG-код…' : 'Загрузить SVG-код для редактирования'}
        </button>
      )}
      {error && <span role="alert" className="block text-sm text-red-700">{error}</span>}
    </>
  )
}

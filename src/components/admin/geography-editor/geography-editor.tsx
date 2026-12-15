import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { geographyQuery, publicGeographyQuery } from '../../../queries/geography'
import { invalidatePublicMedia } from '../../../queries/public-media'
import { saveGeography } from '../../../services/geography'
import type { GeographyRecord } from '../../../types/geography'
import {
  geographyAltLimit, geographyContactFields, geographyDescriptionLimit, geographyTitleLimit,
} from '../../../utils/geography'
import { prepareSiteImage, siteImageAccept } from '../../../utils/site-image'
import { GeographyMap } from '../../shared/geography-map/geography-map'

const inputClass = 'mt-1 w-full rounded-md border border-slate-400 bg-white px-3 py-2 text-sm'
const secondaryButtonClass = 'cursor-pointer rounded-md border border-slate-400 px-3 py-2 text-sm hover:bg-slate-100 disabled:opacity-60'

function GeographyForm({ initial }: { initial: GeographyRecord }) {
  const [draft, setDraft] = useState(initial)
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState(false)
  const queryClient = useQueryClient()
  const save = useMutation({
    mutationFn: saveGeography,
    onSuccess: async (record) => {
      queryClient.setQueryData(geographyQuery.queryKey, record)
      setDraft(record)
      await invalidatePublicMedia(queryClient, publicGeographyQuery.queryKey)
    },
    onError: (error) => setError(error.message),
  })

  function update(field: keyof Omit<GeographyRecord, 'revision'>, value: string) {
    save.reset()
    setError('')
    setDraft((current) => ({ ...current, [field]: value }))
  }

  async function uploadMap(file: File) {
    setUploading(true)
    setError('')
    save.reset()
    try {
      update('mapImage', await prepareSiteImage(file))
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Не удалось подготовить карту.')
    } finally {
      setUploading(false)
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (save.isPending || uploading) return

    const record = {
      ...draft,
      title: draft.title.trim(),
      accent: draft.accent.trim(),
      description: draft.description.trim(),
      mapAlt: draft.mapAlt.trim(),
      contactName: draft.contactName.trim(),
      contactRole: draft.contactRole.trim(),
      contactPhone: draft.contactPhone.trim(),
      contactEmail: draft.contactEmail.trim(),
    }
    if (!record.title || !record.description) {
      setError('Заполните заголовок и описание.')
      return
    }
    if (record.contactPhone && !/^\+?[\d\s().-]*\d[\d\s().-]*$/u.test(record.contactPhone)) {
      setError('Проверьте номер телефона.')
      return
    }
    setError('')
    save.mutate(record)
  }

  return (
    <form className="max-w-3xl space-y-6" onSubmit={submit}>
      <fieldset disabled={save.isPending || uploading} className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium">Заголовок
            <input required className={inputClass} maxLength={geographyTitleLimit} value={draft.title}
              onChange={(event) => update('title', event.currentTarget.value)} />
          </label>
          <label className="text-sm font-medium">Вторая строка заголовка
            <input className={inputClass} maxLength={geographyTitleLimit} value={draft.accent}
              onChange={(event) => update('accent', event.currentTarget.value)} />
          </label>
          <label className="text-sm font-medium sm:col-span-2">Описание
            <textarea required rows={5} className={inputClass} maxLength={geographyDescriptionLimit} value={draft.description}
              onChange={(event) => update('description', event.currentTarget.value)} />
          </label>
        </div>

        <section className="space-y-3" aria-labelledby="geography-map-editor-title">
          <h2 className="text-lg font-semibold" id="geography-map-editor-title">Карта</h2>
          <div className="max-w-lg overflow-hidden rounded-md bg-[#d0d0db] p-3">
            <GeographyMap image={draft.mapImage} alt={draft.mapAlt} />
          </div>
          <label className="block text-sm font-medium">Загрузить карту
            <input type="file" accept={siteImageAccept} className={inputClass}
              onChange={(event) => {
                const file = event.currentTarget.files?.[0]
                event.currentTarget.value = ''
                if (file) void uploadMap(file)
              }} />
          </label>
          <p className="text-sm text-slate-600">JPG, PNG или WebP до 12 МБ.</p>
          <label className="block text-sm font-medium">Текст для экранных дикторов
            <input className={inputClass} maxLength={geographyAltLimit} value={draft.mapAlt}
              onChange={(event) => update('mapAlt', event.currentTarget.value)} />
          </label>
          {draft.mapImage && (
            <button type="button" className={secondaryButtonClass} onClick={() => update('mapImage', '')}>
              Вернуть карту из макета
            </button>
          )}
        </section>

        <section aria-labelledby="geography-contact-editor-title">
          <h2 className="text-lg font-semibold" id="geography-contact-editor-title">Контакт на карте</h2>
          <p className="mt-1 text-sm text-slate-600">Карточка откроется по метке на карте из макета, если указано имя.</p>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            {geographyContactFields.map(({ field, label, type, maxLength }) => (
              <label key={field} className="text-sm font-medium">{label}
                <input className={inputClass} type={type} maxLength={maxLength} value={draft[field]}
                  onChange={(event) => update(field, event.currentTarget.value)} />
              </label>
            ))}
          </div>
        </section>
      </fieldset>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      {save.isSuccess && <p role="status" className="text-green-800">География деятельности сохранена.</p>}
      <button type="submit" disabled={save.isPending || uploading}
        className="cursor-pointer rounded-md bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-700 disabled:opacity-60">
        {uploading ? 'Готовим карту…' : save.isPending ? 'Сохраняем…' : 'Сохранить географию деятельности'}
      </button>
    </form>
  )
}

export function GeographyEditor() {
  const geography = useQuery(geographyQuery)
  if (geography.data) return <GeographyForm initial={geography.data} />
  if (geography.isPending) return <p role="status">Загружаем настройки…</p>
  return (
    <div>
      <p role="alert">{geography.error.message}</p>
      <button type="button" className={secondaryButtonClass + ' mt-3'} onClick={() => void geography.refetch()}>
        Повторить
      </button>
    </div>
  )
}

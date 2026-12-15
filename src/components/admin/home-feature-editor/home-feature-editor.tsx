import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { graphicSource, serviceIcons } from '../../../assets/home'
import { homeFeatureQuery, publicHomeFeatureQuery } from '../../../queries/home-feature'
import { invalidatePublicMedia } from '../../../queries/public-media'
import { saveHomeFeature } from '../../../services/home-feature'
import type { HomeEditorSection, HomeFeatureRecord, HomeFeatureSettings, HomeService } from '../../../types/home-feature'
import { isHeaderLink, isSvg, isSvgSource, svgMaxBytes } from '../../../utils/header-settings'
import { SvgSourceInput } from '../svg-source-input/svg-source-input'

const field = 'mt-1 w-full rounded-md border border-slate-400 bg-white px-3 py-2 text-sm'
const button = 'cursor-pointer rounded-md border border-slate-400 px-3 py-2 text-sm hover:bg-slate-100 disabled:opacity-60'
const removeButton = 'cursor-pointer text-sm text-red-700 underline'

function SvgField({ label, value, fallback, onChange, onUpload }: {
  label: string
  value: string
  fallback: string
  onChange: (value: string) => void
  onUpload: (file: File) => void
}) {
  const clean = value.trim()
  const preview = clean && isSvgSource(clean) ? graphicSource(clean) : fallback

  return (
    <details className="rounded-md border border-slate-200 p-3">
      <summary className="cursor-pointer text-sm font-medium">{label}</summary>
      <div className="mt-3 space-y-3">
        {preview && <img alt="" src={preview} className="h-14 w-20 rounded bg-slate-50 object-contain" loading="lazy" />}
        <span className="block text-sm">SVG-код</span>
        <SvgSourceInput className={field + ' resize-y font-mono'} label={`SVG-код — ${label}`}
          value={value} onChange={onChange} />
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <input type="file" accept=".svg,image/svg+xml" aria-label={`Загрузить SVG — ${label}`}
            className="max-w-full file:mr-2 file:cursor-pointer file:rounded-md file:border file:border-slate-400 file:px-3 file:py-2"
            onChange={(event) => {
              const file = event.currentTarget.files?.[0]
              event.currentTarget.value = ''
              if (file) onUpload(file)
            }} />
          {value && <button type="button" className="cursor-pointer underline" onClick={() => onChange('')}>Вернуть исходную графику</button>}
        </div>
      </div>
    </details>
  )
}

function HomeFeatureForm({ initial, section }: { initial: HomeFeatureRecord; section: HomeEditorSection }) {
  const servicesSection = section === 'services'
  const [record, setRecord] = useState(initial)
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState(false)
  const queryClient = useQueryClient()
  const save = useMutation({
    mutationFn: saveHomeFeature,
    onSuccess: async (saved) => {
      queryClient.setQueryData(homeFeatureQuery.queryKey, saved)
      setRecord(saved)
      await invalidatePublicMedia(queryClient, publicHomeFeatureQuery.queryKey)
    },
    onError: (reason) => setError(reason.message),
  })
  const { settings } = record

  function update(patch: Partial<HomeFeatureSettings>) {
    setError('')
    save.reset()
    setRecord((current) => ({ ...current, settings: { ...current.settings, ...patch } }))
  }

  function updateService(id: string, patch: Partial<HomeService>) {
    update({ services: settings.services.map((service) => service.id === id ? { ...service, ...patch } : service) })
  }

  async function upload(file: File, apply: (source: string) => void) {
    setUploading(true)
    setError('')
    save.reset()
    try {
      if (file.size > svgMaxBytes) throw new Error('Размер файла SVG должен быть не больше 64 КБ.')
      const source = (await file.text()).trim()
      if (!isSvg(source)) throw new Error('Выберите корректный файл SVG.')
      apply(source)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Не удалось прочитать файл SVG.')
    } finally {
      setUploading(false)
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (save.isPending || uploading) return
    const invalidAction = settings.actions.findIndex(({ label, href }) =>
      !label.trim() || !isHeaderLink(href.trim()))
    const invalidService = settings.services.findIndex(({ label, href }) =>
      !label.trim() || (href.trim() && !isHeaderLink(href.trim())))
    const invalidIcon = settings.services.findIndex(({ iconSvg }) => iconSvg.trim() && !isSvgSource(iconSvg.trim()))

    if (servicesSection && !settings.servicesTitle.trim()) {
      setError('Заполните заголовок услуг.')
    } else if (!servicesSection && invalidAction !== -1) {
      setError(`Проверьте текст и ссылку кнопки №${invalidAction + 1}.`)
    } else if (servicesSection && invalidService !== -1) {
      setError(`Проверьте название и ссылку услуги №${invalidService + 1}.`)
    } else if (!servicesSection && settings.metrics.some(({ value, label }) => !value.trim() || !label.trim())) {
      setError('Заполните числа и подписи в карточке показателей.')
    } else if (servicesSection && invalidIcon !== -1) {
      setError(`Проверьте SVG услуги №${invalidIcon + 1}. Допустимый размер — до 64 КБ.`)
    } else {
      setError('')
      save.mutate(record)
    }
  }

  return (
    <form className="max-w-3xl space-y-5" onSubmit={submit}>
      <fieldset disabled={save.isPending || uploading} className="space-y-7">
        {servicesSection ? (
          <section className="space-y-3" aria-labelledby="admin-services">
            <h2 id="admin-services" className="text-lg font-semibold">Слайдер услуг</h2>
            <label className="block text-sm font-medium">Заголовок услуг
              <input required className={field} value={settings.servicesTitle} maxLength={100}
                onChange={(event) => update({ servicesTitle: event.currentTarget.value })} />
            </label>
            {settings.services.map((service, index) => (
              <fieldset key={service.id} className="space-y-3 rounded-md border border-slate-200 p-3">
                <legend className="px-1 text-sm font-medium">Услуга {index + 1}</legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor={`admin-service-title-${service.id}`} className="block text-sm">Название</label>
                    <textarea id={`admin-service-title-${service.id}`} required rows={2} maxLength={160} className={field} value={service.label}
                      onChange={(event) => updateService(service.id, { label: event.currentTarget.value })} />
                  </div>
                  <label className="block text-sm">Ссылка
                    <input maxLength={2048} className={field} value={service.href}
                      onChange={(event) => updateService(service.id, { href: event.currentTarget.value })} />
                  </label>
                </div>
                <SvgField label={`Иконка услуги ${index + 1}`} value={service.iconSvg}
                  fallback={service.artwork ? serviceIcons[service.artwork] : ''}
                  onChange={(iconSvg) => updateService(service.id, { iconSvg })}
                  onUpload={(file) => void upload(file, (iconSvg) => updateService(service.id, { iconSvg }))} />
                <button type="button" className={removeButton}
                  aria-label={`Удалить услугу ${index + 1}`}
                  onClick={() => update({ services: settings.services.filter(({ id }) => id !== service.id) })}>
                  Удалить услугу
                </button>
              </fieldset>
            ))}
            <button type="button" className={button} onClick={() => update({
              services: [...settings.services, { id: crypto.randomUUID(), label: '', href: '', artwork: '', iconSvg: '' }],
            })}>Добавить услугу</button>
          </section>
        ) : (
          <>
            <section className="space-y-3" aria-labelledby="admin-hero">
              <h2 id="admin-hero" className="text-lg font-semibold">Заголовок и кнопки</h2>
              {settings.titleLines.map((line, index) => (
                <div key={line.id} className="flex flex-wrap items-end gap-3">
                  <label className="min-w-0 flex-1 basis-52 text-sm font-medium">Строка заголовка {index + 1}
                    <input maxLength={280} className={field} value={line.text} onChange={(event) => {
                      const text = event.currentTarget.value
                      update({ titleLines: settings.titleLines.map((row) => row.id === line.id ? { ...row, text } : row) })
                    }} />
                  </label>
                  <button type="button" className={removeButton + ' mb-2'}
                    aria-label={`Удалить строку заголовка ${index + 1}`}
                    onClick={() => update({ titleLines: settings.titleLines.filter(({ id }) => id !== line.id) })}>
                    Удалить строку
                  </button>
                </div>
              ))}
              <button type="button" className={button} onClick={() => update({
                titleLines: [...settings.titleLines, { id: crypto.randomUUID(), text: '' }],
              })}>Добавить строку заголовка</button>

              {settings.actions.map((action, index) => (
                <fieldset key={action.id} className="grid gap-3 rounded-md border border-slate-200 p-3 sm:grid-cols-2">
                  <legend className="px-1 text-sm font-medium">Кнопка {index + 1}</legend>
                  <label className="block text-sm">Текст
                    <input required maxLength={80} className={field} value={action.label} onChange={(event) => {
                      const label = event.currentTarget.value
                      update({ actions: settings.actions.map((row) => row.id === action.id ? { ...row, label } : row) })
                    }} />
                  </label>
                  <label className="block text-sm">Ссылка
                    <input required maxLength={2048} className={field} value={action.href} onChange={(event) => {
                      const href = event.currentTarget.value
                      update({ actions: settings.actions.map((row) => row.id === action.id ? { ...row, href } : row) })
                    }} />
                  </label>
                  <button type="button" className={removeButton + ' justify-self-start'}
                    aria-label={`Удалить кнопку ${index + 1}`}
                    onClick={() => update({ actions: settings.actions.filter(({ id }) => id !== action.id) })}>
                    Удалить кнопку
                  </button>
                </fieldset>
              ))}
              <button type="button" className={button} onClick={() => update({
                actions: [...settings.actions, { id: crypto.randomUUID(), label: '', href: '' }],
              })}>Добавить кнопку</button>
            </section>

            <section className="space-y-3" aria-labelledby="admin-metrics">
              <h2 id="admin-metrics" className="text-lg font-semibold">Карточка показателей</h2>
              {settings.metrics.map((metric, index) => (
                <fieldset key={metric.id} className="grid gap-3 rounded-md border border-slate-200 p-3 sm:grid-cols-2">
                  <legend className="px-1 text-sm font-medium">Показатель {index + 1}</legend>
                  <label className="block text-sm">Число
                    <input required maxLength={16} className={field} value={metric.value} onChange={(event) => {
                      const value = event.currentTarget.value
                      update({ metrics: settings.metrics.map((row) => row.id === metric.id ? { ...row, value } : row) })
                    }} />
                  </label>
                  <label className="block text-sm">Подпись
                    <input required maxLength={100} className={field} value={metric.label} onChange={(event) => {
                      const label = event.currentTarget.value
                      update({ metrics: settings.metrics.map((row) => row.id === metric.id ? { ...row, label } : row) })
                    }} />
                  </label>
                  <button type="button" className={removeButton + ' justify-self-start'}
                    aria-label={`Удалить показатель ${index + 1}`}
                    onClick={() => update({ metrics: settings.metrics.filter(({ id }) => id !== metric.id) })}>
                    Удалить показатель
                  </button>
                </fieldset>
              ))}
              <button type="button" className={button} onClick={() => update({
                metrics: [...settings.metrics, { id: crypto.randomUUID(), value: '', label: '' }],
              })}>Добавить показатель</button>
            </section>
          </>
        )}
      </fieldset>
      {error && <p className="text-red-700" role="alert">{error}</p>}
      {save.isSuccess && <p className="text-green-800" role="status">{servicesSection ? 'Услуги сохранены.' : 'Первый экран сохранён.'}</p>}
      <button type="submit" disabled={save.isPending || uploading}
        className="cursor-pointer rounded-md bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-700 disabled:opacity-60">
        {save.isPending ? 'Сохраняем…' : servicesSection ? 'Сохранить услуги' : 'Сохранить первый экран'}
      </button>
    </form>
  )
}

export function HomeFeatureEditor({ section }: { section: HomeEditorSection }) {
  const query = useQuery(homeFeatureQuery)
  if (query.isPending) return <p role="status">Загружаем настройки…</p>
  if (query.isError && !query.data) return (
    <div>
      <p role="alert">{query.error.message}</p>
      <button type="button" className={button + ' mt-3'} onClick={() => void query.refetch()}>Повторить</button>
    </div>
  )
  return <HomeFeatureForm initial={query.data} section={section} />
}

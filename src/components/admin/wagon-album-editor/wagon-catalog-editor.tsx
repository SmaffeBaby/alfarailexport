import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { deleteWagon, saveWagon, wagonCatalogQuery } from '../../../services/wagon-catalog'
import type { Wagon } from '../../../types/wagon-catalog'
import { prepareSiteImage, siteImageAccept } from '../../../utils/site-image'
import { catalogCategoryLabels, normalizeWagonSearch, wagonNumberFields, wagonNumberKeys, wagonPhoto } from '../../../utils/wagon-catalog'
import type { WagonCategory } from '../../../types/wagon-album'

const input = 'mt-1 block w-full rounded-md border border-slate-400 bg-white px-3 py-2 text-sm'
const button = 'cursor-pointer rounded-md border border-slate-400 px-3 py-2 text-sm hover:bg-slate-100 disabled:opacity-60'
const submitButton = 'cursor-pointer rounded-md bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-700 disabled:opacity-60'
const listStep = 20
const textFields = [
  { key: 'model', label: 'Модель', maxLength: 80 },
  { key: 'purpose', label: 'Назначение', maxLength: 300 },
  { key: 'manufacturer', label: 'Изготовитель', maxLength: 200 },
] as const

function newWagon(): Wagon {
  return {
    id: crypto.randomUUID(), model: '', category: '', purpose: '', manufacturer: '',
    capacity: null, volume: null, door_width: null, door_height: null,
    body_length: null, body_width: null, year: null, notes: '', photo: '', photo_kind: 'photo',
    is_example: false, revision: 0,
  }
}

function WagonForm({ initial, isNew, categories, busy, onCancel, onSave }: {
  initial: Wagon
  isNew: boolean
  categories: Map<string, string>
  busy: boolean
  onCancel: () => void
  onSave: (wagon: Wagon) => void
}) {
  const [draft, setDraft] = useState(initial)
  const [preparing, setPreparing] = useState(false)
  const [error, setError] = useState('')
  const photo = wagonPhoto(draft)

  function update(patch: Partial<Wagon>) {
    setDraft((current) => ({ ...current, ...patch }))
    setError('')
  }

  async function pickPhoto(file: File) {
    setPreparing(true)
    setError('')
    try {
      update({ photo: await prepareSiteImage(file), photo_kind: 'photo' })
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Не удалось подготовить фотографию.')
    } finally {
      setPreparing(false)
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || preparing) return
    const model = draft.model.trim()
    if (!model || !draft.category) {
      setError('Укажите модель и категорию вагона.')
      return
    }
    onSave({ ...draft, model, purpose: draft.purpose.trim(), manufacturer: draft.manufacturer.trim(), notes: draft.notes.trim() })
  }

  return (
    <form className="space-y-4 rounded-lg border border-slate-300 p-4" onSubmit={submit}>
      <fieldset disabled={busy || preparing} className="space-y-4">
        <legend className="mb-3 font-semibold">{isNew ? 'Новый вагон' : `Редактирование — ${initial.model}`}</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {textFields.map(({ key, label, maxLength }) => (
            <label key={key} className="text-sm">{label}
              <input className={input} value={draft[key]} maxLength={maxLength} required={key === 'model'}
                onChange={(event) => update({ [key]: event.currentTarget.value })} />
            </label>
          ))}
          <label className="text-sm">Категория
            <select className={input} required value={draft.category} onChange={(event) => update({ category: event.currentTarget.value })}>
              <option value="">Выберите категорию</option>
              {draft.category && !categories.has(draft.category) && <option value={draft.category}>{draft.category}</option>}
              {[...categories].map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select>
          </label>
          {wagonNumberKeys.map((key) => (
            <label key={key} className="text-sm">{wagonNumberFields[key].label}
              <input className={input} type="number" step={wagonNumberFields[key].step}
                min={wagonNumberFields[key].min} max={wagonNumberFields[key].max} value={draft[key] ?? ''}
                onChange={(event) => update({ [key]: event.currentTarget.value === '' ? null : event.currentTarget.valueAsNumber })} />
            </label>
          ))}
        </div>
        <label className="block text-sm">Примечание
          <textarea className={input} rows={3} maxLength={2000} value={draft.notes}
            onChange={(event) => update({ notes: event.currentTarget.value })} />
        </label>
        {photo && <img className="max-h-40 max-w-full rounded-md object-contain" src={photo} alt="Предпросмотр вагона" />}
        <label className="block text-sm">Загрузить изображение вагона
          <input className={input} type="file" accept={siteImageAccept} onChange={(event) => {
            const file = event.currentTarget.files?.[0]
            event.currentTarget.value = ''
            if (file) void pickPhoto(file)
          }} />
        </label>
        {draft.photo && <>
          <label className="block max-w-xs text-sm">Тип изображения
            <select className={input} value={draft.photo_kind} onChange={(event) =>
              update({ photo_kind: event.currentTarget.value === 'diagram' ? 'diagram' : 'photo' })}>
              <option value="photo">Фотография</option>
              <option value="diagram">Чертёж</option>
            </select>
          </label>
          <button className={button} type="button" onClick={() => update({ photo: '', photo_kind: 'photo' })}>Сбросить изображение</button>
        </>}
        {initial.is_example && <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={draft.is_example} onChange={(event) => update({ is_example: event.currentTarget.checked })} />
          Пример из макета
        </label>}
      </fieldset>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <div className="flex flex-wrap gap-3">
        <button className={submitButton} type="submit" disabled={busy || preparing}>
          {preparing ? 'Готовим фотографию…' : busy ? 'Сохраняем…' : 'Сохранить вагон'}
        </button>
        <button className={button} type="button" disabled={busy || preparing} onClick={onCancel}>Отмена</button>
      </div>
    </form>
  )
}

export function WagonCatalogEditor({ categories }: { categories: WagonCategory[] }) {
  const queryClient = useQueryClient()
  const query = useQuery(wagonCatalogQuery)
  const [draft, setDraft] = useState<Wagon | null>(null)
  const [isNew, setIsNew] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<Wagon | null>(null)
  const [message, setMessage] = useState('')
  const [search, setSearch] = useState('')
  const [limit, setLimit] = useState(listStep)
  const labels = new Map(catalogCategoryLabels)
  for (const { id, label } of categories) labels.set(id, label)

  const save = useMutation({
    mutationFn: saveWagon,
    onSuccess: async () => {
      setDraft(null)
      setMessage('Вагон сохранён.')
      await queryClient.invalidateQueries({ queryKey: wagonCatalogQuery.queryKey })
    },
  })
  const remove = useMutation({
    mutationFn: deleteWagon,
    onSuccess: async () => {
      setPendingDelete(null)
      setMessage('Вагон удалён.')
      await queryClient.invalidateQueries({ queryKey: wagonCatalogQuery.queryKey })
    },
  })
  const busy = save.isPending || remove.isPending
  const matches = (query.data ?? []).filter(({ model, category }) =>
    normalizeWagonSearch(`${model} ${labels.get(category) ?? category}`).includes(normalizeWagonSearch(search)))

  function open(wagon: Wagon, adding: boolean) {
    save.reset()
    remove.reset()
    setPendingDelete(null)
    setMessage('')
    setIsNew(adding)
    setDraft(wagon)
  }

  return (
    <section className="mb-8 max-w-3xl space-y-4 border-b border-slate-200 pb-8" aria-labelledby="wagon-catalog-admin-title">
      <h2 className="text-lg font-semibold" id="wagon-catalog-admin-title">Карточки каталога</h2>
      {query.isPending && <p role="status">Загружаем вагоны…</p>}
      {query.isError && !query.data && <div>
        <p role="alert">{query.error.message}</p>
        <button className={button} type="button" onClick={() => void query.refetch()}>Повторить</button>
      </div>}
      {message && <p className="text-sm text-green-800" role="status">{message}</p>}
      {draft ? <WagonForm key={draft.id} initial={draft} isNew={isNew} categories={labels} busy={busy}
        onCancel={() => { save.reset(); setDraft(null) }} onSave={(wagon) => save.mutate({ wagon, isNew })} />
        : query.data && <button className={submitButton} type="button" disabled={busy}
          onClick={() => open(newWagon(), true)}>Добавить вагон</button>}
      {save.isError && <p role="alert" className="text-sm text-red-700">{save.error.message}</p>}
      {remove.isError && <p role="alert" className="text-sm text-red-700">{remove.error.message}</p>}
      {query.data && <>
        <label className="block max-w-sm text-sm">Поиск по модели или категории
          <input className={input} type="search" value={search} onChange={(event) => {
            setSearch(event.currentTarget.value)
            setLimit(listStep)
          }} />
        </label>
        {!matches.length && <p className="text-sm">Вагоны не найдены.</p>}
        <ul className="divide-y divide-slate-200">
          {matches.slice(0, limit).map((wagon) => (
            <li key={wagon.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <div>
                <span className="font-medium">{wagon.model}</span>
                <span className="ml-2 text-sm text-slate-600">{labels.get(wagon.category) ?? wagon.category}</span>
                {wagon.is_example && <span className="ml-2 text-sm text-slate-600">Пример из макета</span>}
              </div>
              {pendingDelete?.id === wagon.id ? <div className="flex flex-wrap gap-2">
                <button className={button} type="button" disabled={busy} onClick={() => {
                  setMessage('')
                  remove.mutate(wagon)
                }}>Подтвердить удаление</button>
                <button className={button} type="button" disabled={busy} onClick={() => {
                  remove.reset()
                  setPendingDelete(null)
                }}>Отмена</button>
              </div> : <div className="flex gap-2">
                <button className={button} type="button" disabled={busy || Boolean(draft)}
                  aria-label={`Редактировать вагон ${wagon.model}`} onClick={() => open(wagon, false)}>Редактировать</button>
                <button className={button} type="button" disabled={busy || Boolean(draft)}
                  aria-label={`Удалить вагон ${wagon.model}`}
                  onClick={() => { remove.reset(); setPendingDelete(wagon) }}>Удалить</button>
              </div>}
            </li>
          ))}
        </ul>
        {matches.length > limit && <button className={button} type="button"
          onClick={() => setLimit((current) => current + listStep)}>Показать ещё</button>}
      </>}
    </section>
  )
}

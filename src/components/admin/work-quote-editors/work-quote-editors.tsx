import { useState, type FormEvent } from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { quoteSettingsQuery, workTypesQuery } from '../../../queries/work-quote'
import { fetchQuoteRequests, saveQuoteSettings, saveWorkTypes } from '../../../services/work-quote'
import type { QuoteRecord, QuoteSettings, WorkTypesRecord } from '../../../types/work-quote'
import { quoteFieldNames, quoteFields, workDescriptionLimit, workTitleLimit, workTypeLimit } from '../../../utils/work-quote'

const inputClass = 'mt-1 w-full rounded-md border border-slate-400 bg-white px-3 py-2 text-sm'
const saveClass = 'cursor-pointer rounded-md bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-700 disabled:opacity-60'
const secondaryClass = 'cursor-pointer rounded-md border border-slate-400 px-3 py-2 text-sm hover:bg-slate-100 disabled:opacity-60'

function EditorError({ error, retry }: { error: Error; retry: () => void }) {
  return (
    <div>
      <p role="alert" className="text-red-700">{error.message}</p>
      <button type="button" className={secondaryClass + ' mt-3'} onClick={retry}>Повторить</button>
    </div>
  )
}

function WorkTypesForm({ initial }: { initial: WorkTypesRecord }) {
  const [draft, setDraft] = useState(initial)
  const [error, setError] = useState('')
  const queryClient = useQueryClient()
  const publishedSlugs = new Set(initial.items.map(({ slug }) => slug))
  const save = useMutation({
    mutationFn: saveWorkTypes,
    onSuccess: (record) => {
      queryClient.setQueryData(workTypesQuery.queryKey, record)
      setDraft(record)
    },
  })

  function update(patch: Partial<WorkTypesRecord>) {
    setError('')
    save.reset()
    setDraft((current) => ({ ...current, ...patch }))
  }

  function updateWork(slug: string, field: 'title' | 'description', value: string) {
    update({ items: draft.items.map((item) => item.slug === slug ? { ...item, [field]: value } : item) })
  }

  function addWork() {
    if (draft.items.length >= workTypeLimit) return
    update({ items: [...draft.items, { slug: `work-${crypto.randomUUID()}`, title: '', description: '' }] })
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (save.isPending) return
    const title = draft.title.trim()
    const items = draft.items.map((item) => ({ ...item, title: item.title.trim(), description: item.description.trim() }))
    if (!title || items.some((item) => !item.title || !item.description)) {
      setError('Заполните заголовок, названия работ и тексты страниц.')
      return
    }
    setError('')
    save.mutate({ ...draft, title, items })
  }

  return (
    <form className="max-w-3xl space-y-4" onSubmit={submit}>
      <fieldset disabled={save.isPending} className="space-y-4">
        <label className="block text-sm font-medium">Заголовок блока
          <input required className={inputClass} maxLength={workTitleLimit} value={draft.title}
            onChange={(event) => update({ title: event.currentTarget.value })} />
        </label>
        {draft.items.map(({ slug, title, description }, index) => {
          const published = publishedSlugs.has(slug)
          return (
            <fieldset key={slug} className="space-y-3 rounded-md border border-slate-200 p-4">
              <legend className="px-1 text-sm font-medium">Тип работ {index + 1}</legend>
              <label className="block text-sm font-medium">Название
                <input required className={inputClass} maxLength={workTitleLimit} value={title}
                  autoFocus={!published && index === draft.items.length - 1}
                  onChange={(event) => updateWork(slug, 'title', event.currentTarget.value)} />
              </label>
              <label className="block text-sm font-medium">Текст страницы
                <textarea required rows={4} className={inputClass} maxLength={workDescriptionLimit} value={description}
                  onChange={(event) => updateWork(slug, 'description', event.currentTarget.value)} />
              </label>
              {published ? <Link to="/work-types/$slug" params={{ slug }} className="text-sm underline">Открыть страницу</Link>
                : <button type="button" className={secondaryClass}
                  onClick={() => update({ items: draft.items.filter((item) => item.slug !== slug) })}>
                  Убрать черновик
                </button>}
            </fieldset>
          )
        })}
        <button type="button" onClick={addWork} disabled={draft.items.length >= workTypeLimit} className={secondaryClass}>
          Добавить тип работ
        </button>
        {draft.items.length >= workTypeLimit && <p className="text-sm text-slate-600">Можно добавить до {workTypeLimit} типов работ.</p>}
      </fieldset>
      {(error || save.isError) && <p role="alert" className="text-red-700">{error || save.error?.message}</p>}
      {save.isSuccess && <p role="status" className="text-green-800">Типы работ сохранены.</p>}
      <button type="submit" disabled={save.isPending} className={saveClass}>
        {save.isPending ? 'Сохраняем…' : 'Сохранить типы работ'}
      </button>
    </form>
  )
}

export function WorkTypesEditor() {
  const query = useQuery(workTypesQuery)
  if (query.data) return <WorkTypesForm initial={query.data} />
  if (query.isPending) return <p role="status">Загружаем настройки…</p>
  return <EditorError error={query.error} retry={() => void query.refetch()} />
}

function QuoteSettingsForm({ initial }: { initial: QuoteRecord }) {
  const [draft, setDraft] = useState(initial)
  const [error, setError] = useState('')
  const queryClient = useQueryClient()
  const save = useMutation({
    mutationFn: saveQuoteSettings,
    onSuccess: (record) => {
      queryClient.setQueryData(quoteSettingsQuery.queryKey, record)
      setDraft(record)
    },
  })

  function update(field: keyof QuoteSettings, value: string) {
    setError('')
    save.reset()
    setDraft((current) => ({ ...current, settings: { ...current.settings, [field]: value } }))
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (save.isPending) return
    const settings = { ...draft.settings }
    for (const field of quoteFieldNames) settings[field] = settings[field].trim()
    if (quoteFieldNames.some((field) => field !== 'accent' && !settings[field])) {
      setError('Заполните заголовок, описание, подсказки для полей и текст кнопки.')
      return
    }
    setError('')
    save.mutate({ ...draft, settings })
  }

  return (
    <form className="max-w-3xl space-y-4" onSubmit={submit}>
      <fieldset disabled={save.isPending} className="grid gap-4 sm:grid-cols-2">
        {quoteFieldNames.map((field) => {
          const { label, limit } = quoteFields[field]
          const multiline = field === 'description' || field === 'accent'
          const Field = multiline ? 'textarea' : 'input'
          return (
            <label className={`block text-sm font-medium ${multiline ? 'sm:col-span-2' : ''}`} key={field}>{label}
              <Field className={inputClass} required={field !== 'accent'} maxLength={limit} value={draft.settings[field]}
                rows={multiline ? 3 : undefined} onChange={(event) => update(field, event.currentTarget.value)} />
            </label>
          )
        })}
      </fieldset>
      {(error || save.isError) && <p role="alert" className="text-red-700">{error || save.error?.message}</p>}
      {save.isSuccess && <p role="status" className="text-green-800">Настройки формы сохранены.</p>}
      <button type="submit" className={saveClass} disabled={save.isPending}>
        {save.isPending ? 'Сохраняем…' : 'Сохранить форму расчета'}
      </button>
    </form>
  )
}

const requestDate = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeStyle: 'short' })

function QuoteRequests({ userId }: { userId: string }) {
  const [page, setPage] = useState(0)
  const query = useQuery({
    queryKey: ['site-quote-requests', userId, page],
    queryFn: ({ signal }) => fetchQuoteRequests(page, signal),
    placeholderData: keepPreviousData,
    gcTime: 0,
  })

  return (
    <section className="max-w-3xl space-y-3 border-t border-slate-200 pt-6" aria-labelledby="quote-requests-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold" id="quote-requests-title">Заявки на расчет</h2>
        <button type="button" className={secondaryClass} disabled={query.isFetching}
          onClick={() => { if (page) setPage(0); else void query.refetch() }}>Обновить</button>
      </div>
      {query.isPending && <p role="status">Загружаем заявки…</p>}
      {query.isError && <p role="alert" className="text-red-700">{query.error.message}</p>}
      {query.data?.requests.length === 0 && <p>Пока нет заявок.</p>}
      {!!query.data?.requests.length && (
        <ul className="space-y-3" aria-busy={query.isPlaceholderData}>
          {query.data.requests.map((request) => (
            <li key={request.id} className="rounded-md border border-slate-200 p-4">
              <div className="flex flex-wrap justify-between gap-2">
                <strong className="[overflow-wrap:anywhere]">{request.contact}</strong>
                <time dateTime={request.created_at} className="text-sm text-slate-600">
                  {requestDate.format(new Date(request.created_at))}
                </time>
              </div>
              {request.comment && <p className="mt-2 whitespace-pre-wrap [overflow-wrap:anywhere]">{request.comment}</p>}
            </li>
          ))}
        </ul>
      )}
      {(page > 0 || query.data?.hasNext) && (
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className={secondaryClass} disabled={!page || query.isFetching}
            onClick={() => setPage((current) => current - 1)}>Назад</button>
          <span className="text-sm">Страница {page + 1}</span>
          <button type="button" className={secondaryClass} disabled={!query.data?.hasNext || query.isFetching}
            onClick={() => setPage((current) => current + 1)}>Дальше</button>
        </div>
      )}
    </section>
  )
}

export function QuoteEditor({ userId }: { userId: string }) {
  const query = useQuery(quoteSettingsQuery)
  return (
    <div className="space-y-8">
      {query.data ? <QuoteSettingsForm initial={query.data} />
        : query.isPending ? <p role="status">Загружаем настройки…</p>
          : <EditorError error={query.error} retry={() => void query.refetch()} />}
      <QuoteRequests userId={userId} />
    </div>
  )
}

import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { companyOverviewQuery, newsQuery } from '../../../queries/company-news'
import { saveCompanyOverview, saveNews } from '../../../services/company-news'
import {
  companyFieldNames, companyFields, isNewsDate, newsItemLimit, newsSummaryLimit, newsTitleLimit,
  type CompanyRecord, type NewsItem, type NewsRecord,
} from '../../../utils/company-news'
import { headerLinkMaxLength, isHeaderLink } from '../../../utils/header-settings'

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

function CompanyForm({ initial }: { initial: CompanyRecord }) {
  const [draft, setDraft] = useState(initial)
  const [error, setError] = useState('')
  const queryClient = useQueryClient()
  const save = useMutation({
    mutationFn: saveCompanyOverview,
    onSuccess: (record) => {
      queryClient.setQueryData(companyOverviewQuery.queryKey, record)
      setDraft(record)
    },
  })

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (save.isPending) return
    const settings = { ...draft.settings }
    for (const field of companyFieldNames) settings[field] = settings[field].trim()
    if (companyFieldNames.some((field) => field !== 'accent' && !settings[field])) {
      setError('Заполните тексты и ссылку кнопки.')
      return
    }
    if (!isHeaderLink(settings.buttonHref)) {
      setError('Проверьте ссылку кнопки.')
      return
    }
    setError('')
    save.mutate({ ...draft, settings })
  }

  return (
    <form className="max-w-3xl space-y-4" onSubmit={submit}>
      <fieldset disabled={save.isPending} className="grid gap-4 sm:grid-cols-2">
        {companyFieldNames.map((field) => {
          const { label, limit, multiline } = companyFields[field]
          const Field = multiline ? 'textarea' : 'input'
          return (
            <label key={field} className={`block text-sm font-medium ${multiline ? 'sm:col-span-2' : ''}`}>{label}
              <Field className={inputClass} required={field !== 'accent'} maxLength={limit} value={draft.settings[field]}
                rows={multiline ? 4 : undefined} onChange={(event) => {
                  const value = event.currentTarget.value
                  setError('')
                  save.reset()
                  setDraft((current) => ({ ...current, settings: { ...current.settings, [field]: value } }))
                }} />
            </label>
          )
        })}
      </fieldset>
      {(error || save.isError) && <p role="alert" className="text-red-700">{error || save.error?.message}</p>}
      {save.isSuccess && <p role="status" className="text-green-800">Информация о компании сохранена.</p>}
      <button type="submit" className={saveClass} disabled={save.isPending}>
        {save.isPending ? 'Сохраняем…' : 'Сохранить информацию о компании'}
      </button>
    </form>
  )
}

function NewsForm({ initial }: { initial: NewsRecord }) {
  const [draft, setDraft] = useState(initial)
  const [error, setError] = useState('')
  const queryClient = useQueryClient()
  const save = useMutation({
    mutationFn: saveNews,
    onSuccess: (record) => {
      queryClient.setQueryData(newsQuery.queryKey, record)
      setDraft(record)
    },
  })

  function update(patch: Partial<NewsRecord>) {
    setError('')
    save.reset()
    setDraft((current) => ({ ...current, ...patch }))
  }

  function updateItem(id: string, patch: Partial<NewsItem>) {
    update({ items: draft.items.map((item) => item.id === id ? { ...item, ...patch } : item) })
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (save.isPending) return
    const title = draft.title.trim()
    const items = draft.items.map((item) => ({
      ...item, title: item.title.trim(), summary: item.summary.trim(), href: item.href.trim(),
    }))
    if (!title) {
      setError('Заполните заголовок блока.')
      return
    }
    const invalid = items.findIndex((item) =>
      !item.title || !item.summary || !isNewsDate(item.date) || (item.href && !isHeaderLink(item.href)))
    if (invalid >= 0) {
      setError(`Проверьте название, текст, дату и ссылку новости №${invalid + 1}.`)
      return
    }
    setError('')
    save.mutate({ ...draft, title, items })
  }

  return (
    <form className="max-w-3xl space-y-4" onSubmit={submit}>
      <fieldset disabled={save.isPending} className="space-y-4">
        <label className="block text-sm font-medium">Заголовок блока
          <input required className={inputClass} maxLength={80} value={draft.title}
            onChange={(event) => update({ title: event.currentTarget.value })} />
        </label>
        {draft.items.map(({ id, title, summary, date, href }, index) => (
          <fieldset key={id} className="space-y-3 rounded-md border border-slate-200 p-4">
            <legend className="px-1 text-sm font-medium">Новость {index + 1}</legend>
            <label className="block text-sm font-medium">Название
              <input required className={inputClass} maxLength={newsTitleLimit} value={title}
                onChange={(event) => updateItem(id, { title: event.currentTarget.value })} />
            </label>
            <label className="block text-sm font-medium">Краткий текст
              <textarea required rows={3} className={inputClass} maxLength={newsSummaryLimit} value={summary}
                onChange={(event) => updateItem(id, { summary: event.currentTarget.value })} />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm font-medium">Дата
                <input required type="date" className={inputClass} value={date}
                  onChange={(event) => updateItem(id, { date: event.currentTarget.value })} />
              </label>
              <label className="block text-sm font-medium">Ссылка на публикацию
                <input className={inputClass} placeholder="Необязательно" maxLength={headerLinkMaxLength} value={href}
                  onChange={(event) => updateItem(id, { href: event.currentTarget.value })} />
              </label>
            </div>
            <button type="button" className={secondaryClass}
              onClick={() => update({ items: draft.items.filter((item) => item.id !== id) })}>Убрать из списка</button>
          </fieldset>
        ))}
        <button type="button" className={secondaryClass} disabled={draft.items.length >= newsItemLimit}
          onClick={() => update({ items: [...draft.items, { id: crypto.randomUUID(), title: '', summary: '', date: '', href: '' }] })}>
          Добавить новость
        </button>
        {draft.items.length >= newsItemLimit && <p className="text-sm text-slate-600">Можно добавить до {newsItemLimit} новостей.</p>}
      </fieldset>
      {(error || save.isError) && <p role="alert" className="text-red-700">{error || save.error?.message}</p>}
      {save.isSuccess && <p role="status" className="text-green-800">Новости сохранены.</p>}
      <button type="submit" className={saveClass} disabled={save.isPending}>
        {save.isPending ? 'Сохраняем…' : 'Сохранить новости'}
      </button>
    </form>
  )
}

export function CompanyEditor() {
  const query = useQuery(companyOverviewQuery)
  if (query.data) return <CompanyForm initial={query.data} />
  if (query.isPending) return <p role="status">Загружаем настройки…</p>
  return <EditorError error={query.error} retry={() => void query.refetch()} />
}

export function NewsEditor() {
  const query = useQuery(newsQuery)
  if (query.data) return <NewsForm initial={query.data} />
  if (query.isPending) return <p role="status">Загружаем новости…</p>
  return <EditorError error={query.error} retry={() => void query.refetch()} />
}

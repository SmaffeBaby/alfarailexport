import { useState, type FormEvent, type ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { headerImages, headerImageSrc } from '../assets/header'
import { CompanyEditor, NewsEditor } from '../components/admin/company-news-editors/company-news-editors'
import { ContactsEditor, FooterEditor } from '../components/admin/contacts-footer-editors/contacts-footer-editors'
import { GeographyEditor } from '../components/admin/geography-editor/geography-editor'
import { HomeFeatureEditor } from '../components/admin/home-feature-editor/home-feature-editor'
import { SvgSourceInput } from '../components/admin/svg-source-input/svg-source-input'
import { WagonAlbumEditor } from '../components/admin/wagon-album-editor/wagon-album-editor'
import { QuoteEditor, WorkTypesEditor } from '../components/admin/work-quote-editors/work-quote-editors'
import { useSession } from '../composables/use-session'
import { headerQuery, publicHeaderQuery } from '../queries/header'
import { invalidatePublicMedia } from '../queries/public-media'
import { saveHeader } from '../services/header'
import { supabase } from '../services/supabase'
import type { HeaderLink, HeaderRecord, HeaderSettings } from '../types/header'
import type { AdminSection } from '../types/home-feature'
import {
  headerFields, headerLabelMaxLength, headerLinkMaxLength, isHeaderLink, isSvg, isSvgSource, svgMaxBytes,
} from '../utils/header-settings'

const inputClass = 'mt-1 w-full rounded-md border border-slate-400 bg-white px-3 py-2 text-sm'
const buttonClass = 'cursor-pointer rounded-md bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-700 disabled:cursor-default disabled:opacity-60'
const secondaryButtonClass = 'cursor-pointer rounded-md border border-slate-400 px-3 py-2 hover:bg-slate-100 disabled:cursor-default disabled:opacity-60'

function AdminCard({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto mt-12 max-w-md px-4">
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h1 className="mb-4 text-2xl font-semibold">Админка</h1>
        {children}
      </section>
      <Link to="/" className="mt-4 inline-block underline">На сайт</Link>
    </main>
  )
}

function Login() {
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending || !supabase) return
    const form = new FormData(event.currentTarget)
    setPending(true)
    setError('')

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: String(form.get('email')).trim(),
        password: String(form.get('password')),
      })
      if (error) {
        setError(error.code === 'invalid_credentials'
          ? 'Проверьте электронную почту и пароль.'
          : 'Не удалось войти. Проверьте подключение и статус аккаунта в Supabase.')
      }
    } catch {
      setError('Не удалось подключиться к Supabase.')
    } finally {
      setPending(false)
    }
  }

  return (
    <AdminCard>
      <form className="space-y-4" onSubmit={(event) => void signIn(event)}>
        <label className="block">Электронная почта
          <input className={inputClass} name="email" type="email" autoComplete="username" required />
        </label>
        <label className="block">Пароль
          <input className={inputClass} name="password" type="password" autoComplete="current-password" required />
        </label>
        {error && <p role="alert" className="text-red-700">{error}</p>}
        <button className={buttonClass} type="submit" disabled={pending}>{pending ? 'Вход…' : 'Войти'}</button>
      </form>
    </AdminCard>
  )
}

function HeaderForm({ initial }: { initial: HeaderRecord }) {
  const [draft, setDraft] = useState(initial)
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState(false)
  const queryClient = useQueryClient()
  const save = useMutation({
    mutationFn: saveHeader,
    onSuccess: async (record) => {
      queryClient.setQueryData(headerQuery.queryKey, record)
      setDraft(record)
      await invalidatePublicMedia(queryClient, publicHeaderQuery.queryKey)
    },
    onError: (error) => setError(error.message),
  })

  function update<Field extends keyof HeaderSettings>(field: Field, value: HeaderSettings[Field]) {
    save.reset()
    setError('')
    setDraft((current) => ({ ...current, settings: { ...current.settings, [field]: value } }))
  }

  function updateLink(id: string, field: 'label' | 'href', value: string) {
    update('additionalLinks', draft.settings.additionalLinks.map((link) =>
      link.id === id ? { ...link, [field]: value } : link))
  }

  function addLink() {
    const link: HeaderLink = { id: crypto.randomUUID(), label: '', href: '' }
    update('additionalLinks', [...draft.settings.additionalLinks, link])
  }

  async function upload(field: (typeof headerImages)[number]['id'], file: File) {
    setUploading(true)
    save.reset()
    setError('')
    try {
      if (file.size > svgMaxBytes) throw new Error('Размер файла SVG должен быть не больше 64 КБ.')
      const source = (await file.text()).trim()
      if (!isSvg(source)) throw new Error('Выберите корректный файл SVG.')
      update(field, source)
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Не удалось прочитать файл.')
    } finally {
      setUploading(false)
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (save.isPending || uploading) return
    const settings = { ...draft.settings }

    for (const field of headerFields) {
      const value = settings[field.id].trim()
      if (!value || ('link' in field && !isHeaderLink(value)) || (field.id === 'phone' && !/\d/u.test(value))) {
        setError(`Проверьте поле «${field.label}».`)
        return
      }
      settings[field.id] = value
    }

    for (const image of headerImages) {
      const source = settings[image.id].trim()
      if (source && !isSvgSource(source)) {
        setError(`Проверьте поле «${image.label}». Нужен корректный SVG размером до 64 КБ.`)
        return
      }
      settings[image.id] = source
    }

    const links = settings.additionalLinks.map((link) => ({
      ...link, label: link.label.trim(), href: link.href.trim(),
    }))
    const invalidLink = links.findIndex(({ label, href }) =>
      !label || label.length > headerLabelMaxLength || !isHeaderLink(href))
    if (invalidLink !== -1) {
      setError(`Проверьте название и ссылку дополнительного пункта №${invalidLink + 1}.`)
      return
    }

    settings.additionalLinks = links
    setError('')
    save.mutate({ revision: draft.revision, settings })
  }

  return (
    <form onSubmit={submit} className="max-w-3xl space-y-6">
      <fieldset disabled={save.isPending || uploading} className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          {headerFields.map((field) => (
            <label key={field.id} className="block text-sm font-medium">{field.label}
              <input className={inputClass} required autoComplete="off"
                type={field.id === 'phone' ? 'tel' : 'text'}
                maxLength={'link' in field ? headerLinkMaxLength : headerLabelMaxLength}
                value={draft.settings[field.id]} onChange={(event) => update(field.id, event.currentTarget.value)} />
            </label>
          ))}
        </div>
        <section aria-labelledby="additional-header-links">
          <h2 id="additional-header-links" className="text-lg font-semibold">Дополнительные пункты меню</h2>
          <p className="mt-1 text-sm text-slate-600">Добавляются после основных пунктов и доступны в поиске по меню.</p>
          {draft.settings.additionalLinks.map((link, index) => (
            <fieldset key={link.id} className="mt-3 rounded-md border border-slate-200 p-4">
              <legend className="px-1 text-sm font-medium">Пункт {index + 1}</legend>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-medium">Название
                  <input className={inputClass} required autoComplete="off" maxLength={headerLabelMaxLength}
                    value={link.label} onChange={(event) => updateLink(link.id, 'label', event.currentTarget.value)} />
                </label>
                <label className="block text-sm font-medium">Ссылка
                  <input className={inputClass} required autoComplete="off" maxLength={headerLinkMaxLength}
                    value={link.href} onChange={(event) => updateLink(link.id, 'href', event.currentTarget.value)} />
                </label>
              </div>
              <button type="button" className="mt-3 cursor-pointer text-sm text-red-700 underline"
                aria-label={`Удалить пункт ${index + 1}`}
                onClick={() => update('additionalLinks', draft.settings.additionalLinks.filter(({ id }) => id !== link.id))}>
                Удалить пункт
              </button>
            </fieldset>
          ))}
          <button type="button" className={secondaryButtonClass + ' mt-3 text-sm'} onClick={addLink}>
            Добавить пункт меню
          </button>
        </section>
        <section>
          <h2 className="text-lg font-semibold">SVG</h2>
          <p className="mt-1 text-sm text-slate-600">Загрузите файл до 64 КБ или вставьте SVG-код. Пустое поле возвращает изображение из макета.</p>
          <div className="mt-3 grid gap-4">
            {headerImages.map((image) => {
              const source = draft.settings[image.id].trim()
              return (
                <div key={image.id} className="rounded-md border border-slate-200 p-4">
                  <div className="flex items-center justify-between gap-4">
                    <label className="text-sm font-medium" htmlFor={image.id}>{image.label}</label>
                    {(!source || isSvgSource(source)) && (
                      <img src={headerImageSrc(image, source)} alt="" className="max-h-12 max-w-36 object-contain"
                        width={image.width} height={image.height} />
                    )}
                  </div>
                  <SvgSourceInput id={image.id} className={inputClass + ' resize-y font-mono'}
                    value={draft.settings[image.id]} onChange={(value) => update(image.id, value)} />
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
                    <input type="file" accept=".svg,image/svg+xml" aria-label={`Загрузить SVG — ${image.label}`}
                      className="max-w-full file:mr-2 file:cursor-pointer file:rounded-md file:border file:border-slate-400 file:px-3 file:py-2"
                      onChange={(event) => {
                        const file = event.currentTarget.files?.[0]
                        event.currentTarget.value = ''
                        if (file) void upload(image.id, file)
                      }} />
                    {source && (
                      <button type="button" className="cursor-pointer underline" onClick={() => update(image.id, '')}>
                        Вернуть SVG из макета
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      </fieldset>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      {save.isSuccess && <p role="status" className="text-green-800">Хедер сохранён.</p>}
      <button className={buttonClass} type="submit" disabled={save.isPending || uploading}>
        {save.isPending ? 'Сохраняем…' : 'Сохранить хедер'}
      </button>
    </form>
  )
}

function HeaderEditor() {
  const header = useQuery(headerQuery)
  if (header.isPending) return <p role="status">Загружаем настройки…</p>
  if (header.isError && !header.data) return (
    <div>
      <p role="alert">{header.error.message}</p>
      <button type="button" className={secondaryButtonClass + ' mt-3'} onClick={() => void header.refetch()}>Повторить</button>
    </div>
  )
  return <HeaderForm initial={header.data} />
}

export function Admin({ section }: { section?: AdminSection }) {
  const session = useSession()
  const [signOutError, setSignOutError] = useState('')
  const [signingOut, setSigningOut] = useState(false)

  async function signOut() {
    setSigningOut(true)
    setSignOutError('')
    try {
      const result = await supabase?.auth.signOut({ scope: 'local' })
      if (result?.error) throw result.error
    } catch {
      setSignOutError('Не удалось выйти. Попробуйте ещё раз.')
    } finally {
      setSigningOut(false)
    }
  }

  if (!supabase) return <AdminCard><p role="alert">Подключение к Supabase не настроено.</p></AdminCard>
  if (session === undefined) return <AdminCard><p role="status">Проверяем вход…</p></AdminCard>
  if (!session) return <Login />

  const signOutButton = (
    <button className={secondaryButtonClass} type="button" disabled={signingOut} onClick={() => void signOut()}>
      {signingOut ? 'Выходим…' : 'Выйти'}
    </button>
  )
  const signOutFeedback = signOutError && <p role="alert" className="text-red-700">{signOutError}</p>

  if (session.user.app_metadata.role !== 'admin') {
    return <AdminCard><p className="mb-4">У этой учётной записи нет доступа к админке.</p>{signOutButton}{signOutFeedback}</AdminCard>
  }

  const sectionNames = {
    services: 'Услуги', home: 'Первый экран', 'wagon-album': 'Альбом вагонов', geography: 'География деятельности',
    'work-types': 'Типы работ', quote: 'Расчет стоимости', company: 'О компании', news: 'Новости',
    contacts: 'Контакты', footer: 'Футер',
  }
  const sectionName = section ? sectionNames[section] : 'Хедер'
  const editorKey = `${session.user.id}:${section ?? 'header'}`
  const sectionLink = 'block rounded-md px-3 py-2 hover:bg-slate-100 aria-[current=page]:bg-slate-200'

  return (
    <div className="min-h-dvh bg-white md:grid md:grid-cols-[230px_minmax(0,1fr)]">
      <aside className="border-b border-slate-200 bg-slate-50 p-5 md:border-r md:border-b-0">
        <Link to="/" className="text-sm underline">На сайт</Link>
        <nav className="mt-6" aria-label="Разделы админки">
          <h2 className="mb-2 font-semibold">Элементы</h2>
          <Link to="/admin" search={{}} activeOptions={{ exact: true, explicitUndefined: true, includeSearch: true }}
            aria-current={section ? undefined : 'page'} className={sectionLink}>Хедер</Link>
          <Link to="/admin" search={{ section: 'home' }} activeOptions={{ exact: true, includeSearch: true }}
            aria-current={section === 'home' ? 'page' : undefined} className={sectionLink}>Первый экран</Link>
          <Link to="/admin" search={{ section: 'services' }} activeOptions={{ exact: true, includeSearch: true }}
            aria-current={section === 'services' ? 'page' : undefined} className={sectionLink}>Услуги</Link>
          <Link to="/admin" search={{ section: 'wagon-album' }} activeOptions={{ exact: true, includeSearch: true }}
            aria-current={section === 'wagon-album' ? 'page' : undefined} className={sectionLink}>Альбом вагонов</Link>
          <Link to="/admin" search={{ section: 'geography' }} activeOptions={{ exact: true, includeSearch: true }}
            aria-current={section === 'geography' ? 'page' : undefined} className={sectionLink}>География деятельности</Link>
          <Link to="/admin" search={{ section: 'work-types' }} activeOptions={{ exact: true, includeSearch: true }}
            aria-current={section === 'work-types' ? 'page' : undefined} className={sectionLink}>Типы работ</Link>
          <Link to="/admin" search={{ section: 'quote' }} activeOptions={{ exact: true, includeSearch: true }}
            aria-current={section === 'quote' ? 'page' : undefined} className={sectionLink}>Расчет стоимости</Link>
          <Link to="/admin" search={{ section: 'company' }} activeOptions={{ exact: true, includeSearch: true }}
            aria-current={section === 'company' ? 'page' : undefined} className={sectionLink}>О компании</Link>
          <Link to="/admin" search={{ section: 'news' }} activeOptions={{ exact: true, includeSearch: true }}
            aria-current={section === 'news' ? 'page' : undefined} className={sectionLink}>Новости</Link>
          <Link to="/admin" search={{ section: 'contacts' }} activeOptions={{ exact: true, includeSearch: true }}
            aria-current={section === 'contacts' ? 'page' : undefined} className={sectionLink}>Контакты</Link>
          <Link to="/admin" search={{ section: 'footer' }} activeOptions={{ exact: true, includeSearch: true }}
            aria-current={section === 'footer' ? 'page' : undefined} className={sectionLink}>Футер</Link>
        </nav>
      </aside>
      <main className="min-w-0 p-5 md:p-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-semibold">{sectionName}</h1>
          {signOutButton}
        </div>
        {signOutFeedback}
        {section === 'wagon-album' && <WagonAlbumEditor key={editorKey} />}
        {section === 'geography' && <GeographyEditor key={editorKey} />}
        {section === 'work-types' && <WorkTypesEditor key={editorKey} />}
        {section === 'quote' && <QuoteEditor key={editorKey} userId={session.user.id} />}
        {section === 'company' && <CompanyEditor key={editorKey} />}
        {section === 'news' && <NewsEditor key={editorKey} />}
        {section === 'contacts' && <ContactsEditor key={editorKey} />}
        {section === 'footer' && <FooterEditor key={editorKey} />}
        {(section === 'home' || section === 'services') && <HomeFeatureEditor key={editorKey} section={section} />}
        {!section && <HeaderEditor key={editorKey} />}
      </main>
    </div>
  )
}

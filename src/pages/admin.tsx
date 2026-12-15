import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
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
  defaultHeader, headerFields, headerLabelMaxLength, headerLinkMaxLength, isHeaderLink, isSvg, isSvgSource, svgMaxBytes,
} from '../utils/header-settings'
import './admin-sidebar.css'

const inputClass = 'mt-1 w-full rounded-md border border-slate-400 bg-white px-3 py-2 text-sm'
const buttonClass = 'cursor-pointer rounded-md bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-700 disabled:cursor-default disabled:opacity-60'
const secondaryButtonClass = 'cursor-pointer rounded-md border border-slate-400 px-3 py-2 hover:bg-slate-100 disabled:cursor-default disabled:opacity-60'

const sectionNames = {
  header: 'Хедер',
  home: 'Первый экран',
  services: 'Услуги',
  'wagon-album': 'Альбом вагонов',
  geography: 'География деятельности',
  'work-types': 'Типы работ',
  quote: 'Расчет стоимости',
  company: 'О компании',
  news: 'Новости',
  contacts: 'Контакты',
  footer: 'Футер',
} satisfies Record<AdminSection | 'header', string>

const homeSections = [
  'home', 'services', 'wagon-album', 'geography', 'work-types', 'quote', 'company', 'news', 'contacts',
] as const satisfies readonly AdminSection[]

const sectionIcons = {
  header: 'M3 5h18v14H3z M3 9h18',
  home: 'm3 10 9-7 9 7v10H3z M9 20v-6h6v6',
  services: 'M3 7h18v13H3z M8 7V4h8v3 M3 12h18 M10 12v2h4v-2',
  'wagon-album': 'M3 6h13v11H3z M16 9h3l2 4v4h-5 M5 19h2m10 0h2',
  geography: 'M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  'work-types': 'M15 5a5 5 0 0 0-6 6l-5 5a2.8 2.8 0 0 0 4 4l5-5a5 5 0 0 0 6-6l-3 3-3-3z',
  quote: 'M5 3h14v18H5z M8 7h8 M8 11h1m6 0h1m-8 3h1m6 0h1m-8 3h1m6 0h1',
  company: 'M4 21V7l8-4v18 M12 9h8v12 M2 21h20 M7 9h1m-1 4h1m-1 4h1m7-4h2m-2 4h2',
  news: 'M4 4h16v16H4z M8 8h8 M8 12h8 M8 16h5',
  contacts: 'M3 5h18v14H3z m0 1 9 7 9-7',
  footer: 'M3 5h18v14H3z M3 15h18',
} satisfies Record<keyof typeof sectionNames, string>

function AdminSectionLinks({ items, activeSection }: {
  items: readonly (keyof typeof sectionNames)[]
  activeSection: keyof typeof sectionNames
}) {
  return (
    <ul className="admin-sidebar__tree">
      {items.map((item) => (
        <li key={item}>
          <Link to="/admin" search={{ section: item === 'header' ? undefined : item }}
            activeOptions={{ exact: true, explicitUndefined: true, includeSearch: true }}
            aria-current={activeSection === item ? 'page' : undefined}
            className="admin-sidebar__item">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
              strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={sectionIcons[item]} />
            </svg>
            {sectionNames[item]}
          </Link>
        </li>
      ))}
    </ul>
  )
}

function AdminSidebarLogo() {
  const { data } = useQuery(headerQuery)
  const { logoSvg, logoLabel } = data?.settings ?? defaultHeader
  const [logo] = headerImages

  return (
    <div className="admin-sidebar__brand">
      <img src={headerImageSrc(logo, logoSvg)} alt={logoLabel} width={logo.width} height={logo.height} />
    </div>
  )
}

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
  const editorPane = useRef<HTMLElement>(null)

  useEffect(() => {
    editorPane.current?.scrollTo(0, 0)
  }, [section])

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

  if (session.user.app_metadata.role !== 'admin') {
    return (
      <AdminCard>
        <p className="mb-4">У этой учётной записи нет доступа к админке.</p>
        <button className={secondaryButtonClass} type="button" disabled={signingOut} onClick={() => void signOut()}>
          {signingOut ? 'Выходим…' : 'Выйти'}
        </button>
        {signOutError && <p role="alert" className="text-red-700">{signOutError}</p>}
      </AdminCard>
    )
  }

  const activeSection = section ?? 'header'
  const isHomeSection = homeSections.some((item) => activeSection === item)
  const sectionName = sectionNames[activeSection]
  const editorKey = `${session.user.id}:${section ?? 'header'}`

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <Link to="/" className="admin-sidebar__button">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
            strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m10 5-7 7 7 7M3 12h18" />
          </svg>
          На сайт
        </Link>
        <AdminSidebarLogo />
        <nav className="admin-sidebar__nav" aria-label="Разделы админки">
          <details open={isHomeSection} data-active={isHomeSection || undefined}>
            <summary className="admin-sidebar__heading">
              Главная страница
              <span className="admin-sidebar__chevron" aria-hidden="true" />
            </summary>
            <AdminSectionLinks items={homeSections} activeSection={activeSection} />
          </details>
          <details open={!isHomeSection} data-active={!isHomeSection || undefined}>
            <summary className="admin-sidebar__heading">
              Общие элементы
              <span className="admin-sidebar__chevron" aria-hidden="true" />
            </summary>
            <AdminSectionLinks items={['header', 'footer']} activeSection={activeSection} />
          </details>
        </nav>
        <div className="admin-sidebar__footer">
          {signOutError && <p role="alert" className="mb-2 text-sm text-red-300">{signOutError}</p>}
          <button className="admin-sidebar__button" type="button" disabled={signingOut} onClick={() => void signOut()}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
              strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M10 4H4v16h6 M9 12h11m-4-4 4 4-4 4" />
            </svg>
            {signingOut ? 'Выходим…' : 'Выйти'}
          </button>
        </div>
      </aside>
      <main ref={editorPane} tabIndex={0} aria-labelledby="admin-editor-title"
        className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain p-5 md:p-8">
        <h1 id="admin-editor-title" className="mb-5 text-2xl font-semibold">{sectionName}</h1>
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

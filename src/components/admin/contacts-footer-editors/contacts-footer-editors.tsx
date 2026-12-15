import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { headerImageSrc, headerImages } from '../../../assets/header'
import { contactsQuery, footerQuery, publicFooterQuery } from '../../../queries/contacts-footer'
import { headerQuery, publicHeaderQuery } from '../../../queries/header'
import { invalidatePublicMedia } from '../../../queries/public-media'
import { saveContacts, saveFooter } from '../../../services/contacts-footer'
import type { HeaderRecord } from '../../../types/header'
import {
  contactFieldNames, contactFields, footerFieldNames, footerFields, footerGroupNames, footerLinkGroups,
  footerLinkLimit, isContactEmail, isContactPhone, isYandexMapUrl, type ContactsRecord, type FooterLink, type FooterRecord,
} from '../../../utils/contacts-footer'
import { headerLabelMaxLength, headerLinkMaxLength, isHeaderLink, isSvg, svgMaxBytes } from '../../../utils/header-settings'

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

function ContactsForm({ initial, header }: { initial: ContactsRecord; header: HeaderRecord }) {
  const [draft, setDraft] = useState(initial)
  const [phone, setPhone] = useState(header.settings.phone)
  const [savedPhone, setSavedPhone] = useState({ value: header.settings.phone, revision: header.revision })
  const [error, setError] = useState('')
  const queryClient = useQueryClient()
  const save = useMutation({
    mutationFn: saveContacts,
    onSuccess: async (record, variables) => {
      await queryClient.cancelQueries({ queryKey: contactsQuery.queryKey })
      queryClient.setQueryData(contactsQuery.queryKey, record)
      setDraft(record)
      if (variables.phone !== null) {
        setSavedPhone({ value: variables.phone, revision: variables.headerRevision + 1 })
        setPhone(variables.phone)
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: headerQuery.queryKey }),
          invalidatePublicMedia(queryClient, publicHeaderQuery.queryKey),
        ])
      } else {
        setSavedPhone({ value: header.settings.phone, revision: header.revision })
        setPhone(header.settings.phone)
      }
    },
  })

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (save.isPending) return
    const settings = { ...draft.settings }
    for (const field of contactFieldNames) settings[field] = settings[field].trim()
    const cleanedPhone = phone.trim()
    const changedPhone = cleanedPhone !== savedPhone.value
    if (!settings.title || !settings.address || !isContactEmail(settings.email) || (changedPhone && !isContactPhone(cleanedPhone))) {
      setError('Проверьте заголовок, адрес, телефон и электронную почту.')
      return
    }
    if (!isYandexMapUrl(settings.mapLink) || !isYandexMapUrl(settings.mapWidget, true)) {
      setError('Укажите ссылку на адрес в Яндекс Картах и HTTPS-адрес виджета Яндекс Карт из поля src.')
      return
    }
    setError('')
    save.mutate({ record: { ...draft, settings }, phone: changedPhone ? cleanedPhone : null, headerRevision: savedPhone.revision })
  }

  function renderField(field: keyof ContactsRecord['settings']) {
    const { label, type, limit } = contactFields[field]
    return (
      <label key={field} className={`block text-sm font-medium ${field === 'email' ? '' : 'sm:col-span-2'}`}>{label}
        <input required type={type} className={inputClass} maxLength={limit} value={draft.settings[field]}
          onChange={(event) => {
            const value = event.currentTarget.value
            setError('')
            save.reset()
            setDraft((current) => ({ ...current, settings: { ...current.settings, [field]: value } }))
          }} />
      </label>
    )
  }

  return (
    <form className="max-w-3xl space-y-4" onSubmit={submit}>
      <fieldset disabled={save.isPending} className="grid gap-4 sm:grid-cols-2">
        {renderField('title')}
        {renderField('address')}
        {renderField('email')}
        <label className="block text-sm font-medium">Телефон
          <input required type="tel" className={inputClass} maxLength={40} value={phone}
            onChange={(event) => {
              setError('')
              save.reset()
              setPhone(event.currentTarget.value)
            }} />
          <span className="mt-1 block font-normal text-slate-600">Этот номер используется в хедере, контактах и футере.</span>
        </label>
        {renderField('mapLink')}
        {renderField('mapWidget')}
      </fieldset>
      {(error || save.isError) && <p role="alert" className="text-red-700">{error || save.error?.message}</p>}
      {save.isSuccess && <p role="status" className="text-green-800">Контакты сохранены.</p>}
      <button type="submit" className={saveClass} disabled={save.isPending}>
        {save.isPending ? 'Сохраняем…' : 'Сохранить контакты'}
      </button>
    </form>
  )
}

export function ContactsEditor() {
  const contacts = useQuery(contactsQuery)
  const header = useQuery(headerQuery)
  if (contacts.data && header.data) return <ContactsForm initial={contacts.data} header={header.data} />
  const error = contacts.error ?? header.error
  if (error) return <EditorError error={error} retry={() => { void contacts.refetch(); void header.refetch() }} />
  return <p role="status">Загружаем настройки…</p>
}

function FooterForm({ initial, brandLogo }: { initial: FooterRecord; brandLogo: string }) {
  const [draft, setDraft] = useState(initial)
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState(false)
  const queryClient = useQueryClient()
  const save = useMutation({
    mutationFn: saveFooter,
    onSuccess: async (record) => {
      await queryClient.cancelQueries({ queryKey: footerQuery.queryKey })
      queryClient.setQueryData(footerQuery.queryKey, record)
      setDraft(record)
      await invalidatePublicMedia(queryClient, publicFooterQuery.queryKey)
    },
  })

  function update(patch: Partial<FooterRecord['settings']>) {
    setError('')
    save.reset()
    setDraft((current) => ({ ...current, settings: { ...current.settings, ...patch } }))
  }

  function editLink(group: (typeof footerGroupNames)[number], id: string, patch: Partial<FooterLink>) {
    update({ [group]: draft.settings[group].map((link) => link.id === id ? { ...link, ...patch } : link) })
  }

  async function uploadLogo(file: File) {
    setUploading(true)
    setError('')
    save.reset()
    try {
      if (file.size > svgMaxBytes) throw new Error('Выберите логотип SVG размером до 64 КБ.')
      const source = (await file.text()).trim()
      if (!isSvg(source)) throw new Error('Выберите корректный файл SVG.')
      update({ logoSvg: source })
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Не удалось прочитать логотип.')
    } finally {
      setUploading(false)
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (save.isPending || uploading) return
    const settings = { ...draft.settings }
    for (const field of footerFieldNames) settings[field] = settings[field].trim()
    for (const field of ['logoHref', 'developerHref'] as const) {
      if (settings[field] && !isHeaderLink(settings[field])) {
        setError(`Проверьте поле «${footerFields[field].label}».`)
        return
      }
    }
    for (const group of footerGroupNames) {
      settings[group] = settings[group].map((link) => ({ ...link, label: link.label.trim(), href: link.href.trim() }))
      const invalid = settings[group].findIndex((link) => !link.label || (link.href && !isHeaderLink(link.href)))
      if (invalid >= 0) {
        setError(`Проверьте название и ссылку пункта №${invalid + 1} в группе «${footerLinkGroups[group]}».`)
        return
      }
    }
    setError('')
    save.mutate({ ...draft, settings })
  }

  return (
    <form className="max-w-3xl space-y-4" onSubmit={submit}>
      <fieldset disabled={save.isPending || uploading} className="space-y-5">
        <section className="space-y-3" aria-labelledby="footer-logo-editor-title">
          <h2 className="text-lg font-semibold" id="footer-logo-editor-title">Логотип</h2>
          <img src={headerImageSrc(headerImages[0], draft.settings.logoSvg || brandLogo)} alt="Предпросмотр логотипа"
            className="max-h-24 max-w-52 object-contain" />
          <label className="block text-sm font-medium">Загрузить SVG до 64 КБ
            <input type="file" accept=".svg,image/svg+xml" className={inputClass} onChange={(event) => {
              const file = event.currentTarget.files?.[0]
              event.currentTarget.value = ''
              if (file) void uploadLogo(file)
            }} />
          </label>
          {draft.settings.logoSvg && (
            <button type="button" className={secondaryClass} onClick={() => update({ logoSvg: '' })}>Использовать логотип хедера</button>
          )}
        </section>
        <div className="grid gap-4 sm:grid-cols-2">
          {footerFieldNames.map((field) => (
            <label className="block text-sm font-medium" key={field}>{footerFields[field].label}
              <input className={inputClass} maxLength={footerFields[field].limit} value={draft.settings[field]}
                onChange={(event) => update({ [field]: event.currentTarget.value })} />
            </label>
          ))}
        </div>
        {footerGroupNames.map((group) => (
          <fieldset key={group} className="space-y-3 rounded-md border border-slate-200 p-4">
            <legend className="px-1 text-sm font-semibold">{footerLinkGroups[group]}</legend>
            {draft.settings[group].map(({ id, label, href }, index) => (
              <fieldset key={id} className="space-y-2">
                <legend className="text-sm font-medium">Пункт {index + 1}</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  <label className="block text-sm">Название
                    <input required className={inputClass} maxLength={headerLabelMaxLength} value={label}
                      onChange={(event) => editLink(group, id, { label: event.currentTarget.value })} />
                  </label>
                  <label className="block text-sm">Ссылка
                    <input className={inputClass} maxLength={headerLinkMaxLength} value={href}
                      onChange={(event) => editLink(group, id, { href: event.currentTarget.value })} />
                  </label>
                </div>
                <button type="button" className={secondaryClass} onClick={() =>
                  update({ [group]: draft.settings[group].filter((link) => link.id !== id) })}>Убрать пункт</button>
              </fieldset>
            ))}
            <button type="button" className={secondaryClass} disabled={draft.settings[group].length >= footerLinkLimit}
              onClick={() => update({ [group]: [...draft.settings[group], { id: crypto.randomUUID(), label: '', href: '' }] })}>
              Добавить пункт
            </button>
          </fieldset>
        ))}
        <p className="text-sm text-slate-600">Адрес, телефон и почта футера редактируются в разделе «Контакты».</p>
      </fieldset>
      {(error || save.isError) && <p role="alert" className="text-red-700">{error || save.error?.message}</p>}
      {save.isSuccess && <p role="status" className="text-green-800">Футер сохранён.</p>}
      <button type="submit" className={saveClass} disabled={save.isPending || uploading}>
        {uploading ? 'Читаем логотип…' : save.isPending ? 'Сохраняем…' : 'Сохранить футер'}
      </button>
    </form>
  )
}

export function FooterEditor() {
  const footer = useQuery(footerQuery)
  const header = useQuery(headerQuery)
  if (footer.data) return <FooterForm initial={footer.data} brandLogo={header.data?.settings.logoSvg ?? ''} />
  if (footer.error) return <EditorError error={footer.error} retry={() => void footer.refetch()} />
  return <p role="status">Загружаем настройки…</p>
}

import { rasterImageSrc } from "../../../services/site-image-storage"
import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import defaultPhoto from '../../../assets/wagon-album/wagon.png'
import { wagonCategoryCards } from '../../../assets/wagon-categories'
import { publicWagonAlbumQuery, wagonAlbumQuery } from '../../../queries/wagon-album'
import { invalidatePublicMedia } from '../../../queries/public-media'
import { saveWagonAlbum } from '../../../services/wagon-album'
import type { WagonAlbumRecord, WagonCategory, WagonCategoryCardId } from '../../../types/wagon-album'
import { headerLinkMaxLength, isHeaderLink } from '../../../utils/header-settings'
import { prepareSiteImage, siteImageAccept } from '../../../utils/site-image'
import { wagonCategoryLimit, wagonLabelLimit } from '../../../utils/wagon-album'
import { WagonCatalogEditor } from './wagon-catalog-editor'

const inputClass = 'mt-1 w-full rounded-md border border-slate-400 bg-white px-3 py-2 text-sm'
const buttonClass = 'cursor-pointer rounded-md bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-700 disabled:opacity-60'
const secondaryButtonClass = 'cursor-pointer rounded-md border border-slate-400 px-3 py-2 text-sm hover:bg-slate-100 disabled:opacity-60'

function WagonAlbumForm({ initial }: { initial: WagonAlbumRecord }) {
  const [draft, setDraft] = useState(initial)
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState(false)
  const queryClient = useQueryClient()
  const save = useMutation({
    mutationFn: saveWagonAlbum,
    onSuccess: async (album) => {
      queryClient.setQueryData(wagonAlbumQuery.queryKey, album)
      setDraft(album)
      await invalidatePublicMedia(queryClient, publicWagonAlbumQuery.queryKey)
    },
    onError: (error) => setError(error.message),
  })

  function update(patch: Partial<WagonAlbumRecord>) {
    setError('')
    save.reset()
    setDraft((current) => ({ ...current, ...patch }))
  }

  function editCategory(id: string, patch: Partial<WagonCategory>) {
    update({ categories: draft.categories.map((category) => category.id === id ? { ...category, ...patch } : category) })
  }

  function moveCategory(index: number, offset: number) {
    const categories = [...draft.categories]
    const [category] = categories.splice(index, 1)
    categories.splice(index + offset, 0, category)
    update({ categories })
  }

  function setCategoryPhoto(id: WagonCategoryCardId, photo: string) {
    const categoryPhotos = { ...draft.categoryPhotos }
    if (photo) categoryPhotos[id] = photo
    else delete categoryPhotos[id]
    update({ categoryPhotos })
  }

  async function pickPhoto(file: File, apply: (photo: string) => void) {
    setUploading(true)
    setError('')
    save.reset()
    try {
      apply(await prepareSiteImage(file))
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Не удалось подготовить фотографию.')
    } finally {
      setUploading(false)
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (save.isPending || uploading) return
    const categories = draft.categories.map(({ id, label, href }) => ({ id, label: label.trim(), href: href.trim() }))
    const invalid = categories.findIndex(({ label, href }) =>
      !label || label.length > wagonLabelLimit || (href && !isHeaderLink(href)))
    if (invalid >= 0) {
      setError(`Проверьте название и ссылку категории №${invalid + 1}.`)
      return
    }
    setError('')
    save.mutate({ ...draft, categories })
  }

  return (
    <form className="max-w-3xl space-y-6" onSubmit={submit}>
      <fieldset disabled={save.isPending || uploading} className="space-y-6">
        <section aria-labelledby="wagon-card-photos-heading">
          <h2 id="wagon-card-photos-heading" className="text-lg font-semibold">Изображения карточек вагонов</h2>
          <p className="mt-1 text-sm text-slate-600">JPG, PNG или WebP до 12 МБ.</p>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            {wagonCategoryCards.map(({ id, title, image }) => {
              const photo = draft.categoryPhotos[id]
              return (
                <fieldset key={id} className="min-w-0 rounded-md border border-slate-200 p-4">
                  <legend className="px-1 text-sm font-medium">{title}</legend>
                  <img src={rasterImageSrc(photo || image)} alt={`Предпросмотр — ${title}`}
                    className="aspect-video w-full rounded-md bg-slate-100 object-contain" loading="lazy" />
                  <label className="mt-2 block text-sm font-medium">Загрузить изображение
                    <input type="file" accept={siteImageAccept} className={inputClass}
                      onChange={(event) => {
                        const file = event.currentTarget.files?.[0]
                        event.currentTarget.value = ''
                        if (file) void pickPhoto(file, (source) => setCategoryPhoto(id, source))
                      }} />
                  </label>
                  {photo && (
                    <button type="button" className={secondaryButtonClass + ' mt-2'} onClick={() => setCategoryPhoto(id, '')}>
                      Вернуть изображение из макета
                    </button>
                  )}
                </fieldset>
              )
            })}
          </div>
        </section>

        <section aria-labelledby="wagon-categories-heading">
          <h2 id="wagon-categories-heading" className="text-lg font-semibold">Категории альбомов</h2>
          {draft.categories.map(({ id, label, href }, index) => (
            <fieldset key={id} className="mt-3 rounded-md border border-slate-200 p-4">
              <legend className="px-1 text-sm font-medium">Категория {index + 1}</legend>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-medium">Название
                  <input className={inputClass} required maxLength={wagonLabelLimit}
                    value={label} onChange={(event) => editCategory(id, { label: event.currentTarget.value })} />
                </label>
                <label className="text-sm font-medium">Ссылка на альбом
                  <input className={inputClass} maxLength={headerLinkMaxLength} placeholder="Необязательно"
                    value={href} onChange={(event) => editCategory(id, { href: event.currentTarget.value })} />
                </label>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <button type="button" className={secondaryButtonClass} disabled={index === 0}
                  aria-label={`Переместить категорию ${index + 1} вверх`} onClick={() => moveCategory(index, -1)}>Вверх</button>
                <button type="button" className={secondaryButtonClass} disabled={index === draft.categories.length - 1}
                  aria-label={`Переместить категорию ${index + 1} вниз`} onClick={() => moveCategory(index, 1)}>Вниз</button>
                <button type="button" className="cursor-pointer text-sm text-red-700 underline"
                  aria-label={`Удалить категорию ${index + 1}`}
                  onClick={() => update({ categories: draft.categories.filter((category) => category.id !== id) })}>Удалить</button>
              </div>
            </fieldset>
          ))}
          <button type="button" className={secondaryButtonClass + ' mt-3'} disabled={draft.categories.length >= wagonCategoryLimit}
            onClick={() => update({ categories: [...draft.categories, { id: crypto.randomUUID(), label: '', href: '' }] })}>
            Добавить категорию
          </button>
          {draft.categories.length >= wagonCategoryLimit && (
            <p className="mt-2 text-sm text-slate-600">Можно добавить до {wagonCategoryLimit} категорий.</p>
          )}
        </section>

        <section aria-labelledby="wagon-photo-heading" className="space-y-3">
          <h2 id="wagon-photo-heading" className="text-lg font-semibold">Фотография блока</h2>
          <img src={rasterImageSrc(draft.photo || defaultPhoto)} alt="Предпросмотр фотографии блока"
            className="max-h-56 max-w-full rounded-md bg-slate-100 object-contain" />
          <label className="block text-sm font-medium">Загрузить фотографию
            <input type="file" accept={siteImageAccept} className={inputClass}
              onChange={(event) => {
                const file = event.currentTarget.files?.[0]
                event.currentTarget.value = ''
                if (file) void pickPhoto(file, (photo) => update({ photo }))
              }} />
          </label>
          <p className="text-sm text-slate-600">JPG, PNG или WebP до 12 МБ.</p>
          {draft.photo && (
            <button type="button" className={secondaryButtonClass} onClick={() => update({ photo: '' })}>
              Вернуть фото из макета
            </button>
          )}
        </section>
      </fieldset>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      {save.isSuccess && <p role="status" className="text-green-800">Альбом вагонов сохранён.</p>}
      <button type="submit" className={buttonClass} disabled={save.isPending || uploading}>
        {uploading ? 'Готовим фотографию…' : save.isPending ? 'Сохраняем…' : 'Сохранить альбом вагонов'}
      </button>
    </form>
  )
}

export function WagonAlbumEditor() {
  const album = useQuery(wagonAlbumQuery)
  if (album.data) return <>
    <WagonCatalogEditor categories={album.data.categories} />
    <WagonAlbumForm initial={album.data} />
  </>
  if (album.isPending) return <p role="status">Загружаем настройки…</p>
  return (
    <div>
      <p role="alert">{album.error.message}</p>
      <button type="button" className={secondaryButtonClass + ' mt-3'} onClick={() => void album.refetch()}>Повторить</button>
    </div>
  )
}

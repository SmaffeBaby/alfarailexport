function pageButtons(current: number, total: number) {
  const visible = new Set([1, total, Math.max(1, current - 1), current, Math.min(total, current + 1)])
  if (current <= 2 && total >= 3) visible.add(3)
  if (current >= total - 1 && total >= 3) visible.add(total - 2)
  return [...visible].sort((a, b) => a - b).flatMap((page, index, pages) =>
    index > 0 && page - pages[index - 1] > 1 ? [`gap-${page}`, page] : [page])
}

export function WagonPagination({ page, pageCount, shownThrough, onPage, onMore }: {
  page: number
  pageCount: number
  shownThrough: number
  onPage: (page: number) => void
  onMore: () => void
}) {
  if (pageCount <= 1) return null
  return (
    <div className="wagon-catalog-pagination">
      <nav aria-label="Страницы каталога">
        {pageButtons(page, pageCount).map((item) => typeof item === 'number'
          ? <button type="button" key={item} aria-label={`Страница ${item}`}
            aria-current={page === item ? 'page' : undefined} onClick={() => onPage(item)}>{item}</button>
          : <span key={item} aria-hidden="true">…</span>)}
      </nav>
      {shownThrough < pageCount && <button className="wagon-catalog-more" type="button" onClick={onMore}>Загрузить ещё</button>}
    </div>
  )
}

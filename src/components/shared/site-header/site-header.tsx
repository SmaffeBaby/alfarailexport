import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { headerImages, headerImageSrc } from '../../../assets/header'
import { publicHeaderQuery } from '../../../queries/header'
import { defaultHeader, headerPhoneHref } from '../../../utils/header-settings'
import { wagonCatalogHref } from '../../../utils/wagon-catalog'
import './site-header.css'

const [logoImage, searchImage, companyImage] = headerImages

export function SiteHeader({ homeAnchors = false, compactOnScroll = false }: {
  homeAnchors?: boolean
  compactOnScroll?: boolean
}) {
  const { data } = useQuery(publicHeaderQuery)
  const header = data?.settings ?? defaultHeader
  const headerRef = useRef<HTMLElement>(null)
  const [hiddenOnScroll, setHiddenOnScroll] = useState(false)
  const [compact, setCompact] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [search, setSearch] = useState('')
  const resolveHref = (href: string) => homeAnchors && href.startsWith('#') ? `/${href}` : href

  useEffect(() => {
    const element = headerRef.current
    if (!element) return

    const root = document.documentElement
    let headerHeight = 0
    const updateHeaderHeight = () => {
      headerHeight = element.offsetHeight
      root.style.setProperty('--site-header-height', `${headerHeight}px`)
    }
    updateHeaderHeight()

    const getScrollY = () => Math.max(0, Math.min(window.scrollY, root.scrollHeight - root.clientHeight))
    let previousY = getScrollY()
    const handleScroll = () => {
      const currentY = getScrollY()
      if (compactOnScroll) {
        setCompact(currentY >= 64)
        return
      }
      const delta = currentY - previousY
      if (currentY > headerHeight && Math.abs(delta) < 6) return

      setHiddenOnScroll(currentY > headerHeight && delta > 0)
      previousY = currentY
    }

    const observer = new ResizeObserver(updateHeaderHeight)
    observer.observe(element)
    if (compactOnScroll) handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })

    return () => {
      window.removeEventListener('scroll', handleScroll)
      observer.disconnect()
      root.style.removeProperty('--site-header-height')
    }
  }, [compactOnScroll])

  const links = [
    { id: 'services', label: header.servicesLabel, href: header.servicesHref, indicator: false },
    { id: 'catalog', label: header.catalogLabel, href: wagonCatalogHref(header.catalogHref), indicator: false },
    { id: 'company', label: header.companyLabel, href: header.companyHref, indicator: true },
    { id: 'contacts', label: header.contactsLabel, href: header.contactsHref, indicator: false },
    ...header.additionalLinks.map((link) => ({ ...link, indicator: false })),
  ].map((link) => ({ ...link, href: resolveHref(link.href) }))
  const results = links.filter(({ label }) => label.toLocaleLowerCase('ru').includes(search.trim().toLocaleLowerCase('ru')))

  return (
    <header ref={headerRef} className="site-header" data-scroll-hidden={!compactOnScroll && hiddenOnScroll}
      data-compact-on-scroll={compactOnScroll} data-compact={compactOnScroll && compact}
      data-menu-open={menuOpen} data-search-open={searchOpen} onKeyDown={(event) => {
      if (event.key === 'Escape' && searchOpen) {
        setSearchOpen(false)
        document.getElementById('header-search-toggle')?.focus()
      }
    }}>
      <div className="site-header-row">
        <a className="site-header-logo" href={resolveHref(header.logoHref)}>
          <img src={headerImageSrc(logoImage, header.logoSvg)} alt={header.logoLabel}
            width={logoImage.width} height={logoImage.height} />
        </a>
        <button id="header-search-toggle" className="site-header-search" type="button" aria-label={header.searchLabel}
          aria-expanded={searchOpen} aria-controls="header-search" onClick={() => setSearchOpen(!searchOpen)}>
          <img src={headerImageSrc(searchImage, header.searchSvg)} alt="" width={searchImage.width} height={searchImage.height} />
        </button>
        <button className="site-header-menu" type="button" aria-expanded={menuOpen} aria-controls="header-navigation"
          onClick={() => setMenuOpen(!menuOpen)}>Меню</button>
        <nav className="site-header-nav" id="header-navigation" aria-label="Основное меню" data-open={menuOpen}>
          {links.map(({ id, label, href, indicator }) => (
            <a key={id} href={href} onClick={() => setMenuOpen(false)}>
              {label}
              {indicator && <img src={headerImageSrc(companyImage, header.chevronSvg)} alt=""
                width={companyImage.width} height={companyImage.height} />}
            </a>
          ))}
        </nav>
        <div className="site-header-actions">
          <a className="site-header-phone" href={headerPhoneHref(header.phone)}>{header.phone}</a>
          <a className="site-header-cta" href={resolveHref(header.requestHref)}>{header.requestLabel}</a>
        </div>
      </div>
      <section id="header-search" className="site-header-search-panel" hidden={!searchOpen} aria-label={header.searchLabel}>
        {searchOpen && (
          <>
            <input autoFocus aria-label={header.searchLabel} placeholder={header.searchLabel} type="search" value={search}
              onChange={(event) => setSearch(event.currentTarget.value)} />
            <ul>
              {results.map(({ id, label, href }) => (
                <li key={id}><a href={href} onClick={() => setSearchOpen(false)}>{label}</a></li>
              ))}
            </ul>
            {results.length === 0 && <p role="status">Ничего не найдено</p>}
          </>
        )}
      </section>
    </header>
  )
}

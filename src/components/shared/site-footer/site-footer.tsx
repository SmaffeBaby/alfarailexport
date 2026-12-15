import { useQuery } from '@tanstack/react-query'
import { headerImages, headerImageSrc } from '../../../assets/header'
import { contactsQuery, publicFooterQuery } from '../../../queries/contacts-footer'
import { publicHeaderQuery } from '../../../queries/header'
import { defaultContacts, defaultFooter, type FooterLink } from '../../../utils/contacts-footer'
import { defaultHeader } from '../../../utils/header-settings'
import { wagonCatalogHref } from '../../../utils/wagon-catalog'
import { ContactLinks } from '../contact-links/contact-links'
import './site-footer.css'

const logo = headerImages[0]

function FooterLinks({ links, label, homeAnchors }: { links: FooterLink[]; label: string; homeAnchors: boolean }) {
  if (!links.length) return null
  return (
    <nav aria-label={label}>
      <ul role="list">
        {links.map(({ id, label, href }) => {
          const target = id === 'catalog' ? wagonCatalogHref(href) : href
          return (
            <li key={id}>{target ? <a href={homeAnchors && target.startsWith('#') ? `/${target}` : target}>{label}</a>
              : <span>{label}</span>}</li>
          )
        })}
      </ul>
    </nav>
  )
}

export function SiteFooter({ homeAnchors = false }: { homeAnchors?: boolean }) {
  const { data: footer = defaultFooter } = useQuery(publicFooterQuery)
  const { data: contacts = defaultContacts } = useQuery(contactsQuery)
  const { data: header } = useQuery(publicHeaderQuery)
  const brand = header?.settings ?? defaultHeader
  const { settings } = footer
  const logoHref = settings.logoHref || brand.logoHref
  const developerHref = homeAnchors && settings.developerHref.startsWith('#') ? `/${settings.developerHref}` : settings.developerHref

  return (
    <footer className="site-footer">
      <div className="site-footer-main">
        <a className="site-footer-logo" href={homeAnchors && logoHref.startsWith('#') ? `/${logoHref}` : logoHref}>
          <img src={headerImageSrc(logo, settings.logoSvg || brand.logoSvg)} alt={settings.logoLabel || brand.logoLabel}
            width={logo.width} height={logo.height} loading="lazy" />
        </a>
        <div className="site-footer-links">
          <FooterLinks links={settings.services} label="Услуги в футере" homeAnchors={homeAnchors} />
        </div>
        <div className="site-footer-links">
          <FooterLinks links={settings.navigation} label="Разделы сайта в футере" homeAnchors={homeAnchors} />
        </div>
        <div className="site-footer-contacts"><ContactLinks settings={contacts.settings} phone={brand.phone} /></div>
      </div>
      <div className="site-footer-bottom">
        {settings.copyright && <p>{settings.copyright}</p>}
        <FooterLinks links={settings.legal} label="Правовая информация" homeAnchors={homeAnchors} />
        {(settings.credit || settings.developer) && (
          <p className="site-footer-credit">
            {settings.credit}{settings.credit && settings.developer && ' '}
            {developerHref ? <a href={developerHref}>{settings.developer}</a> : <span>{settings.developer}</span>}
          </p>
        )}
      </div>
    </footer>
  )
}

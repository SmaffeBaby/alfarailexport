import { useQuery } from '@tanstack/react-query'
import { contactsQuery } from '../../../queries/contacts-footer'
import { publicHeaderQuery } from '../../../queries/header'
import { defaultContacts } from '../../../utils/contacts-footer'
import { defaultHeader } from '../../../utils/header-settings'
import { ContactLinks } from '../../shared/contact-links/contact-links'
import './home-contacts.css'

export function HomeContacts() {
  const { data: header } = useQuery(publicHeaderQuery)
  const { data: contacts = defaultContacts } = useQuery(contactsQuery)
  const { settings } = contacts

  return (
    <section className="home-contacts" id="contacts" aria-labelledby="home-contacts-title">
      <div className="home-contacts-copy">
        <h2 id="home-contacts-title">{settings.title}</h2>
        <ContactLinks settings={settings} phone={header?.settings.phone ?? defaultHeader.phone} />
      </div>
      <div className="home-contacts-map">
        <iframe src={settings.mapWidget} title={`Яндекс Карты — ${settings.address}`}
          width={560} height={400} loading="lazy" allowFullScreen />
      </div>
    </section>
  )
}

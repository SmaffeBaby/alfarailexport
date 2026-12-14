import { useQuery } from '@tanstack/react-query'
import { headerQuery } from '../queries/header'
import { defaultHeader, headerPhoneHref } from '../utils/header-settings'
import './home-contacts.css'

const address = '197341, г. Санкт-Петербург, ул. Афонская, д. 2'
const email = 'zdotdel@alfarail.ru'
const mapLink = 'https://yandex.ru/maps/2/saint-petersburg/house/afonskaya_ulitsa_2/Z0kYdQdjQEcGQFhqfXxwdn9gZw==/?ll=30.305712%2C60.017557&utm_medium=mapframe&utm_source=maps&z=15.75'
const mapWidget = 'https://yandex.ru/map-widget/v1/?ll=30.305712%2C60.017557&mode=whatshere&whatshere%5Bpoint%5D=30.303921%2C60.017333&whatshere%5Bzoom%5D=17&z=15.75'

export function HomeContacts() {
  const { data } = useQuery(headerQuery)
  const phone = data?.settings.phone ?? defaultHeader.phone

  return (
    <section className="home-contacts" id="contacts" aria-labelledby="home-contacts-title">
      <div className="home-contacts-copy">
        <h2 id="home-contacts-title">Контакты</h2>
        <address>
          <a className="home-contacts-address" href={mapLink} target="_blank" rel="noopener noreferrer">{address}</a>
          <a href={headerPhoneHref(phone)}>{phone}</a>
          <a className="home-contacts-email" href={`mailto:${email}`}>{email}</a>
        </address>
      </div>
      <div className="home-contacts-map">
        <iframe src={mapWidget} title="Яндекс Карты — Санкт-Петербург, Афонская улица, 2"
          width={560} height={400} loading="lazy" allowFullScreen />
      </div>
    </section>
  )
}

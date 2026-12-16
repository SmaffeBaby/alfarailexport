import { Fragment } from 'react'
import type { ContactsRecord } from '../../../utils/contacts-footer'
import { headerPhoneHref } from '../../../utils/header-settings'

const addressParts = /(г\.\s*[^,\n]+|[^,\s][^,\n]*,\s*д\.\s*[^,\n]+|д\.\s*[^,\n]+)/iu
const housePart = /(д\.\s*[^,\n]+)$/iu

export function ContactLinks({ settings, phone }: { settings: ContactsRecord['settings']; phone: string }) {
  const { address, email, mapLink } = settings
  const emailHref = 'mailto:' + encodeURIComponent(email).replace('%40', '@')

  return (
    <address className="contact-links">
      <a className="contact-address" href={mapLink} target="_blank" rel="noopener noreferrer">
        {address.split(addressParts).map((part, index) => {
          if (index % 2 === 0) return <Fragment key={index}>{part}</Fragment>
          const [prefix, house] = part.split(housePart)
          return <span className="contact-address-part" key={index}>{prefix}
            {house && <span className="contact-address-house">{house}</span>}
          </span>
        })}
      </a>
      <a href={headerPhoneHref(phone)}>{phone}</a>
      <a className="contact-email" href={emailHref}>{email}</a>
    </address>
  )
}

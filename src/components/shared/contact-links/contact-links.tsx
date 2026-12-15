import type { ContactsRecord } from '../../../utils/contacts-footer'
import { headerPhoneHref } from '../../../utils/header-settings'

export function ContactLinks({ settings, phone }: { settings: ContactsRecord['settings']; phone: string }) {
  const { address, email, mapLink } = settings
  const emailHref = 'mailto:' + encodeURIComponent(email).replace('%40', '@')

  return (
    <address className="contact-links">
      <a className="contact-address" href={mapLink} target="_blank" rel="noopener noreferrer">{address}</a>
      <a href={headerPhoneHref(phone)}>{phone}</a>
      <a className="contact-email" href={emailHref}>{email}</a>
    </address>
  )
}

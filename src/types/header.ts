export type HeaderTextField =
  | 'logoLabel' | 'logoHref' | 'searchLabel'
  | 'servicesLabel' | 'servicesHref' | 'catalogLabel' | 'catalogHref'
  | 'companyLabel' | 'companyHref' | 'contactsLabel' | 'contactsHref'
  | 'phone' | 'requestLabel' | 'requestHref'

export type HeaderImageField = 'logoSvg' | 'searchSvg' | 'chevronSvg'
export type HeaderTextSettings = Record<HeaderTextField | HeaderImageField, string>
export type HeaderLink = { id: string; label: string; href: string }
export type HeaderSettings = HeaderTextSettings & { additionalLinks: HeaderLink[] }
export type HeaderRecord = { revision: number; settings: HeaderSettings }

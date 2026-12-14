import type { GeographyRecord } from '../types/geography'

export const geographyTitleLimit = 80
export const geographyDescriptionLimit = 1500
export const geographyAltLimit = 250
export const geographyContactFields = [
  { field: 'contactName', label: 'Имя', maxLength: 100, type: 'text' },
  { field: 'contactRole', label: 'Должность', maxLength: 100, type: 'text' },
  { field: 'contactPhone', label: 'Телефон', maxLength: 40, type: 'tel' },
  { field: 'contactEmail', label: 'Электронная почта', maxLength: 254, type: 'email' },
] as const

export const defaultGeography: GeographyRecord = {
  revision: 0,
  title: 'География',
  accent: 'деятельности',
  description: 'Перевозка грузов железнодорожным транспортом —\nво внутрироссийском и международном сообщении по всей сети железных дорог с шириной колеи 1520 мм: в России, странах СНГ, Балтии, Грузии, Туркменистане, а также в/из Польши, Китая, КНДР, Монголии, Афганистана, Ирана',
  mapImage: '',
  mapAlt: 'Карта географии железнодорожных перевозок',
  contactName: '',
  contactRole: '',
  contactPhone: '',
  contactEmail: '',
}

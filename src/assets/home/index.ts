import calculator from './calculator.png'
import documents from './documents.png'
import next from './next.svg?no-inline'
import payment from './payment.png'
import previous from './previous.svg?no-inline'
import serviceCard from './service-card.svg?no-inline'
import statsBackground from './stats.png'
import statsMask from './stats-mask.svg?no-inline'
import statsOverlay from './stats-overlay.svg?no-inline'
import storage from './storage.png'
import tracking from './tracking.png'
import transfer from './transfer.png'
import truck from './truck.png'
import wagon from './wagon.png'
import wagonCard from './wagon-card.svg?no-inline'
import wagonMask from './wagon-mask.svg?no-inline'

export const serviceIcons = { wagon, truck, calculator, payment, tracking, storage, documents, transfer }

export const homeGraphics = {
  previous, next, serviceCard, wagonCard, wagonMask, statsMask, statsOverlay, statsBackground,
}

export type HomeGraphic = keyof typeof homeGraphics

export function graphicSource(svg: string, fallback = '') {
  return svg ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}` : fallback
}

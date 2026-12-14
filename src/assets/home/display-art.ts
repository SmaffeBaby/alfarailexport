import line1 from './hero-line-1.svg?no-inline'
import line2 from './hero-line-2.svg?no-inline'
import line3 from './hero-line-3.svg?no-inline'
import services from './services-title.svg?no-inline'
import clients from './metric-3000.svg?no-inline'
import shipments from './metric-100.svg?no-inline'
import employees from './metric-50.svg?no-inline'
import founded from './metric-2011.svg?no-inline'

// Word boundaries in the original SVGs let the same artwork wrap on narrow screens.
export const heroTitleArt = [
  { src: line1, width: 1057, height: 39, x: 1, words: [[0, 568], [585, 472]] },
  { src: line2, width: 1199, height: 45, x: 2, words: [[0, 303], [317, 882]] },
  { src: line3, width: 594, height: 39, x: 1, words: [[0, 594]] },
]

export const servicesTitleArt = { src: services, width: 223, height: 16 }

// Crop boundaries sit in the transparent space between glyphs in each Figma export.
export const metricNumberArt = [
  { text: '3000+', src: clients, height: 56, x: 0.864, cuts: [0, 73, 155, 237, 319, 362] },
  { text: '100%', src: shipments, height: 56, x: 1.296, cuts: [0, 36, 119, 201, 304] },
  { text: '50+', src: employees, height: 56, x: 2.16, cuts: [0, 69, 151, 194] },
  { text: '2011', src: founded, height: 56, x: 1.8, cuts: [0, 71, 152, 189, 226] },
]

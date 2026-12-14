export const geographyMapWidth = 1800
export const geographyMapHeight = 978
export const geographyContactRegion = '14'

// Coordinates from the Figma map frame, including the 1 px outline around each export.
const regionLayout = [
  ['01', 1127.5, 677.5, 329.65, 1232.5, 763.66],
  ['02', 957.5, 599, 291.5, 1093.5, 706.07],
  ['03', 822, 599, 196, 900, 728.91],
  ['04', 1245.5, 575.23, 450.64, 1500.5, 707.39],
  ['05', 275, 597, 290.22, 425, 678.25],
  ['06', 119, 602.5, 161, 170, 686.9],
  ['07', -1, 654, 163.95, 81, 777.75],
  ['08', 70.4, 538.5, 165.1, 153.4, 600],
  ['09', 53.18, 430.65, 162.82, 134.18, 496.8],
  ['10', 83.08, 125.46, 307.32, 237.08, 313.41],
  ['11', 201, 219.59, 520.84, 461, 356.09],
  ['12', 200.5, 419.5, 257.5, 329.5, 529],
  ['13', 178.5, 419.5, 268.5, 342.5, 620],
  ['14', 393.5, 383, 389.5, 588.5, 537.37],
  ['15', 586.31, 601, 254.69, 744, 715.94],
] as const

const assets = import.meta.glob<string>('./regions/*/*.svg', { eager: true, import: 'default', query: '?url&no-inline' })
const shapeIds: Partial<Record<string, string>> = { '04': 'Union', '12': 'Vector 2', '13': 'Vector 3' }

export const geographyRegions = regionLayout.map(([id, x, y, width, markerX, markerY]) => ({
  id, x, y, width, markerX, markerY,
  defaultImage: assets[`./regions/${id}/default.svg`],
  activeImage: assets[`./regions/${id}/active.svg`],
  hatchImage: assets[`./regions/${id}/hatch.svg`],
  shapeId: shapeIds[id] ?? 'Vector',
}))

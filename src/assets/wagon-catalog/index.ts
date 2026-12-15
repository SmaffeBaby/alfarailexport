import first from './wagon-8326.png'
import covered from './wagon-8327.png'
import drawing from './wagon-8328.png'
import red from './wagon-8329.png'
import insulatedDrawing from './wagon-8330.png'
import insulated from './wagon-8331.png'
import open from './wagon-8332.png'
import yellow from './wagon-8333.png'
import brown from './wagon-8334.png'

const photos = [first, covered, drawing, red, covered, insulatedDrawing, insulated, open, yellow, brown]

export const wagonExamplePhotos = new Map(photos.map((photo, index) =>
  [`00000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`, photo]))

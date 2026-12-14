import { metricNumberArt } from '../assets/home/display-art'

export type MetricArt = (typeof metricNumberArt)[number]

function getGlyphs({ text, src, cuts }: MetricArt) {
  const imageWidth = cuts[cuts.length - 1]
  return Array.from(text, (character, index) => ({
    character,
    src,
    imageWidth,
    start: cuts[index],
    width: cuts[index + 1] - cuts[index],
  }))
}

const availableGlyphs = new Map(
  metricNumberArt.flatMap(getGlyphs)
    .filter(({ character }) => /\d/u.test(character))
    .map((glyph) => [glyph.character, glyph]),
)
const digitFaces = [...availableGlyphs.values()].sort((a, b) => Number(a.character) - Number(b.character))
const digitOptions = { max: digitFaces.length - 1 }

export function getMetricArtFlow(art: MetricArt) {
  // The wheel indexes the exported faces. The accessible value comes from the original metric text.
  const characters = art.text.match(/\d/gu) ?? []
  return {
    value: Number(characters.map((character) => digitFaces.findIndex((face) => face.character === character)).join('')),
    digits: Object.fromEntries(characters.map((_, position) => [position, digitOptions])),
  }
}

function paintGlyph(glyph: (typeof digitFaces)[number], slotWidth: number) {
  const scale = Math.min(1, slotWidth / glyph.width)

  return `
    width: calc(${glyph.width * scale} * var(--glyph-unit));
    height: calc(${scale} * var(--glyph-height));
    background: url(${JSON.stringify(glyph.src)}) no-repeat calc(${-glyph.start * scale} * var(--glyph-unit)) 0;
    background-size: calc(${glyph.imageWidth * scale} * var(--glyph-unit)) 100%;
  `
}

export function getMetricArtStyles(art: MetricArt) {
  const slots = getGlyphs(art).map((glyph, index) => {
    const isDigit = /\d/u.test(glyph.character)
    const slot = isDigit ? `[part~="integer-digit"]:nth-child(${index + 1})` : '[part~="suffix"]'
    const faces = isDigit ? digitFaces : [glyph]
    const faceStyles = faces.map((face, faceIndex) => `
      ${slot} > span:nth-child(${faceIndex + 1})::before {
        ${paintGlyph(face.character === glyph.character ? glyph : face, glyph.width)}
      }
    `)

    return `
      ${isDigit ? slot : `${slot} > span`} {
        width: calc(${glyph.width} * var(--glyph-unit));
      }
      ${faceStyles.join('\n')}
    `
  })

  return `
    [part="number"] { mask: none; }
    [part] { vertical-align: top; }
    [part~="integer-digit"] {
      height: var(--glyph-height);
      overflow: clip;
    }
    [part~="integer-digit"] > span, [part~="suffix"] > span {
      position: relative;
      color: transparent;
      box-sizing: border-box;
      height: var(--glyph-height);
      line-height: var(--glyph-height);
      vertical-align: top;
      padding: 0;
    }
    [part~="integer-digit"] > span { width: 100%; }
    [part~="integer-digit"] > span::before, [part~="suffix"] > span::before {
      content: '';
      position: absolute;
      inset: 0;
      margin: auto;
    }
    ${slots.join('\n')}
  `
}

import NumberFlow, { continuous, useCanAnimate, type NumberFlowElement } from '@number-flow/react'
import { useLayoutEffect, useRef, type CSSProperties } from 'react'
import { preload } from 'react-dom'
import { metricNumberArt } from '../../../assets/home/display-art'
import { getMetricArtFlow, getMetricArtStyles, type MetricArt } from '../../../utils/metric-number-art'

const timing = { duration: 850, easing: 'cubic-bezier(.22, 1, .36, 1)' }
const plugins = [continuous]

function parseMetric(text: string) {
  const match = /^(\D*?)([+\-−]?\d+(?:[ \u00a0\u202f]\d{3})*(?:[.,]\d+)?)(\D*)$/u.exec(text)
  if (!match) return null
  const [, prefix, raw, suffix] = match
  const number = raw.replace(/[ \u00a0\u202f]/gu, '')
  const value = Number(number.replace(',', '.').replace('−', '-'))
  if (!Number.isFinite(value) || Math.abs(value) > Number.MAX_SAFE_INTEGER) return null
  const [whole, fraction = ''] = number.split(/[.,]/u)
  return {
    value,
    prefix,
    suffix,
    locales: number.includes('.') ? 'en-US' : 'ru-RU',
    format: {
      useGrouping: number !== raw,
      minimumIntegerDigits: whole.replace(/^[+\-−]/u, '').length,
      minimumFractionDigits: fraction.length,
      maximumFractionDigits: fraction.length,
      signDisplay: number.startsWith('+') ? 'always' as const : 'auto' as const,
    },
  }
}

export function MetricNumber({ text, entered }: { text: string; entered: boolean }) {
  const parsed = parseMetric(text)
  if (!parsed) return text

  const art = metricNumberArt.find((number) => number.text === text)
  return <FlowMetricNumber key={art?.text ?? 'text'} text={text} entered={entered} parsed={parsed} art={art} />
}

function FlowMetricNumber({ text, entered, parsed, art }: {
  text: string
  entered: boolean
  parsed: NonNullable<ReturnType<typeof parseMetric>>
  art?: MetricArt
}) {
  const canAnimate = useCanAnimate()
  const flow = useRef<NumberFlowElement>(null)

  useLayoutEffect(() => {
    const shadow = flow.current?.shadowRoot
    if (!art || !shadow) return

    const style = document.createElement('style')
    style.textContent = getMetricArtStyles(art)
    shadow.append(style)
    return () => style.remove()
  }, [art])

  const style = art
    ? { '--art-x': art.x, '--art-width': art.cuts[art.cuts.length - 1], '--art-height': art.height }
    : { '--metric-length': text.length }
  const { value, ...display } = parsed
  const artFlow = art && getMetricArtFlow(art)
  if (art) metricNumberArt.forEach(({ src }) => preload(src, { as: 'image' }))

  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        <NumberFlow
          {...display}
          ref={flow}
          value={entered || !canAnimate ? (artFlow?.value ?? value) : 0}
          digits={artFlow?.digits}
          className={art ? 'home-feature-metric-flow home-feature-metric-flow-art' : 'home-feature-metric-flow'}
          style={style as CSSProperties}
          transformTiming={timing}
          plugins={plugins}
        />
      </span>
    </>
  )
}

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useQuery } from '@tanstack/react-query'
import { heroTitleArt, servicesTitleArt } from '../assets/home/display-art'
import { graphicSource, homeGraphics, serviceIcons, type HomeGraphic } from '../assets/home'
import { carouselStep, useCarouselDrag } from '../composables/use-carousel-drag'
import { homeFeatureQuery } from '../queries/home-feature'
import type { HomeFeatureSettings, HomeService } from '../types/home-feature'
import { defaultHomeFeature } from '../utils/home-feature'
import { MetricNumber } from './metric-number'
import './home-feature.css'

type Graphics = HomeFeatureSettings['graphics']
const defaultHeroTitle = defaultHomeFeature.titleLines.map(({ text }) => text).join('\n')

function graphic(graphics: Graphics, key: HomeGraphic) {
  return graphicSource(graphics[key] ?? '', homeGraphics[key])
}

function cssUrl(url: string) {
  return `url("${url}")`
}

function HeroTitle({ title }: { title: string }) {
  if (title !== defaultHeroTitle) {
    return <h1 id="home-feature-title" className="home-feature-title-text">{title}</h1>
  }

  return (
    <h1 id="home-feature-title" className="home-feature-title-outline">
      <span className="sr-only">{title}</span>
      <span className="home-feature-title-lines" aria-hidden="true">
        {heroTitleArt.map((line) => (
          <span key={line.src} className="home-feature-title-line">
            <img src={line.src} alt="" width={line.width} height={line.height}
              style={{ '--art-width': line.width, '--art-x': line.x } as CSSProperties} />
          </span>
        ))}
      </span>
      <span className="home-feature-title-words" aria-hidden="true">
        {heroTitleArt.map((line) => (
          <span key={line.src} className="home-feature-word-row">
            {line.words.map(([offset, width]) => (
              <span className="home-feature-word" key={offset} style={{
                '--word-offset': offset, '--word-width': width, '--art-height': line.height,
                '--art-width': line.width, '--word-art': cssUrl(line.src),
              } as CSSProperties} />
            ))}
          </span>
        ))}
      </span>
    </h1>
  )
}

function ServiceCard({ service, graphics }: { service: HomeService; graphics: Graphics }) {
  const shape = graphic(graphics, service.artwork === 'wagon' ? 'wagonCard' : 'serviceCard')
  const icon = graphicSource(service.iconSvg, service.artwork ? serviceIcons[service.artwork] : '')
  const iconStyle = service.artwork === 'wagon' && !service.iconSvg
    ? { maskImage: cssUrl(graphic(graphics, 'wagonMask')) } : undefined
  const body = (
    <>
      {icon && <img className="home-feature-service-icon" alt="" src={icon} width={100} height={100}
        loading="lazy" decoding="async" style={iconStyle} />}
      <span className="home-feature-service-title">{service.label}</span>
    </>
  )
  const style = { '--service-shape': cssUrl(shape) } as CSSProperties

  return (
    <li className="home-feature-slide">
      {service.href
        ? <a className="home-feature-service" href={service.href} style={style}>{body}</a>
        : <article className="home-feature-service" style={style}>{body}</article>}
    </li>
  )
}

function ServicesSlider({ settings }: { settings: HomeFeatureSettings }) {
  const track = useRef<HTMLUListElement>(null)
  const drag = useCarouselDrag()
  const [edges, setEdges] = useState({ start: true, end: settings.services.length === 0 })

  function syncEdges() {
    const list = track.current
    if (!list) return
    const start = list.scrollLeft <= 1
    const end = list.scrollLeft >= list.scrollWidth - list.clientWidth - 1
    setEdges((current) => current.start === start && current.end === end ? current : { start, end })
  }

  useEffect(() => {
    const list = track.current
    if (!list) return
    const observer = new ResizeObserver(syncEdges)
    observer.observe(list)
    syncEdges()
    return () => observer.disconnect()
  }, [settings.services.length])

  function scroll(direction: number) {
    const list = track.current
    if (list) list.scrollBy({ left: direction * carouselStep(list) })
  }

  const previous = settings.graphics.previous || edges.start
    ? graphic(settings.graphics, 'previous') : homeGraphics.next

  return (
    <section className="home-feature-services" id="services" aria-labelledby="home-services-title">
      <div className="home-feature-services-bar">
        <h2 id="home-services-title">
          {settings.servicesTitle === defaultHomeFeature.servicesTitle ? (
            <>
              <span className="sr-only">{settings.servicesTitle}</span>
              <img src={servicesTitleArt.src} alt="" width={servicesTitleArt.width} height={servicesTitleArt.height} />
            </>
          ) : settings.servicesTitle}
        </h2>
        <div className="home-feature-controls">
          <button type="button" aria-label="Предыдущая услуга" aria-controls="home-services-track"
            disabled={edges.start} className="home-feature-prev" onClick={() => scroll(-1)}>
            <img src={previous} alt="" width={24} height={24} data-custom={Boolean(settings.graphics.previous)} />
          </button>
          <button type="button" aria-label="Следующая услуга" aria-controls="home-services-track"
            disabled={edges.end} className="home-feature-next" onClick={() => scroll(1)}>
            <img src={graphic(settings.graphics, 'next')} alt="" width={24} height={24} />
          </button>
        </div>
      </div>
      <ul ref={track} id="home-services-track" className="home-feature-track" tabIndex={0}
        aria-labelledby="home-services-title" onScroll={syncEdges} {...drag}>
        {settings.services.map((service) => <ServiceCard key={service.id} service={service} graphics={settings.graphics} />)}
      </ul>
    </section>
  )
}

function CompanyMetrics({ settings, ready }: { settings: HomeFeatureSettings; ready: boolean }) {
  const { graphics, metrics } = settings
  const card = useRef<HTMLElement>(null)
  const [entered, setEntered] = useState(false)

  useEffect(() => {
    if (!ready || entered || !card.current) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setEntered(true)
    }, { threshold: 0.15 })
    observer.observe(card.current)
    return () => observer.disconnect()
  }, [ready, entered])

  return (
    <aside ref={card} className="home-feature-metrics" aria-label="Компания в цифрах">
      <div className="home-feature-metrics-art" aria-hidden="true"
        style={{ maskImage: cssUrl(graphic(graphics, 'statsMask')) }}>
        <img src={graphic(graphics, 'statsBackground')} alt="" fetchPriority="high" className={graphics.statsBackground
          ? 'home-feature-metrics-image custom' : 'home-feature-metrics-image'} />
        <img src={graphic(graphics, 'statsOverlay')} alt="" width={485} height={809} className="home-feature-metrics-overlay" />
      </div>
      <dl className="home-feature-metrics-list">
        {metrics.map((metric) => (
          <div className="home-feature-metric" key={metric.id}>
            <dt>{metric.label}</dt>
            <dd><MetricNumber text={metric.value} entered={entered} /></dd>
          </div>
        ))}
      </dl>
    </aside>
  )
}

export function HomeFeature() {
  const { data, isPending } = useQuery(homeFeatureQuery)
  const settings = data?.settings ?? defaultHomeFeature
  const title = settings.titleLines.map(({ text }) => text).join('\n').trim()
  const hasMetrics = settings.metrics.length > 0

  return (
    <main className="home-feature" data-metrics={hasMetrics}>
      <div className="home-feature-main">
        {(title || settings.actions.length > 0) && (
          <section className="home-feature-hero" aria-labelledby={title ? 'home-feature-title' : undefined}>
            {title && <HeroTitle title={title} />}
            {settings.actions.length > 0 && (
              <div className="home-feature-actions">
                {settings.actions.map(({ id, label, href }) => <a key={id} href={href}>{label}</a>)}
              </div>
            )}
          </section>
        )}
        <ServicesSlider settings={settings} />
      </div>
      {hasMetrics && <CompanyMetrics settings={settings} ready={!isPending} />}
    </main>
  )
}

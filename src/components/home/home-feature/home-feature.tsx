import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useQuery } from '@tanstack/react-query'
import { heroTitleArt, servicesTitleArt } from '../../../assets/home/display-art'
import { graphicSource, homeGraphics, serviceIcons, type HomeGraphic } from '../../../assets/home'
import { publicHomeFeatureQuery } from '../../../queries/home-feature'
import type { HomeFeatureSettings, HomeService } from '../../../types/home-feature'
import { defaultHomeFeature } from '../../../utils/home-feature'
import { Carousel } from '../carousel/carousel'
import { MetricNumber } from '../metric-number/metric-number'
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
  return (
    <section className="home-feature-services" id="services" aria-labelledby="home-services-title">
      <Carousel id="home-services" barClassName="home-feature-services-bar" trackClassName="home-feature-track"
        previousLabel="Предыдущая услуга" nextLabel="Следующая услуга"
        previousIcon={settings.graphics.previous ? graphic(settings.graphics, 'previous') : undefined}
        nextIcon={graphic(settings.graphics, 'next')}
        title={settings.servicesTitle === defaultHomeFeature.servicesTitle ? (
          <>
            <span className="sr-only">{settings.servicesTitle}</span>
            <img src={servicesTitleArt.src} alt="" width={servicesTitleArt.width} height={servicesTitleArt.height} />
          </>
        ) : settings.servicesTitle}>
        {settings.services.map((service) => <ServiceCard key={service.id} service={service} graphics={settings.graphics} />)}
      </Carousel>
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
  const { data, isPending } = useQuery(publicHomeFeatureQuery)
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

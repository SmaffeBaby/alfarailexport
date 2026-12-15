import { useQuery } from '@tanstack/react-query'
import rails from '../../../assets/company-news/rails.png'
import { companyOverviewQuery, newsQuery } from '../../../queries/company-news'
import { defaultCompany, defaultNews, type NewsItem } from '../../../utils/company-news'
import { Carousel } from '../carousel/carousel'
import './home-company-news.css'

function CompanyOverview() {
  const { data = defaultCompany } = useQuery(companyOverviewQuery)
  const { title, accent, lead, description, services, buttonLabel, buttonHref } = data.settings

  return (
    <section className="home-company-overview" id="company" aria-labelledby="home-company-title">
      <span className="home-page-star home-company-star" aria-hidden="true" />
      <h2 id="home-company-title">{title}{accent && <span> {accent}</span>}</h2>
      <div className="home-company-grid">
        <div>
          <p className="home-company-lead">{lead}</p>
          <a className="home-company-button" href={buttonHref}>{buttonLabel}</a>
        </div>
        <p id="company-details" tabIndex={-1}>{description}</p>
        <p>{services}</p>
      </div>
    </section>
  )
}

function NewsCard({ item }: { item: NewsItem }) {
  const { title, summary, date, href } = item
  const content = (
    <>
      <h3>{title}</h3>
      <p>{summary}</p>
      <time dateTime={date}>{date.split('-').reverse().join('.')}</time>
    </>
  )
  return href
    ? <a href={href} className="home-news-card">{content}</a>
    : <article className="home-news-card">{content}</article>
}

function HomeNews() {
  const { data = defaultNews } = useQuery(newsQuery)
  if (!data.items.length) return null
  const items = [...data.items].sort((a, b) => b.date.localeCompare(a.date))
  // The design repeats the four sample teasers on its scrollable track.
  const copies = items.length === 4 && items.every(({ href }) => !href) ? items : []

  return (
    <section className="home-news" id="news" aria-labelledby="home-news-title">
      <span className="home-page-star home-news-star" aria-hidden="true" />
      <div className="home-news-rails" aria-hidden="true">
        <img src={rails} width={2048} height={2048} loading="lazy" alt="" />
      </div>
      <Carousel id="home-news" title={data.title} barClassName="home-news-bar" trackClassName="home-news-track"
        previousLabel="Предыдущая новость" nextLabel="Следующая новость">
        {items.map((item) => <li key={item.id}><NewsCard item={item} /></li>)}
        {copies.map((item) => <li key={`repeat-${item.id}`} aria-hidden="true"><NewsCard item={item} /></li>)}
      </Carousel>
    </section>
  )
}

export function HomeCompanyNews() {
  return (
    <div className="home-company-news">
      <CompanyOverview />
      <HomeNews />
    </div>
  )
}

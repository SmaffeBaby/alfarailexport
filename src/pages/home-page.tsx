import { HomeCompanyNews } from '../components/home/home-company-news/home-company-news'
import { HomeContacts } from '../components/home/home-contacts/home-contacts'
import { HomeFeature } from '../components/home/home-feature/home-feature'
import { HomeGeography } from '../components/home/home-geography/home-geography'
import { HomeWorkQuote } from '../components/home/home-work-quote/home-work-quote'
import { SiteFooter } from '../components/shared/site-footer/site-footer'
import { SiteHeader } from '../components/shared/site-header/site-header'
import { WagonAlbum } from '../components/home/wagon-album/wagon-album'
import { WagonCategoryGrid } from '../components/home/wagon-category-grid/wagon-category-grid'
import '../shell.css'

// Top-left coordinates of the 200 px star layers on the 1920 px Figma frame.
const stars = [
  { x: -40, y: 132, anchor: 'left' },
  { x: 1245, y: 171 },
  { x: 915, y: 508 },
  { x: 307, y: 626 },
  { x: 1310, y: 837 },
  { x: 654, y: 1193 },
  { x: 613, y: 1793 },
  { x: -70, y: 1817, anchor: 'left' },
]

export function HomePage() {
  return (
    <div className="home-page">
      <div className="home-page-stars" aria-hidden="true">
        {stars.map(({ x, y, anchor }) => (
          <span key={y} className="home-page-star" style={{
            left: anchor === 'left' ? x : `calc(${(x + 100) / 1920 * 100}% - 100px)`,
            top: y,
          }} />
        ))}
      </div>
      <SiteHeader />
      <HomeFeature />
      <WagonAlbum />
      <WagonCategoryGrid />
      <HomeGeography />
      <HomeWorkQuote />
      <HomeCompanyNews />
      <HomeContacts />
      <SiteFooter />
    </div>
  )
}

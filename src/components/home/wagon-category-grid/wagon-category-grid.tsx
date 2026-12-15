import { rasterImageSrc } from "../../../services/site-image-storage"
import { Fragment } from 'react'
import { useQuery } from '@tanstack/react-query'
import { wagonCategoryCards } from '../../../assets/wagon-categories'
import circle from '../../../assets/wagon-categories/circle.svg'
import hoverArrow from '../../../assets/wagon-categories/hover-arrow.svg'
import stripe from '../../../assets/wagon-categories/stripe.svg'
import { publicWagonAlbumQuery } from '../../../queries/wagon-album'
import { defaultWagonAlbum } from '../../../utils/wagon-album'
import { wagonCategoryHref } from '../../../utils/wagon-catalog'
import './wagon-category-grid.css'

export function WagonCategoryGrid() {
  const { data = defaultWagonAlbum } = useQuery(publicWagonAlbumQuery)

  return (
    <section className="wagon-category-grid" aria-labelledby="wagon-category-grid-title">
      <h2 className="sr-only" id="wagon-category-grid-title">Категории вагонов</h2>
      <ul className="wagon-category-grid-list" role="list">
        {wagonCategoryCards.map((category) => {
          const { id, title, count, models, image } = category
          const href = data.categories.find((albumCategory) => albumCategory.id === id)?.href
          const titleLines = 'titleLines' in category ? category.titleLines : [title]
          const modelNumbers = models.split(', ')

          return (
            <li key={id}>
              <a className="wagon-category-card" href={href || wagonCategoryHref(id)}>
                <div className="wagon-category-card-visual">
                  <img className="wagon-category-card-circle" src={circle} width={440} height={440} alt="" />
                  <img className="wagon-category-card-photo" src={rasterImageSrc(data.categoryPhotos[id] || image)}
                    width={2752} height={1536} loading="lazy" alt="" />
                  <img className="wagon-category-card-arrow" src={hoverArrow} width={80} height={80} alt="" />
                  <span className="wagon-category-card-count">{count}</span>
                </div>
                <h3>{titleLines.join('\n')}</h3>
                <p>
                  {modelNumbers.map((model, index) => (
                    <Fragment key={model}>
                      <span>{model}{index < modelNumbers.length - 1 ? ',' : ''}</span>{' '}
                    </Fragment>
                  ))}
                </p>
              </a>
            </li>
          )
        })}
      </ul>
      <img className="wagon-category-grid-stripe" src={stripe} width={1840} height={37} alt="" />
    </section>
  )
}

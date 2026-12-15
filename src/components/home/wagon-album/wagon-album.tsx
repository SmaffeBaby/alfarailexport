import { rasterImageSrc } from "../../../services/site-image-storage"
import { useQuery } from '@tanstack/react-query'
import arrow from '../../../assets/wagon-album/arrow.svg'
import backdrop from '../../../assets/wagon-album/backdrop.svg'
import title from '../../../assets/wagon-album/title.png'
import defaultPhoto from '../../../assets/wagon-album/wagon.png'
import { publicWagonAlbumQuery } from '../../../queries/wagon-album'
import { defaultWagonAlbum } from '../../../utils/wagon-album'
import './wagon-album.css'

export function WagonAlbum() {
  const { data = defaultWagonAlbum } = useQuery(publicWagonAlbumQuery)
  return (
    <section id="catalog" className="wagon-album" aria-labelledby="wagon-album-title">
      <div className="wagon-album-content">
        <h2 id="wagon-album-title">
          <span className="sr-only">Альбом вагонов</span>
          <img src={title} width={728} height={39} alt="" />
        </h2>
        {data.categories.length > 0 && (
          <ul className="wagon-album-categories">
            {data.categories.map(({ id, label, href }) => {
              const Tag = href ? 'a' : 'span'
              return (
                <li key={id}>
                  <Tag className="wagon-album-category" href={href || undefined}>
                    <span>{label}</span>
                    <img src={arrow} width={24} height={24} alt="" />
                  </Tag>
                </li>
              )
            })}
          </ul>
        )}
      </div>
      <div className="wagon-album-visual" aria-hidden="true">
        <img className="wagon-album-backdrop" src={backdrop} width={485} height={809} loading="lazy" alt="" />
        {data.photo ? (
          <img className="wagon-album-photo wagon-album-photo-custom" src={rasterImageSrc(data.photo)} loading="lazy" alt="" />
        ) : (
          <img className="wagon-album-photo" src={defaultPhoto} width={2752} height={1536} loading="lazy" alt="" />
        )}
      </div>
    </section>
  )
}

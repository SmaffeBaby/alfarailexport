import { useQuery } from '@tanstack/react-query'
import lines from '../../../assets/geography/lines.svg'
import { publicGeographyQuery } from '../../../queries/geography'
import { defaultGeography } from '../../../utils/geography'
import { GeographyMap } from '../../shared/geography-map/geography-map'
import './home-geography.css'

export function HomeGeography() {
  const { data = defaultGeography } = useQuery(publicGeographyQuery)

  return (
    <section className="home-geography" id="geography" aria-labelledby="geography-title">
      <img className="home-geography-lines" src={lines} width={4748} height={4872} loading="lazy" alt="" />
      <div className="home-geography-content">
        <div className="home-geography-copy">
          <h2 id="geography-title">{data.title}{data.accent && <span>{' '}{data.accent}</span>}</h2>
          <p>{data.description}</p>
        </div>
        <div className="home-geography-visual">
          <GeographyMap key={data.mapImage ? 'uploaded' : 'design'} image={data.mapImage} alt={data.mapAlt}
            contact={data} interactive />
        </div>
      </div>
    </section>
  )
}

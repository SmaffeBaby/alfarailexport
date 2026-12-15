import { rasterImageSrc } from "../../../services/site-image-storage"
import { useId, useRef, useState } from 'react'
import outerMarker from '../../../assets/geography/marker-outer.svg'
import middleMarker from '../../../assets/geography/marker-middle.svg'
import innerMarker from '../../../assets/geography/marker-inner.svg'
import silhouette from '../../../assets/geography/silhouette.svg'
import { geographyContactRegion, geographyMapHeight, geographyMapWidth, geographyRegions } from '../../../assets/geography/regions'
import type { GeographyRecord } from '../../../types/geography'
import './geography-map.css'

type GeographyContact = Pick<GeographyRecord, 'contactName' | 'contactRole' | 'contactPhone' | 'contactEmail'>

export function GeographyMap({ image, alt, interactive = false, contact }: {
  image: string
  alt: string
  interactive?: boolean
  contact?: GeographyContact
}) {
  const [activeRegion, setActiveRegion] = useState('')
  const [contactOpen, setContactOpen] = useState(false)
  const contactId = useId()
  const contactButton = useRef<HTMLButtonElement>(null)
  const hasContact = interactive && Boolean(contact?.contactName)

  if (image) return <img className="geography-map geography-map-custom" src={rasterImageSrc(image)} alt={alt} loading="lazy" />

  const phone = contact?.contactPhone.replace(/[^+\d]/g, '')

  return (
    <div className="geography-map-wrap" onKeyDown={(event) => {
      if (event.key === 'Escape' && contactOpen) {
        setContactOpen(false)
        contactButton.current?.focus()
      }
    }}>
      <div className="geography-map">
        <img className="geography-map-silhouette" src={silhouette} alt={alt} width={1802} height={978} loading="lazy" />
        {geographyRegions.map((region) => {
          const active = interactive && (activeRegion === region.id || (contactOpen && region.id === geographyContactRegion))
          return (
            <div className="geography-map-region" key={region.id} data-active={active}
              style={{
                left: `${region.x / geographyMapWidth * 100}%`,
                top: `${region.y / geographyMapHeight * 100}%`,
                width: `${region.width / geographyMapWidth * 100}%`,
              }}>
              <img src={region.defaultImage} alt="" loading="lazy" />
              {interactive && (
                <>
                  <img className="geography-map-region-highlight" src={region.activeImage} alt="" loading="lazy" />
                  <img className="geography-map-region-highlight" src={region.hatchImage} alt="" loading="lazy" />
                </>
              )}
            </div>
          )
        })}

        {interactive && (
          <svg className="geography-map-hit-areas" aria-hidden="true" viewBox={`0 0 ${geographyMapWidth} ${geographyMapHeight}`}>
            {geographyRegions.map(({ id, activeImage, shapeId, x, y }) => {
              const isContact = hasContact && id === geographyContactRegion
              return (
                <use key={id} href={`${activeImage}#${encodeURIComponent(shapeId)}`} x={x} y={y}
                  data-contact={isContact} onPointerEnter={() => setActiveRegion(id)} onPointerLeave={() => setActiveRegion('')}
                  onClick={isContact ? () => setContactOpen((open) => !open) : undefined} />
              )
            })}
          </svg>
        )}

        {interactive && geographyRegions.map(({ id, markerX, markerY }) => {
          const isContact = id === geographyContactRegion && hasContact
          const active = activeRegion === id || (isContact && contactOpen)
          const position = { left: `${markerX / geographyMapWidth * 100}%`, top: `${markerY / geographyMapHeight * 100}%` }
          const marker = (
            <span className="geography-map-marker-art" aria-hidden="true">
              <img src={outerMarker} width={30} height={30} alt="" />
              <img src={middleMarker} width={20} height={20} alt="" />
              <img src={innerMarker} width={12} height={12} alt="" />
            </span>
          )
          if (isContact) return (
            <button type="button" className="geography-map-marker" key={id} style={position} ref={contactButton}
              aria-label="Контакт по перевозкам" aria-expanded={contactOpen} aria-controls={contactId} data-active={active}
              onClick={() => setContactOpen((open) => !open)} onFocus={() => setActiveRegion(id)} onBlur={() => setActiveRegion('')}
              onPointerEnter={() => setActiveRegion(id)} onPointerLeave={() => setActiveRegion('')}>
              {marker}
            </button>
          )
          return (
            <span className="geography-map-marker" key={id} style={position} aria-hidden="true" data-active={active}
              onPointerEnter={() => setActiveRegion(id)} onPointerLeave={() => setActiveRegion('')}>
              {marker}
            </span>
          )
        })}
      </div>

      {hasContact && contact && (
        <div className="geography-map-contact" id={contactId} hidden={!contactOpen}>
          <strong>{contact.contactName}</strong>
          {contact.contactRole && <p>{contact.contactRole}</p>}
          {phone && <a href={`tel:${phone}`}>{contact.contactPhone}</a>}
          {contact.contactEmail && <a href={`mailto:${encodeURIComponent(contact.contactEmail).replace('%40', '@')}`}>{contact.contactEmail}</a>}
        </div>
      )}
    </div>
  )
}

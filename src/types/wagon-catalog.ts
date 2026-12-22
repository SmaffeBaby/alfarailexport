export type Wagon = {
  id: string
  model: string
  category: string
  purpose: string
  manufacturer: string
  capacity: number | null
  volume: number | null
  door_width: number | null
  door_height: number | null
  body_length: number | null
  body_width: number | null
  year: number | null
  notes: string
  photo: string
  photo_kind: 'photo' | 'diagram'
  is_example: boolean
  revision: number
}

export type WagonNumberField = 'capacity' | 'volume' | 'door_width' | 'door_height' | 'body_length' | 'body_width' | 'year'
export type WagonRange = [min: number | null, max: number | null]
export type WagonRanges = Partial<Record<WagonNumberField, WagonRange>>

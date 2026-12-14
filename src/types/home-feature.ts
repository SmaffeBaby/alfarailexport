import type { HomeGraphic, serviceIcons } from '../assets/home'

export type HeroLink = { label: string; href: string }
export type HomeTitleLine = { id: string; text: string }
export type HomeAction = HeroLink & { id: string }
export type HomeService = HeroLink & { id: string; artwork: keyof typeof serviceIcons | ''; iconSvg: string }
export type HomeMetric = { id: string; value: string; label: string }

export type HomeFeatureSettings = {
  titleLines: HomeTitleLine[]
  actions: HomeAction[]
  servicesTitle: string
  services: HomeService[]
  metrics: HomeMetric[]
  graphics: Partial<Record<HomeGraphic, string>>
}
export type HomeFeatureRecord = { revision: number; settings: HomeFeatureSettings }
export type HomeEditorSection = 'home' | 'services'
export type AdminSection = HomeEditorSection | 'wagon-album' | 'geography' | 'work-types' | 'quote' | 'company' | 'news' | 'contacts' | 'footer'

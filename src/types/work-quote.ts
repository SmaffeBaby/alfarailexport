export type WorkType = {
  slug: string
  title: string
  description: string
}

export type WorkTypesRecord = {
  revision: number
  title: string
  items: WorkType[]
}

export type QuoteSettings = {
  title: string
  accent: string
  description: string
  contactLabel: string
  commentLabel: string
  submitLabel: string
}

export type QuoteRecord = { revision: number; settings: QuoteSettings }

export type QuoteRequest = { id: string; contact: string; comment: string; created_at: string }

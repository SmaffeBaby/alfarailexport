import type { QuoteRecord, QuoteRequest, WorkTypesRecord } from '../types/work-quote'
import { defaultQuote, defaultWorkTypes, readQuoteSettings, readWorkTypes } from '../utils/work-quote'
import { supabase } from './supabase'

export async function fetchWorkTypes(signal: AbortSignal): Promise<WorkTypesRecord> {
  if (!supabase) return defaultWorkTypes
  const { data, error } = await supabase.from('site_work_types')
    .select('revision, title, items').eq('id', 1).abortSignal(signal).single()
  if (error) throw new Error('Не удалось загрузить типы работ.')
  return readWorkTypes(data)
}

export async function saveWorkTypes(record: WorkTypesRecord): Promise<WorkTypesRecord> {
  if (!supabase) throw new Error('Подключение к Supabase не настроено.')
  const { data, error } = await supabase.from('site_work_types')
    .update({ title: record.title, items: record.items, revision: record.revision + 1 })
    .eq('id', 1).eq('revision', record.revision).select('revision, title, items').maybeSingle()
  if (error) throw new Error('Не удалось сохранить типы работ.')
  if (!data) throw new Error('Настройки изменились в другой вкладке. Скопируйте свои правки и обновите страницу.')
  return readWorkTypes(data)
}

export async function fetchQuoteSettings(signal: AbortSignal): Promise<QuoteRecord> {
  if (!supabase) return defaultQuote
  const { data, error } = await supabase.from('site_quote_settings')
    .select('revision, settings').eq('id', 1).abortSignal(signal).single()
  if (error) throw new Error('Не удалось загрузить настройки расчета стоимости.')
  return { revision: data.revision, settings: readQuoteSettings(data.settings) }
}

export async function saveQuoteSettings(record: QuoteRecord): Promise<QuoteRecord> {
  if (!supabase) throw new Error('Подключение к Supabase не настроено.')
  const { data, error } = await supabase.from('site_quote_settings')
    .update({ settings: record.settings, revision: record.revision + 1 })
    .eq('id', 1).eq('revision', record.revision).select('revision, settings').maybeSingle()
  if (error) throw new Error('Не удалось сохранить настройки формы.')
  if (!data) throw new Error('Настройки изменились в другой вкладке. Скопируйте свои правки и обновите страницу.')
  return { revision: data.revision, settings: readQuoteSettings(data.settings) }
}

export async function submitQuoteRequest(request: Pick<QuoteRequest, 'id' | 'contact' | 'comment'>) {
  if (!supabase) throw new Error('Форма временно недоступна. Попробуйте позже.')
  const { error } = await supabase.rpc('submit_quote_request', {
    request_id: request.id, contact_value: request.contact, comment_value: request.comment,
  })
  if (error) throw new Error('Не удалось отправить заявку. Попробуйте ещё раз.')
}

export const quoteRequestsPageSize = 20

export async function fetchQuoteRequests(page: number, signal: AbortSignal) {
  if (!supabase) throw new Error('Подключение к Supabase не настроено.')
  const start = page * quoteRequestsPageSize
  const { data, error } = await supabase.from('site_quote_requests')
    .select('id, contact, comment, created_at')
    .order('created_at', { ascending: false }).order('id', { ascending: false })
    .range(start, start + quoteRequestsPageSize).abortSignal(signal)
  if (error) throw new Error('Не удалось загрузить заявки.')
  return { requests: data.slice(0, quoteRequestsPageSize) as QuoteRequest[], hasNext: data.length > quoteRequestsPageSize }
}

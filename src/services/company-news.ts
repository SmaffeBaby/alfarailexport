import { supabase } from './supabase'
import {
  defaultCompany, defaultNews, readCompanySettings, readNewsSettings, type CompanyRecord, type NewsRecord,
} from '../utils/company-news'

export async function fetchCompanyOverview(signal: AbortSignal): Promise<CompanyRecord> {
  if (!supabase) return defaultCompany
  const { data, error } = await supabase.from('site_home_editorial')
    .select('company_revision, company_settings').eq('id', 1).abortSignal(signal).single()
  if (error) throw new Error('Не удалось загрузить информацию о компании.')
  return { revision: data.company_revision, settings: readCompanySettings(data.company_settings) }
}

export async function saveCompanyOverview(record: CompanyRecord): Promise<CompanyRecord> {
  if (!supabase) throw new Error('Подключение к Supabase не настроено.')
  const { data, error } = await supabase.from('site_home_editorial')
    .update({ company_settings: record.settings, company_revision: record.revision + 1 }).eq('id', 1)
    .eq('company_revision', record.revision).select('company_revision, company_settings').maybeSingle()
  if (error) throw new Error('Не удалось сохранить информацию о компании.')
  if (!data) throw new Error('Настройки изменились в другой вкладке. Скопируйте свои правки и обновите страницу.')
  return { revision: data.company_revision, settings: readCompanySettings(data.company_settings) }
}

export async function fetchNews(signal: AbortSignal): Promise<NewsRecord> {
  if (!supabase) return defaultNews
  const { data, error } = await supabase.from('site_home_editorial')
    .select('news_revision, news_settings').eq('id', 1).abortSignal(signal).single()
  if (error) throw new Error('Не удалось загрузить новости.')
  return { revision: data.news_revision, ...readNewsSettings(data.news_settings) }
}

export async function saveNews({ revision, ...settings }: NewsRecord): Promise<NewsRecord> {
  if (!supabase) throw new Error('Подключение к Supabase не настроено.')
  const { data, error } = await supabase.from('site_home_editorial')
    .update({ news_settings: settings, news_revision: revision + 1 }).eq('id', 1)
    .eq('news_revision', revision).select('news_revision, news_settings').maybeSingle()
  if (error) throw new Error('Не удалось сохранить новости.')
  if (!data) throw new Error('Настройки изменились в другой вкладке. Скопируйте свои правки и обновите страницу.')
  return { revision: data.news_revision, ...readNewsSettings(data.news_settings) }
}

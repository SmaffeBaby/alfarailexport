import { createClient } from '@supabase/supabase-js'

const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()
const url = import.meta.env.VITE_SUPABASE_URL?.trim() || (window.location.origin + '/supabase')

export const supabase = key ? createClient(url, key, {
  auth: { detectSessionInUrl: false },
}) : null

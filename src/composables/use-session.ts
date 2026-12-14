import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../services/supabase'

export function useSession() {
  const [session, setSession] = useState<Session | null>()

  useEffect(() => {
    const listener = supabase?.auth.onAuthStateChange((_event, session) => setSession(session))
    return () => listener?.data.subscription.unsubscribe()
  }, [])

  return session
}

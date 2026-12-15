import { queryOptions, type QueryClient } from '@tanstack/react-query'
import { supabase, supabaseUrl } from '../services/supabase'

const cacheName = 'alfrail-public-media-v1'
const maxAge = 5 * 60 * 1000

type MediaRecord = { revision: number }
type CacheEntry<T> = { record: T; checkedAt: number }
type MediaKey = readonly ['public-media', string]

function cacheUrl(key: MediaKey) {
  const url = new URL(`/.cache/public-media/${key[1]}`, window.location.origin)
  url.searchParams.set('source', supabaseUrl)
  return url.href
}

async function openCache() {
  try {
    return await globalThis.caches?.open(cacheName)
  } catch {
    return undefined
  }
}

async function readEntry<T>(cache: Cache | undefined, url: string): Promise<CacheEntry<T> | undefined> {
  try {
    const response = await cache?.match(url)
    return await response?.json()
  } catch {
    return undefined
  }
}

export function publicMediaQuery<T extends MediaRecord>(
  name: string,
  table: string,
  fetchRecord: (signal: AbortSignal) => Promise<T>,
  revisionColumn = 'revision',
) {
  const queryKey: MediaKey = ['public-media', name]

  return queryOptions({
    queryKey,
    queryFn: async ({ signal }) => {
      if (!supabase) return fetchRecord(signal)
      const cache = await openCache()
      if (!cache) return fetchRecord(signal)
      const url = cacheUrl(queryKey)
      const entry = await readEntry<T>(cache, url)
      signal.throwIfAborted()
      const checkedAt = Date.now()
      if (entry && entry.checkedAt <= checkedAt && checkedAt - entry.checkedAt < maxAge) {
        return entry.record
      }

      let record: T
      if (entry) {
        const { data, error } = await supabase.from(table)
          .select(revisionColumn).eq('id', 1).abortSignal(signal).single()
        const revision = (data as Record<string, unknown> | null)?.[revisionColumn]
        record = !error && revision === entry.record.revision ? entry.record : await fetchRecord(signal)
      } else {
        record = await fetchRecord(signal)
      }
      signal.throwIfAborted()
      try {
        await cache.put(url, Response.json({ record, checkedAt }))
      } catch {
        // A full or disabled browser cache should never block rendering.
      }
      return record
    },
  })
}

export async function invalidatePublicMedia(client: QueryClient, queryKey: MediaKey) {
  await client.cancelQueries({ queryKey })
  const cache = await openCache()
  try {
    await cache?.delete(cacheUrl(queryKey))
  } catch {
    // The in-memory query can still be invalidated if browser storage is unavailable.
  }
  await client.invalidateQueries({ queryKey })
}

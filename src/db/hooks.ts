import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './db'
import type { Kokoro } from './types'

export function useKokoro(): Kokoro[] | undefined {
  return useLiveQuery(() => db.kokoro.toArray(), [])
}

export function useJobs() {
  return useLiveQuery(() => db.jobs.orderBy('order').toArray(), [])
}

export function useAllTags(): string[] {
  return (
    useLiveQuery(async () => {
      const keys = await db.kokoro.orderBy('tags').uniqueKeys()
      return keys.map(String)
    }, []) ?? []
  )
}

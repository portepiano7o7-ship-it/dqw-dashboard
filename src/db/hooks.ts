import { useLiveQuery } from 'dexie-react-hooks'
import { db, defaultLevel } from './db'
import type { Equipment, JobLevel, Kokoro } from './types'

export function useKokoro(): Kokoro[] | undefined {
  return useLiveQuery(() => db.kokoro.toArray(), [])
}

export function useEquipment(): Equipment[] | undefined {
  return useLiveQuery(() => db.equipment.toArray(), [])
}

export function useJobs() {
  return useLiveQuery(() => db.jobs.orderBy('order').toArray(), [])
}

export function useCharacters() {
  return useLiveQuery(() => db.characters.orderBy('order').toArray(), [])
}

/** `${characterId}|${jobId}` → JobLevel。行がなければ getLevel が Lv1 を返す */
export function useJobLevels() {
  const rows = useLiveQuery(() => db.jobLevels.toArray(), [])
  const map = new Map((rows ?? []).map((r) => [`${r.characterId}|${r.jobId}`, r]))
  return {
    loaded: rows !== undefined,
    get: (characterId: string, jobId: string): JobLevel => map.get(`${characterId}|${jobId}`) ?? defaultLevel(characterId, jobId),
  }
}

export function useAllTags(): string[] {
  return (
    useLiveQuery(async () => {
      const keys = await db.kokoro.orderBy('tags').uniqueKeys()
      return keys.map(String)
    }, []) ?? []
  )
}

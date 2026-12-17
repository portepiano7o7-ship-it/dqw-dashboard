import Dexie, { type EntityTable, type Table } from 'dexie'
import type { Character, Equipment, GameEvent, Job, JobLevel, Kokoro, Meta, Party, TaskCheck } from './types'
import { presetCharacters, presetJobs } from './seed'
import { migrateJobsV1, withEquipSlots, type JobV1 } from './migrate'

export class DqwDB extends Dexie {
  kokoro!: EntityTable<Kokoro, 'id'>
  equipment!: EntityTable<Equipment, 'id'>
  characters!: EntityTable<Character, 'id'>
  jobs!: EntityTable<Job, 'id'>
  jobLevels!: Table<JobLevel, [string, string]>
  events!: EntityTable<GameEvent, 'id'>
  taskChecks!: Table<TaskCheck, [string, string, string]>
  parties!: EntityTable<Party, 'id'>
  meta!: EntityTable<Meta, 'key'>

  constructor(name = 'dqw-dashboard') {
    super(name)
    this.version(1).stores({
      kokoro: 'id, name, grade, *tags',
      jobs: 'id, order',
      events: 'id, endAt',
      taskChecks: '[eventId+taskId+date], eventId',
      parties: 'id',
      meta: 'key',
    })
    // v2: キャラ別の職業レベル、職業区分ごとのスロット数
    this.version(2)
      .stores({
        characters: 'id, order',
        jobLevels: '[characterId+jobId], characterId, jobId',
      })
      .upgrade(async (tx) => {
        const old = (await tx.table('jobs').toArray()) as JobV1[]
        const { jobs, characters, jobLevels } = migrateJobsV1(old)
        await tx.table('jobs').clear()
        await tx.table('jobs').bulkAdd(jobs)
        await tx.table('characters').bulkAdd(characters)
        await tx.table('jobLevels').bulkAdd(jobLevels)
      })
    // v3: 装備の一覧と編成の装備枠
    this.version(3)
      .stores({ equipment: 'id, name, part' })
      .upgrade(async (tx) => {
        await tx.table('parties').toCollection().modify((p: Party) => {
          Object.assign(p, withEquipSlots(p))
        })
      })
    this.on('populate', (tx) => {
      tx.table('jobs').bulkAdd(presetJobs())
      tx.table('characters').bulkAdd(presetCharacters())
    })
  }
}

export const db = new DqwDB()

export async function getMeta<T>(key: string): Promise<T | undefined> {
  return (await db.meta.get(key))?.value as T | undefined
}

export async function setMeta(key: string, value: unknown): Promise<void> {
  await db.meta.put({ key, value })
}

export const defaultLevel = (characterId: string, jobId: string): JobLevel => ({ characterId, jobId, level: 1, targetLevel: null, costLimit: null })

export async function updateJobLevel(characterId: string, jobId: string, patch: Partial<JobLevel>): Promise<void> {
  await db.transaction('rw', db.jobLevels, async () => {
    const cur = (await db.jobLevels.get([characterId, jobId])) ?? defaultLevel(characterId, jobId)
    await db.jobLevels.put({ ...cur, ...patch, characterId, jobId })
  })
}

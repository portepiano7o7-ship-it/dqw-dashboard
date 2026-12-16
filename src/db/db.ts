import Dexie, { type EntityTable, type Table } from 'dexie'
import type { GameEvent, Job, Kokoro, Meta, Party, TaskCheck } from './types'
import { presetJobs } from './seed'

export class DqwDB extends Dexie {
  kokoro!: EntityTable<Kokoro, 'id'>
  jobs!: EntityTable<Job, 'id'>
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
    this.on('populate', (tx) => {
      tx.table('jobs').bulkAdd(presetJobs())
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

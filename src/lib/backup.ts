import { db, setMeta } from '../db/db'
import { migrateJobsV1, withEquipSlots, type JobV1 } from '../db/migrate'
import type { Character, Equipment, GameEvent, Job, JobLevel, Kokoro, Party, TaskCheck } from '../db/types'

export const BACKUP_APP = 'dqw-dashboard'
export const BACKUP_VERSION = 3

export interface BackupData {
  kokoro: Kokoro[]
  equipment: Equipment[]
  characters: Character[]
  jobs: Job[]
  jobLevels: JobLevel[]
  events: GameEvent[]
  taskChecks: TaskCheck[]
  parties: Party[]
}

export interface BackupFile {
  app: typeof BACKUP_APP
  version: number
  exportedAt: string
  data: BackupData
}

export async function exportAll(): Promise<BackupFile> {
  const [kokoro, equipment, characters, jobs, jobLevels, events, taskChecks, parties] = await Promise.all([
    db.kokoro.toArray(),
    db.equipment.toArray(),
    db.characters.toArray(),
    db.jobs.toArray(),
    db.jobLevels.toArray(),
    db.events.toArray(),
    db.taskChecks.toArray(),
    db.parties.toArray(),
  ])
  return {
    app: BACKUP_APP,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    data: { kokoro, equipment, characters, jobs, jobLevels, events, taskChecks, parties },
  }
}

const COMMON_KEYS = ['kokoro', 'jobs', 'events', 'taskChecks', 'parties'] as const

/** 読み込み＋古い形式（v1）の変換 */
export function parseBackup(json: string): BackupFile {
  let obj: unknown
  try {
    obj = JSON.parse(json)
  } catch {
    throw new Error('JSONとして読み込めませんでした')
  }
  const f = obj as Partial<BackupFile>
  if (f?.app !== BACKUP_APP) throw new Error('このアプリのバックアップファイルではありません')
  if (typeof f.version !== 'number' || f.version > BACKUP_VERSION)
    throw new Error('新しいバージョンのバックアップです。アプリを更新してください')
  const d = f.data as Partial<BackupData> | undefined
  if (!d || COMMON_KEYS.some((k) => !Array.isArray(d[k]))) throw new Error('バックアップの中身が壊れています')
  let data = d as BackupData
  if (f.version === 1) {
    const { jobs, characters, jobLevels } = migrateJobsV1(d.jobs as unknown as JobV1[])
    data = { ...data, jobs, characters, jobLevels }
  } else if (!Array.isArray(d.characters) || !Array.isArray(d.jobLevels)) throw new Error('バックアップの中身が壊れています')
  if (f.version < 3) data = { ...data, equipment: [], parties: data.parties.map(withEquipSlots) }
  else if (!Array.isArray(d.equipment)) throw new Error('バックアップの中身が壊れています')
  return { ...(f as BackupFile), version: BACKUP_VERSION, data }
}

/** 現在のデータをすべて置き換えて復元 */
export async function importAll(file: BackupFile): Promise<void> {
  const d = file.data
  const tables = [db.kokoro, db.equipment, db.characters, db.jobs, db.jobLevels, db.events, db.taskChecks, db.parties]
  await db.transaction('rw', tables, async () => {
    await Promise.all(tables.map((t) => t.clear()))
    await db.kokoro.bulkAdd(d.kokoro)
    await db.equipment.bulkAdd(d.equipment)
    await db.characters.bulkAdd(d.characters)
    await db.jobs.bulkAdd(d.jobs)
    await db.jobLevels.bulkAdd(d.jobLevels)
    await db.events.bulkAdd(d.events)
    await db.taskChecks.bulkAdd(d.taskChecks)
    await db.parties.bulkAdd(d.parties)
  })
}

export function backupFileName(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `dqw-backup-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.json`
}

/** ファイルとして保存（共有シート対応端末では共有シートでiCloud Drive等に保存できる） */
export async function downloadBackup(): Promise<void> {
  const file = await exportAll()
  const json = JSON.stringify(file, null, 1)
  const name = backupFileName()
  const blob = new Blob([json], { type: 'application/json' })
  const shareFile = new File([blob], name, { type: 'application/json' })
  if (navigator.canShare?.({ files: [shareFile] })) {
    try {
      await navigator.share({ files: [shareFile], title: name })
      await setMeta('lastBackupAt', Date.now())
      return
    } catch (e) {
      if ((e as Error).name === 'AbortError') return
      // 共有失敗時は通常ダウンロードにフォールバック
    }
  }
  downloadBlob(blob, name)
  await setMeta('lastBackupAt', Date.now())
}

export function downloadBlob(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

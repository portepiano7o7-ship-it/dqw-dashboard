import { db, setMeta } from '../db/db'
import type { GameEvent, Job, Kokoro, Party, TaskCheck } from '../db/types'

export const BACKUP_APP = 'dqw-dashboard'
export const BACKUP_VERSION = 1

export interface BackupData {
  kokoro: Kokoro[]
  jobs: Job[]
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
  const [kokoro, jobs, events, taskChecks, parties] = await Promise.all([
    db.kokoro.toArray(),
    db.jobs.toArray(),
    db.events.toArray(),
    db.taskChecks.toArray(),
    db.parties.toArray(),
  ])
  return {
    app: BACKUP_APP,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    data: { kokoro, jobs, events, taskChecks, parties },
  }
}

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
  const d = f.data
  const keys: (keyof BackupData)[] = ['kokoro', 'jobs', 'events', 'taskChecks', 'parties']
  if (!d || keys.some((k) => !Array.isArray(d[k]))) throw new Error('バックアップの中身が壊れています')
  return f as BackupFile
}

/** 現在のデータをすべて置き換えて復元 */
export async function importAll(file: BackupFile): Promise<void> {
  const { kokoro, jobs, events, taskChecks, parties } = file.data
  await db.transaction('rw', [db.kokoro, db.jobs, db.events, db.taskChecks, db.parties], async () => {
    await Promise.all([db.kokoro.clear(), db.jobs.clear(), db.events.clear(), db.taskChecks.clear(), db.parties.clear()])
    await db.kokoro.bulkAdd(kokoro)
    await db.jobs.bulkAdd(jobs)
    await db.events.bulkAdd(events)
    await db.taskChecks.bulkAdd(taskChecks)
    await db.parties.bulkAdd(parties)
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

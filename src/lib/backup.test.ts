import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { db } from '../db/db'
import { exportAll, importAll, parseBackup } from './backup'
import { gameDate } from './date'

describe('backup', () => {
  it('書き出し→全削除→読み込みで元に戻る', async () => {
    await db.open()
    const jobs = await db.jobs.toArray()
    expect(jobs.length).toBeGreaterThan(0) // プリセット投入済み
    await db.kokoro.add({ id: 'k1', name: 'スライム', grade: 'S', colors: ['青'], cost: 10, count: 1, tags: ['回復'], memo: '', updatedAt: 1 })
    await db.taskChecks.add({ eventId: 'e', taskId: 't', date: '2026-12-16' })
    const before = await exportAll()
    const json = JSON.stringify(before)
    await db.kokoro.clear()
    await db.jobs.clear()
    await importAll(parseBackup(json))
    const after = await exportAll()
    expect(after.data).toEqual(before.data)
  })
  it('不正なファイルを拒否', () => {
    expect(() => parseBackup('xx')).toThrow()
    expect(() => parseBackup('{"app":"other"}')).toThrow()
    expect(() => parseBackup('{"app":"dqw-dashboard","version":1,"data":{}}')).toThrow()
  })
})

describe('gameDate', () => {
  it('4時前は前日扱い', () => {
    expect(gameDate(new Date(2026, 11, 16, 3, 59))).toBe('2026-12-15')
    expect(gameDate(new Date(2026, 11, 16, 4, 0))).toBe('2026-12-16')
  })
})

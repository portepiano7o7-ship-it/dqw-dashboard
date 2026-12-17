import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { describe, expect, it } from 'vitest'
import { DqwDB } from './db'
import { parseBackup } from '../lib/backup'

const v1Job = (id: string, tier: string, extra = {}) => ({
  id, name: id, tier, level: 1, targetLevel: null, slotColors: ['黄', '赤', '青', null], costLimit: null, memo: '', order: 0, ...extra,
})

describe('v1→v2 移行', () => {
  it('既存DBを移行: キャラ4人作成、スロット数を区分に合わせる、レベルはキャラ1へ', async () => {
    const name = 'migrate-test'
    const old = new Dexie(name)
    old.version(1).stores({ kokoro: 'id, name, grade, *tags', jobs: 'id, order', events: 'id, endAt', taskChecks: '[eventId+taskId+date], eventId', parties: 'id', meta: 'key' })
    await old.table('jobs').bulkAdd([v1Job('戦士', '基本', { level: 30, targetLevel: 50 }), v1Job('賢者', '上級')])
    old.close()

    const db = new DqwDB(name)
    await db.open()
    const chars = await db.characters.orderBy('order').toArray()
    expect(chars.map((c) => c.name)).toEqual(['キャラ1', 'キャラ2', 'キャラ3', 'キャラ4'])
    const jobs = await db.jobs.toArray()
    expect(jobs.find((j) => j.id === '戦士')!.slotColors).toEqual(['黄', '赤', '青'])
    expect(jobs.find((j) => j.id === '賢者')!.slotColors).toEqual(['黄', '赤', '青', null])
    expect('level' in jobs[0]).toBe(false)
    const levels = await db.jobLevels.toArray()
    expect(levels).toEqual([{ characterId: chars[0].id, jobId: '戦士', level: 30, targetLevel: 50, costLimit: null }])
    db.close()
  })

  it('v1バックアップも読み込める', () => {
    const json = JSON.stringify({
      app: 'dqw-dashboard', version: 1, exportedAt: '2026-12-16T00:00:00Z',
      data: { kokoro: [], jobs: [v1Job('戦士', '基本')], events: [], taskChecks: [], parties: [] },
    })
    const b = parseBackup(json)
    expect(b.version).toBe(3)
    expect(b.data.equipment).toEqual([])
    expect(b.data.characters).toHaveLength(4)
    expect(b.data.jobs[0].slotColors).toHaveLength(3)
  })
})

const oldParty = { id: 'p1', name: '編成', members: [{ jobId: null, kokoroIds: ['k', null, null, null] }], memo: '', updatedAt: 1 }

describe('v2→v3 移行（装備）', () => {
  it('既存DBの編成に空の装備枠を足す', async () => {
    const name = 'migrate-test-v3'
    const old = new Dexie(name)
    old.version(2).stores({ kokoro: 'id, name, grade, *tags', jobs: 'id, order', events: 'id, endAt', taskChecks: '[eventId+taskId+date], eventId', parties: 'id', meta: 'key', characters: 'id, order', jobLevels: '[characterId+jobId], characterId, jobId' })
    await old.table('parties').add(oldParty)
    old.close()

    const db = new DqwDB(name)
    await db.open()
    const [p] = await db.parties.toArray()
    expect(p.members[0].kokoroIds).toEqual(['k', null, null, null])
    expect(p.members[0].equipIds).toEqual([null, null, null, null, null, null, null])
    expect(await db.equipment.count()).toBe(0)
    db.close()
  })

  it('v2バックアップも読み込める', () => {
    const json = JSON.stringify({
      app: 'dqw-dashboard', version: 2, exportedAt: '2026-12-16T00:00:00Z',
      data: { kokoro: [], characters: [], jobs: [], jobLevels: [], events: [], taskChecks: [], parties: [oldParty] },
    })
    const b = parseBackup(json)
    expect(b.data.equipment).toEqual([])
    expect(b.data.parties[0].members[0].equipIds).toHaveLength(7)
  })
})

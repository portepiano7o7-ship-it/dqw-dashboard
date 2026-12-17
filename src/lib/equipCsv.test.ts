import { describe, expect, it } from 'vitest'
import { parseEquipCsv } from './equipCsv'
import { equipCandidates, findEquipOveruse } from './partyRules'
import type { Equipment } from '../db/types'

describe('parseEquipCsv', () => {
  it('ヘッダー・別名・完凸・省略・全角', () => {
    const r = parseEquipCsv(
      '名前,部位,凸数,レベル,数,メモ\n' +
        'ロトのつるぎ,武器,4,70,1,錬金済\n' +
        'ロトのたて,たて,完凸,Lv40\n' +
        'ロトのよろい上,鎧上,２凸\n' +
        'ほしふるうでわ\tアクセ\t0\t1\t2\t',
    )
    expect(r.errors).toEqual([])
    expect(r.rows).toEqual([
      { name: 'ロトのつるぎ', part: '武器', limitBreak: 4, level: 70, count: 1, memo: '錬金済' },
      { name: 'ロトのたて', part: '盾', limitBreak: 4, level: 40, count: 1, memo: '' },
      { name: 'ロトのよろい上', part: 'よろい上', limitBreak: 2, level: 1, count: 1, memo: '' },
      { name: 'ほしふるうでわ', part: 'アクセサリー', limitBreak: 0, level: 1, count: 2, memo: '' },
    ])
  })
  it('不正な行はエラーにして他は読む', () => {
    const r = parseEquipCsv('A,足\nB,武器,5\nC,頭,0,0\nD,よろい下')
    expect(r.rows.map((x) => x.name)).toEqual(['D'])
    expect(r.errors).toHaveLength(3)
  })
})

const eq = (id: string, p: Partial<Equipment> = {}): Equipment => ({ id, name: id, part: '武器', limitBreak: 0, level: 1, count: 1, memo: '', updatedAt: 0, ...p })

describe('装備の編成ルール', () => {
  it('数を超える使用を検出', () => {
    const map = new Map([eq('a'), eq('b', { part: 'アクセサリー', count: 2 })].map((x) => [x.id, x]))
    const member = (ids: (string | null)[]) => ({ jobId: null, kokoroIds: [], equipIds: ids })
    const party = { members: [member(['a', null, null, null, null, 'b', 'b']), member(['a', null, null, null, null, null, null])] }
    expect(findEquipOveruse(party, map)).toEqual([{ id: 'a', used: 2, owned: 1 }])
  })
  it('候補は部位一致のみ、凸数→レベル順', () => {
    const list = [eq('x', { limitBreak: 1, level: 50 }), eq('y', { limitBreak: 4 }), eq('z', { limitBreak: 1, level: 60 }), eq('h', { part: '頭' }), eq('n', { count: 0 })]
    expect(equipCandidates(list, '武器', '').map((e) => e.id)).toEqual(['y', 'z', 'x'])
  })
})

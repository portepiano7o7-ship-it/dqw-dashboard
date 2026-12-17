import { describe, expect, it } from 'vitest'
import { slotColorOptions, type Kokoro } from '../db/types'
import { candidates, costOver, findOveruse, isColorMatch, memberCost } from './partyRules'

const k = (id: string, over: Partial<Kokoro> = {}): Kokoro => ({
  id, name: id, grade: 'S', colors: ['黄'], cost: 50, count: 1, tags: [], memo: '', updatedAt: 0, ...over,
})

describe('isColorMatch', () => {
  it('同色・虹スロット・2色こころ', () => {
    expect(isColorMatch('黄', ['黄'])).toBe(true)
    expect(isColorMatch('赤', ['黄'])).toBe(false)
    expect(isColorMatch('虹', ['青'])).toBe(true)
    expect(isColorMatch('紫', ['黄', '紫'])).toBe(true)
    expect(isColorMatch(null, ['黄'])).toBe(false)
  })
  it('混合色・特殊色スロット', () => {
    expect(isColorMatch('赤/黄', ['赤'])).toBe(true)
    expect(isColorMatch('赤/黄', ['黄'])).toBe(true)
    expect(isColorMatch('赤/黄', ['青'])).toBe(false)
    expect(isColorMatch('赤/黒', ['赤'])).toBe(true)
    expect(isColorMatch('青/白', ['緑'])).toBe(false)
    expect(isColorMatch('紫/緑', ['青', '緑'])).toBe(true)
    expect(isColorMatch('黄/黒', ['虹'])).toBe(true)
    expect(isColorMatch('赤/黒', ['黒'])).toBe(true)
    expect(isColorMatch('青/白', ['白'])).toBe(true)
    expect(isColorMatch('黄', ['黒'])).toBe(false)
  })
  it('基本職は単色と虹のみ、上級・特級は混合色も選べる', () => {
    expect(slotColorOptions('基本')).toEqual(['黄', '赤', '青', '紫', '緑', '虹'])
    expect(slotColorOptions('上級')).toHaveLength(19)
    expect(slotColorOptions('特級')).toContain('赤/黒')
  })
})

describe('findOveruse / memberCost', () => {
  const map = new Map([k('a', { count: 1, cost: 40 }), k('b', { count: 2, cost: 30 })].map((x) => [x.id, x]))
  it('所持数を超える使用を検出', () => {
    const party = { members: [{ jobId: null, kokoroIds: ['a', 'b', null, null], equipIds: [] }, { jobId: null, kokoroIds: ['a', 'b', null, null], equipIds: [] }] }
    expect(findOveruse(party, map)).toEqual([{ id: 'a', used: 2, owned: 1 }])
  })
  it('コスト合計とコスト上限', () => {
    expect(memberCost(['a', 'b', null, 'zz'], map)).toBe(70)
    expect(costOver(60, 70)).toBe(true)
    expect(costOver(null, 999)).toBe(false)
  })
})

describe('candidates', () => {
  const list = [
    k('red', { colors: ['赤'], grade: 'S' }),
    k('yelA', { colors: ['黄'], grade: 'A', tags: ['回復'] }),
    k('yelS', { colors: ['黄'], grade: 'S' }),
    k('none', { colors: ['黄'], count: 0 }),
  ]
  it('S覚醒はSより上に並ぶ', () => {
    const l = [k('s', { grade: 'S' }), k('w', { grade: 'S覚醒' })]
    expect(candidates(l, { slotColor: '黄', matchOnly: true, tag: null, query: '' }).map((x) => x.id)).toEqual(['w', 's'])
  })
  it('色一致のみ・グレード順・所持0は除外', () => {
    expect(candidates(list, { slotColor: '黄', matchOnly: true, tag: null, query: '' }).map((x) => x.id)).toEqual(['yelS', 'yelA'])
  })
  it('色一致OFFでも一致が先頭', () => {
    expect(candidates(list, { slotColor: '黄', matchOnly: false, tag: null, query: '' }).map((x) => x.id)).toEqual(['yelS', 'yelA', 'red'])
  })
  it('タグで絞り込み', () => {
    expect(candidates(list, { slotColor: '黄', matchOnly: false, tag: '回復', query: '' }).map((x) => x.id)).toEqual(['yelA'])
  })
})

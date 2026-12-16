import { describe, expect, it } from 'vitest'
import { parseKokoroCsv } from './csvImport'

describe('parseKokoroCsv', () => {
  it('ヘッダー・2色・タグ・省略・全角を処理', () => {
    const r = parseKokoroCsv(
      '名前,グレード,色,コスト,所持数,タグ,メモ\n' +
        'キラーマシン,S,黄,56,2,斬撃UP;メタル,\n' +
        'デスタムーア,ａ,黄/紫,９０\n' +
        'スライム\tB\t青\t10\t1\t回復、スライム系\tメモ',
    )
    expect(r.errors).toEqual([])
    expect(r.rows).toEqual([
      { name: 'キラーマシン', grade: 'S', colors: ['黄'], cost: 56, count: 2, tags: ['斬撃UP', 'メタル'], memo: '' },
      { name: 'デスタムーア', grade: 'A', colors: ['黄', '紫'], cost: 90, count: 1, tags: [], memo: '' },
      { name: 'スライム', grade: 'B', colors: ['青'], cost: 10, count: 1, tags: ['回復', 'スライム系'], memo: 'メモ' },
    ])
  })
  it('S覚醒・黒白', () => {
    const r = parseKokoroCsv('A,S覚醒,黒,10\nB,覚醒,白/赤,10\nC,s覚醒,黄,10')
    expect(r.errors).toEqual([])
    expect(r.rows.map((x) => [x.grade, x.colors])).toEqual([['S覚醒', ['黒']], ['S覚醒', ['白', '赤']], ['S覚醒', ['黄']]])
  })
  it('不正な行はエラーにして他は読む', () => {
    const r = parseKokoroCsv('A,X,黄,10\nB,S,橙,10\nC,S,黄,\nD,S,赤,20')
    expect(r.rows.map((x) => x.name)).toEqual(['D'])
    expect(r.errors).toHaveLength(3)
  })
  it('クォート内のカンマ', () => {
    const r = parseKokoroCsv('"ゴーレム",S,赤,40,1,"a,b",メモ')
    expect(r.rows[0]).toMatchObject({ name: 'ゴーレム', tags: ['a,b'], memo: 'メモ' })
  })
})

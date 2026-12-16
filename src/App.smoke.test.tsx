// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import App from './App'
import { db, updateJobLevel } from './db/db'

afterEach(cleanup)
const flush = () => act(() => new Promise((r) => setTimeout(r, 50)))

describe('App smoke', () => {
  it('全タブを描画できる', async () => {
    await db.kokoro.add({ id: 'k1', name: 'キラーマシン', grade: 'A', colors: ['黄'], cost: 56, count: 1, tags: ['斬撃UP'], memo: '', updatedAt: 1 })
    await db.events.add({ id: 'e1', name: 'テストイベント', startAt: '2000-01-01T00:00', endAt: '2999-01-01T00:00', tasks: [{ id: 't1', label: '周回', daily: true }], memo: '' })
    render(<App />)
    await flush()
    expect(screen.getByText('テストイベント')).toBeTruthy()
    expect(screen.getByText('周回')).toBeTruthy()
    for (const [tab, text] of [['こころ', 'キラーマシン'], ['職業', 'バトルマスター'], ['イベント', 'カレンダーに追加'], ['編成', '＋新規'], ['設定', 'バックアップを書き出す']]) {
      fireEvent.click(screen.getAllByText(tab).at(-1)!)
      await flush()
      expect(screen.getAllByText(new RegExp(text)).length).toBeGreaterThan(0)
    }
  })

  it('編成: キャラ別コスト上限・基本職は3スロット', async () => {
    const jobs = await db.jobs.toArray()
    const basic = jobs.find((j) => j.tier === '基本')!
    const upper = jobs.find((j) => j.tier === '上級')!
    expect(basic.slotColors).toHaveLength(3)
    expect(upper.slotColors).toHaveLength(4)
    const [c1] = await db.characters.orderBy('order').toArray()
    await db.jobs.update(basic.id, { slotColors: ['黄', '赤', '青'] })
    await updateJobLevel(c1.id, basic.id, { level: 50, costLimit: 50 })
    location.hash = 'party'
    render(<App />)
    await flush()
    fireEvent.click(screen.getByText('＋新規'))
    await flush()
    expect(screen.getByText('キャラ1')).toBeTruthy()
    fireEvent.change(screen.getAllByRole('combobox')[0], { target: { value: basic.id } })
    await flush()
    expect(screen.getAllByRole('combobox')[0].textContent).toContain(`${basic.name}（Lv50）`)
    expect(screen.getAllByText('＋')).toHaveLength(3)
    fireEvent.click(screen.getAllByText('＋')[0])
    await flush()
    fireEvent.click(screen.getByText('キラーマシン'))
    await flush()
    expect(screen.getByText(/コスト 56 \/ 50/)).toBeTruthy()
    // キャラ2は同じ職業でもコスト上限なし
    fireEvent.change(screen.getAllByRole('combobox')[1], { target: { value: basic.id } })
    await flush()
    expect(screen.getAllByRole('combobox')[1].textContent).toContain(`${basic.name}（Lv1）`)
  })
})

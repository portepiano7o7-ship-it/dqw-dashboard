import { useState } from 'react'
import { db } from '../../db/db'
import { useAllTags } from '../../db/hooks'
import { GRADES, type Color, type Kokoro } from '../../db/types'
import { ColorPicker, Field, Segmented, Sheet, TagInput } from '../../components/ui'
import { newId } from '../../lib/id'

export function KokoroForm({ initial, onClose }: { initial?: Kokoro; onClose: () => void }) {
  const tags = useAllTags()
  const [k, setK] = useState<Kokoro>(
    initial ?? { id: newId(), name: '', grade: 'S', colors: ['黄'], cost: 0, count: 1, tags: [], memo: '', updatedAt: 0 },
  )
  const [error, setError] = useState('')
  const set = (p: Partial<Kokoro>) => setK((s) => ({ ...s, ...p }))
  const second = k.colors[1] ?? null

  const save = async () => {
    const name = k.name.trim()
    if (!name) return setError('名前を入力してください')
    const dup = await db.kokoro.where('name').equals(name).filter((x) => x.grade === k.grade && x.id !== k.id).first()
    if (dup) return setError(`「${name}」${k.grade}は登録済みです。所持数を増やしてください`)
    await db.kokoro.put({ ...k, name, updatedAt: Date.now() })
    onClose()
  }
  const remove = async () => {
    if (!initial || !confirm(`「${initial.name}」${initial.grade}を削除しますか？`)) return
    await db.kokoro.delete(initial.id)
    onClose()
  }

  return (
    <Sheet title={initial ? 'こころを編集' : 'こころを追加'} onClose={onClose}>
      <Field label="名前">
        <input value={k.name} onChange={(e) => set({ name: e.target.value })} placeholder="例: キラーマシン" />
      </Field>
      <Field label="グレード">
        <Segmented options={GRADES} value={k.grade} onChange={(grade) => set({ grade })} />
      </Field>
      <Field label="色">
        <ColorPicker value={k.colors[0]} onChange={(c) => set({ colors: [c as Color, ...(second && second !== c ? [second] : [])] })} />
      </Field>
      <Field label="2色目（2色こころのみ）">
        <ColorPicker allowNull value={second} onChange={(c) => set({ colors: c && c !== k.colors[0] ? [k.colors[0], c] : [k.colors[0]] })} />
      </Field>
      <div className="row2">
        <Field label="コスト">
          <input type="number" inputMode="numeric" value={k.cost} onChange={(e) => set({ cost: Number(e.target.value) })} />
        </Field>
        <Field label="所持数">
          <input type="number" inputMode="numeric" min={0} value={k.count} onChange={(e) => set({ count: Number(e.target.value) })} />
        </Field>
      </div>
      <Field label="効果タグ（編成の絞り込みに使用）">
        <TagInput value={k.tags} onChange={(t) => set({ tags: t })} suggestions={tags} />
      </Field>
      <Field label="メモ">
        <textarea rows={2} value={k.memo} onChange={(e) => set({ memo: e.target.value })} />
      </Field>
      {error && <p className="error">{error}</p>}
      <div className="actions">
        {initial && (
          <button type="button" className="btn danger" onClick={remove}>
            削除
          </button>
        )}
        <button type="button" className="btn primary" onClick={save}>
          保存
        </button>
      </div>
    </Sheet>
  )
}

import { useState } from 'react'
import { db } from '../../db/db'
import { TIERS, type Job } from '../../db/types'
import { ColorPicker, Field, Segmented, Sheet } from '../../components/ui'
import { newId } from '../../lib/id'

const numOrNull = (s: string) => (s === '' ? null : Number(s))

export function JobForm({ initial, nextOrder, onClose }: { initial?: Job; nextOrder: number; onClose: () => void }) {
  const [j, setJ] = useState<Job>(
    initial ?? { id: newId(), name: '', tier: '基本', level: 1, targetLevel: null, slotColors: [null, null, null, null], costLimit: null, memo: '', order: nextOrder },
  )
  const set = (p: Partial<Job>) => setJ((s) => ({ ...s, ...p }))
  const save = async () => {
    if (!j.name.trim()) return
    await db.jobs.put({ ...j, name: j.name.trim() })
    onClose()
  }
  const remove = async () => {
    if (!initial || !confirm(`職業「${initial.name}」を削除しますか？`)) return
    await db.jobs.delete(initial.id)
    onClose()
  }
  return (
    <Sheet title={initial ? `${initial.name}を編集` : '職業を追加'} onClose={onClose}>
      <Field label="名前">
        <input value={j.name} onChange={(e) => set({ name: e.target.value })} />
      </Field>
      <Field label="区分">
        <Segmented options={TIERS} value={j.tier} onChange={(tier) => set({ tier })} />
      </Field>
      <div className="row2">
        <Field label="現在レベル">
          <input type="number" inputMode="numeric" value={j.level} onChange={(e) => set({ level: Number(e.target.value) })} />
        </Field>
        <Field label="目標レベル">
          <input type="number" inputMode="numeric" value={j.targetLevel ?? ''} onChange={(e) => set({ targetLevel: numOrNull(e.target.value) })} />
        </Field>
      </div>
      <Field label="こころ最大コスト（編成で超過チェック）">
        <input type="number" inputMode="numeric" value={j.costLimit ?? ''} onChange={(e) => set({ costLimit: numOrNull(e.target.value) })} />
      </Field>
      {j.slotColors.map((c, i) => (
        <Field key={i} label={`スロット${i + 1}の色`}>
          <ColorPicker allowNull value={c} onChange={(v) => set({ slotColors: j.slotColors.map((x, k) => (k === i ? v : x)) })} />
        </Field>
      ))}
      <Field label="メモ">
        <textarea rows={2} value={j.memo} onChange={(e) => set({ memo: e.target.value })} />
      </Field>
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

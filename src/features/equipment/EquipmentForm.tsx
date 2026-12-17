import { useState } from 'react'
import { db } from '../../db/db'
import { EQUIP_PARTS, MAX_LIMIT_BREAK, type Equipment } from '../../db/types'
import { Field, Segmented, Sheet } from '../../components/ui'
import { newId } from '../../lib/id'
import { limitBreakLabel } from '../../lib/partyRules'

const LB_OPTIONS = Array.from({ length: MAX_LIMIT_BREAK + 1 }, (_, i) => limitBreakLabel(i))

export function EquipmentForm({ initial, onClose }: { initial?: Equipment; onClose: () => void }) {
  const [e, setE] = useState<Equipment>(
    initial ?? { id: newId(), name: '', part: '武器', limitBreak: 0, level: 1, count: 1, memo: '', updatedAt: 0 },
  )
  const [error, setError] = useState('')
  const set = (p: Partial<Equipment>) => setE((s) => ({ ...s, ...p }))

  const save = async () => {
    const name = e.name.trim()
    if (!name) return setError('名前を入力してください')
    const dup = await db.equipment.where('name').equals(name).filter((x) => x.id !== e.id).first()
    if (dup) return setError(`「${name}」は登録済みです。数を増やしてください`)
    await db.equipment.put({ ...e, name, level: Math.max(1, e.level || 1), count: Math.max(0, e.count || 0), updatedAt: Date.now() })
    onClose()
  }
  const remove = async () => {
    if (!initial || !confirm(`「${initial.name}」を削除しますか？`)) return
    await db.equipment.delete(initial.id)
    onClose()
  }

  return (
    <Sheet title={initial ? '装備を編集' : '装備を追加'} onClose={onClose}>
      <Field label="名前">
        <input value={e.name} onChange={(ev) => set({ name: ev.target.value })} placeholder="例: ロトのつるぎ" />
      </Field>
      <Field label="部位">
        <Segmented options={EQUIP_PARTS} value={e.part} onChange={(part) => set({ part })} />
      </Field>
      <Field label="凸数">
        <Segmented options={LB_OPTIONS} value={limitBreakLabel(e.limitBreak)} onChange={(v) => set({ limitBreak: LB_OPTIONS.indexOf(v) })} />
      </Field>
      <div className="row2">
        <Field label="レベル">
          <input type="number" inputMode="numeric" min={1} value={e.level} onChange={(ev) => set({ level: Number(ev.target.value) })} />
        </Field>
        <Field label="数">
          <input type="number" inputMode="numeric" min={0} value={e.count} onChange={(ev) => set({ count: Number(ev.target.value) })} />
        </Field>
      </div>
      <Field label="メモ">
        <textarea rows={2} value={e.memo} onChange={(ev) => set({ memo: ev.target.value })} placeholder="錬金効果など" />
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

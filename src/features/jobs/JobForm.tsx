import { useState } from 'react'
import { db, updateJobLevel } from '../../db/db'
import { fitSlots } from '../../db/migrate'
import { slotColorOptions, TIERS, type Character, type Job, type JobLevel } from '../../db/types'
import { ColorPicker, Field, Segmented, Sheet } from '../../components/ui'
import { newId } from '../../lib/id'

const numOrNull = (s: string) => (s === '' ? null : Number(s))

export function JobForm({
  initial,
  character,
  level: initialLevel,
  nextOrder,
  onClose,
}: {
  initial?: Job
  character: Character
  level: JobLevel | null
  nextOrder: number
  onClose: () => void
}) {
  const [j, setJ] = useState<Job>(initial ?? { id: newId(), name: '', tier: '基本', slotColors: [null, null, null], memo: '', order: nextOrder })
  const [lv, setLv] = useState({
    level: initialLevel?.level ?? 1,
    targetLevel: initialLevel?.targetLevel ?? null,
    costLimit: initialLevel?.costLimit ?? null,
  })
  const set = (p: Partial<Job>) => setJ((s) => ({ ...s, ...p }))

  const save = async () => {
    if (!j.name.trim()) return
    await db.jobs.put({ ...j, name: j.name.trim() })
    await updateJobLevel(character.id, j.id, lv)
    onClose()
  }
  const remove = async () => {
    if (!initial || !confirm(`職業「${initial.name}」を削除しますか？（全キャラのレベル記録も消えます）`)) return
    await db.transaction('rw', db.jobs, db.jobLevels, async () => {
      await db.jobs.delete(initial.id)
      await db.jobLevels.where('jobId').equals(initial.id).delete()
    })
    onClose()
  }

  return (
    <Sheet title={initial ? `${initial.name}を編集` : '職業を追加'} onClose={onClose}>
      <h3 className="form-section">{character.name}のレベル</h3>
      <div className="row2">
        <Field label="現在レベル">
          <input type="number" inputMode="numeric" value={lv.level} onChange={(e) => setLv({ ...lv, level: Number(e.target.value) })} />
        </Field>
        <Field label="目標レベル">
          <input type="number" inputMode="numeric" value={lv.targetLevel ?? ''} onChange={(e) => setLv({ ...lv, targetLevel: numOrNull(e.target.value) })} />
        </Field>
      </div>
      <Field label="こころ最大コスト（編成で超過チェック）">
        <input type="number" inputMode="numeric" value={lv.costLimit ?? ''} onChange={(e) => setLv({ ...lv, costLimit: numOrNull(e.target.value) })} />
      </Field>

      <h3 className="form-section">職業の設定（全キャラ共通）</h3>
      <Field label="名前">
        <input value={j.name} onChange={(e) => set({ name: e.target.value })} />
      </Field>
      <Field label="区分（基本職はスロット3つ、上級・特級職は4つ）">
        <Segmented options={TIERS} value={j.tier} onChange={(tier) => {
            // 基本職に変えた場合、選べない混合色は未設定に戻す
            const allowed = slotColorOptions(tier)
            set({ tier, slotColors: fitSlots(j.slotColors, tier, null).map((c) => (c && allowed.includes(c) ? c : null)) })
          }} />
      </Field>
      {j.slotColors.map((c, i) => (
        <Field key={i} label={`スロット${i + 1}の色`}>
          <ColorPicker allowNull options={slotColorOptions(j.tier)} value={c} onChange={(v) => set({ slotColors: j.slotColors.map((x, k) => (k === i ? v : x)) })} />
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

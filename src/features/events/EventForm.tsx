import { useState } from 'react'
import { db } from '../../db/db'
import type { GameEvent } from '../../db/types'
import { Field, Sheet } from '../../components/ui'
import { newId } from '../../lib/id'
import { toLocalInput } from '../../lib/date'

function defaultEvent(): GameEvent {
  const start = new Date()
  start.setHours(15, 0, 0, 0)
  const end = new Date(start.getTime() + 14 * 86400_000)
  end.setHours(14, 59, 0, 0)
  return { id: newId(), name: '', startAt: toLocalInput(start), endAt: toLocalInput(end), tasks: [], memo: '' }
}

export function EventForm({ initial, onClose }: { initial?: GameEvent; onClose: () => void }) {
  const [ev, setEv] = useState<GameEvent>(initial ?? defaultEvent())
  const [error, setError] = useState('')
  const set = (p: Partial<GameEvent>) => setEv((s) => ({ ...s, ...p }))

  const save = async () => {
    if (!ev.name.trim()) return setError('イベント名を入力してください')
    if (ev.endAt <= ev.startAt) return setError('終了は開始より後にしてください')
    const tasks = ev.tasks.filter((t) => t.label.trim())
    await db.events.put({ ...ev, name: ev.name.trim(), tasks })
    onClose()
  }
  const remove = async () => {
    if (!initial || !confirm(`「${initial.name}」を削除しますか？`)) return
    await db.transaction('rw', db.events, db.taskChecks, async () => {
      await db.events.delete(initial.id)
      await db.taskChecks.where('eventId').equals(initial.id).delete()
    })
    onClose()
  }

  return (
    <Sheet title={initial ? 'イベントを編集' : 'イベントを追加'} onClose={onClose}>
      <Field label="イベント名">
        <input value={ev.name} onChange={(e) => set({ name: e.target.value })} placeholder="例: 〇〇イベント 第2章" />
      </Field>
      <Field label="開始">
        <input type="datetime-local" value={ev.startAt} onChange={(e) => set({ startAt: e.target.value })} />
      </Field>
      <Field label="終了">
        <input type="datetime-local" value={ev.endAt} onChange={(e) => set({ endAt: e.target.value })} />
      </Field>
      <div className="field">
        <span className="field-label">やること</span>
        {ev.tasks.map((t, i) => (
          <div key={t.id} className="task-edit">
            <input
              value={t.label}
              placeholder="例: ほこらを周回"
              onChange={(e) => set({ tasks: ev.tasks.map((x, k) => (k === i ? { ...x, label: e.target.value } : x)) })}
            />
            <label className="check">
              <input
                type="checkbox"
                checked={t.daily}
                onChange={(e) => set({ tasks: ev.tasks.map((x, k) => (k === i ? { ...x, daily: e.target.checked } : x)) })}
              />
              毎日
            </label>
            <button type="button" className="icon-btn" onClick={() => set({ tasks: ev.tasks.filter((_, k) => k !== i) })} aria-label="削除">
              ✕
            </button>
          </div>
        ))}
        <button type="button" className="btn" onClick={() => set({ tasks: [...ev.tasks, { id: newId(), label: '', daily: true }] })}>
          ＋やることを追加
        </button>
      </div>
      <Field label="メモ">
        <textarea rows={3} value={ev.memo} onChange={(e) => set({ memo: e.target.value })} placeholder="報酬・弱点・おすすめ編成など" />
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

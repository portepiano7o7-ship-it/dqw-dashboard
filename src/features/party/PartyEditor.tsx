import { useMemo, useState } from 'react'
import { db } from '../../db/db'
import { useCharacters, useEquipment, useJobLevels, useJobs, useKokoro } from '../../db/hooks'
import { fitSlots } from '../../db/migrate'
import { EQUIP_SLOTS, type Party } from '../../db/types'
import { ColorDots, Field } from '../../components/ui'
import { costOver, findEquipOveruse, findOveruse, isColorMatch, limitBreakLabel, memberCost } from '../../lib/partyRules'
import { KokoroPicker } from './KokoroPicker'
import { EquipPicker } from './EquipPicker'

export function PartyEditor({ initial, onDone }: { initial: Party; onDone: () => void }) {
  const characters = useCharacters() ?? []
  const levels = useJobLevels()
  const jobsQ = useJobs()
  const kokoroQ = useKokoro()
  const jobs = useMemo(() => jobsQ ?? [], [jobsQ])
  const kokoro = useMemo(() => kokoroQ ?? [], [kokoroQ])
  const equipQ = useEquipment()
  const equipMap = useMemo(() => new Map((equipQ ?? []).map((e) => [e.id, e])), [equipQ])
  const [pickingEquip, setPickingEquip] = useState<{ m: number; s: number } | null>(null)
  const [openEquip, setOpenEquip] = useState<Set<number>>(() => new Set())
  const [p, setP] = useState<Party>(initial)
  const [picking, setPicking] = useState<{ m: number; s: number } | null>(null)
  const kokoroMap = useMemo(() => new Map(kokoro.map((k) => [k.id, k])), [kokoro])
  const jobMap = useMemo(() => new Map(jobs.map((j) => [j.id, j])), [jobs])
  const overuse = findOveruse(p, kokoroMap)
  const equipOveruse = findEquipOveruse(p, equipMap)
  const usedCount = useMemo(() => {
    const m = new Map<string, number>()
    p.members.forEach((mem) => [...mem.kokoroIds, ...mem.equipIds].forEach((id) => id && m.set(id, (m.get(id) ?? 0) + 1)))
    return m
  }, [p])

  const setMember = (i: number, patch: Partial<Party['members'][number]>) =>
    setP((s) => ({ ...s, members: s.members.map((m, k) => (k === i ? { ...m, ...patch } : m)) }))

  const save = async () => {
    await db.parties.put({ ...p, name: p.name.trim() || '名前なし編成', updatedAt: Date.now() })
    onDone()
  }
  const remove = async () => {
    if (!confirm(`編成「${p.name}」を削除しますか？`)) return
    await db.parties.delete(p.id)
    onDone()
  }

  return (
    <div className="page">
      <div className="page-head">
        <button type="button" className="btn link" onClick={onDone}>
          ‹ 一覧
        </button>
        <button type="button" className="btn primary" onClick={save}>
          保存
        </button>
      </div>
      <Field label="編成名">
        <input value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} placeholder="例: 〇〇ほこら / メガモン用" />
      </Field>
      {overuse.length > 0 && (
        <div className="banner">
          ⚠ 所持数オーバー:{' '}
          {overuse.map((o) => `${kokoroMap.get(o.id)?.name ?? '?'}（${o.used}/${o.owned}）`).join('、')}
        </div>
      )}
      {equipOveruse.length > 0 && (
        <div className="banner">
          ⚠ 装備の数オーバー:{' '}
          {equipOveruse.map((o) => `${equipMap.get(o.id)?.name ?? '?'}（${o.used}/${o.owned}）`).join('、')}
        </div>
      )}
      {p.members.map((m, i) => {
        const job = m.jobId ? jobMap.get(m.jobId) : undefined
        const ch = characters[i]
        const limit = ch && job ? levels.get(ch.id, job.id).costLimit : null
        const cost = memberCost(m.kokoroIds, kokoroMap)
        const over = costOver(limit, cost)
        return (
          <div key={i} className="card">
            <div className="member-char">{ch?.name ?? `キャラ${i + 1}`}</div>
            <div className="member-head">
              <select
                value={m.jobId ?? ''}
                onChange={(e) => {
                  const next = e.target.value ? jobMap.get(e.target.value) : undefined
                  setMember(i, { jobId: next?.id ?? null, kokoroIds: next ? fitSlots(m.kokoroIds, next.tier, null) : m.kokoroIds })
                }}
              >
                <option value="">職業を選択</option>
                {jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.name}（Lv{ch ? levels.get(ch.id, j.id).level : 1}）
                  </option>
                ))}
              </select>
              <span className={`cost-total ${over ? 'danger' : ''}`}>
                コスト {cost}
                {limit ? ` / ${limit}` : ''}
              </span>
            </div>
            <div className="slots">
              {m.kokoroIds.map((id, s) => {
                const k = id ? kokoroMap.get(id) : undefined
                const slotColor = job?.slotColors[s] ?? null
                const match = k && isColorMatch(slotColor, k.colors)
                const isOver = k && overuse.some((o) => o.id === k.id)
                return (
                  <button type="button" key={s} className={`slot ${isOver ? 'slot-over' : ''}`} onClick={() => setPicking({ m: i, s })} disabled={!job}>
                    <ColorDots colors={[slotColor]} />
                    {k ? (
                      <span className="slot-body">
                        <span className="slot-name">{k.name}</span>
                        <span className="item-sub">
                          {k.grade} ・ {k.cost}
                          {match ? ' ・ 一致' : ''}
                        </span>
                      </span>
                    ) : (
                      <span className="muted">{job ? '＋' : '職業を選択'}</span>
                    )}
                  </button>
                )
              })}
            </div>
            {job && job.slotColors.some((c) => c === null) && <p className="item-sub warn">この職業のスロット色が未設定です（職業タブで設定）</p>}
            {(() => {
              const open = openEquip.has(i)
              const filled = m.equipIds.filter(Boolean).length
              const weapon = m.equipIds[0] ? equipMap.get(m.equipIds[0]) : undefined
              return (
                <>
                  <button
                    type="button"
                    className="btn equip-toggle"
                    onClick={() => setOpenEquip((s) => { const n = new Set(s); if (open) n.delete(i); else n.add(i); return n })}
                  >
                    {open ? '▾' : '▸'} 装備 {filled}/{EQUIP_SLOTS.length}
                    {!open && weapon ? `（${weapon.name}）` : ''}
                  </button>
                  {open && (
                    <div className="slots equip-slots">
                      {EQUIP_SLOTS.map((slot, s) => {
                        const id = m.equipIds[s]
                        const e = id ? equipMap.get(id) : undefined
                        const isOver = e && equipOveruse.some((o) => o.id === e.id)
                        return (
                          <button type="button" key={s} className={`slot ${isOver ? 'slot-over' : ''}`} onClick={() => setPickingEquip({ m: i, s })}>
                            <span className="equip-slot-label">{slot.label}</span>
                            {e ? (
                              <span className="slot-body">
                                <span className="slot-name">{e.name}</span>
                                <span className="item-sub">
                                  {limitBreakLabel(e.limitBreak)} ・ Lv{e.level}
                                </span>
                              </span>
                            ) : (
                              <span className="muted">＋</span>
                            )}
                          </button>
                        )
                      })}
                    </div>
                  )}
                </>
              )
            })()}
          </div>
        )
      })}
      <Field label="メモ">
        <textarea rows={3} value={p.memo} onChange={(e) => setP({ ...p, memo: e.target.value })} placeholder="立ち回り・弱点など" />
      </Field>
      <div className="actions">
        <button type="button" className="btn danger" onClick={remove}>
          削除
        </button>
      </div>
      {picking && (
        <KokoroPicker
          slotColor={(p.members[picking.m].jobId && jobMap.get(p.members[picking.m].jobId!)?.slotColors[picking.s]) || null}
          usedCount={usedCount}
          onClose={() => setPicking(null)}
          onPick={(id) => {
            const mem = p.members[picking.m]
            setMember(picking.m, { kokoroIds: mem.kokoroIds.map((x, k) => (k === picking.s ? id : x)) })
            setPicking(null)
          }}
        />
      )}
      {pickingEquip && (
        <EquipPicker
          part={EQUIP_SLOTS[pickingEquip.s].part}
          label={EQUIP_SLOTS[pickingEquip.s].label}
          usedCount={usedCount}
          onClose={() => setPickingEquip(null)}
          onPick={(id) => {
            const mem = p.members[pickingEquip.m]
            setMember(pickingEquip.m, { equipIds: mem.equipIds.map((x, k) => (k === pickingEquip.s ? id : x)) })
            setPickingEquip(null)
          }}
        />
      )}
    </div>
  )
}

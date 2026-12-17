import { useMemo, useState } from 'react'
import { useEquipment } from '../../db/hooks'
import { EQUIP_PARTS, type EquipPart, type Equipment } from '../../db/types'
import { Empty } from '../../components/ui'
import { limitBreakLabel, sortEquipment } from '../../lib/partyRules'
import { EquipmentForm } from './EquipmentForm'
import { EquipCsvImport } from './EquipCsvImport'

export function EquipmentPage() {
  const all = useEquipment()
  const [q, setQ] = useState('')
  const [part, setPart] = useState<EquipPart | null>(null)
  const [editing, setEditing] = useState<Equipment | 'new' | null>(null)
  const [csv, setCsv] = useState(false)

  const list = useMemo(() => {
    const query = q.trim()
    return sortEquipment(all ?? [])
      .filter((e) => !part || e.part === part)
      .filter((e) => !query || e.name.includes(query) || e.memo.includes(query))
  }, [all, q, part])

  return (
    <div className="page">
      <div className="page-head">
        <h1>装備 <small>{all?.length ?? 0}種</small></h1>
        <div className="head-actions">
          <button type="button" className="btn" onClick={() => setCsv(true)}>
            一括登録
          </button>
          <button type="button" className="btn primary" onClick={() => setEditing('new')}>
            ＋追加
          </button>
        </div>
      </div>
      <input className="search" type="search" placeholder="名前・メモで検索" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="chips scroll">
        {EQUIP_PARTS.map((p) => (
          <button type="button" key={p} className={`chip ${part === p ? 'on' : ''}`} onClick={() => setPart(part === p ? null : p)}>
            {p}
          </button>
        ))}
      </div>
      {all && all.length === 0 && <Empty>まだ装備がありません。「＋追加」か「一括登録」から登録しましょう。</Empty>}
      <ul className="list">
        {list.map((e) => (
          <li key={e.id} className="item" onClick={() => setEditing(e)}>
            <span className="part-badge">{e.part === 'アクセサリー' ? 'アクセ' : e.part}</span>
            <div className="item-main">
              <div className="item-title">
                {e.name}
                {e.count > 1 && <span className="muted"> ×{e.count}</span>}
              </div>
              {e.memo && <div className="item-sub">{e.memo}</div>}
            </div>
            <span className="item-sub equip-stat">
              <span className={e.limitBreak >= 4 ? 'lb-max' : ''}>{limitBreakLabel(e.limitBreak)}</span> Lv{e.level}
            </span>
          </li>
        ))}
      </ul>
      {editing && <EquipmentForm initial={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />}
      {csv && <EquipCsvImport onClose={() => setCsv(false)} />}
    </div>
  )
}

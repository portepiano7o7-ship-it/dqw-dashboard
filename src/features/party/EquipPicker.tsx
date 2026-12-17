import { useMemo, useState } from 'react'
import { useEquipment } from '../../db/hooks'
import type { EquipPart } from '../../db/types'
import { Sheet } from '../../components/ui'
import { equipCandidates, limitBreakLabel } from '../../lib/partyRules'

export function EquipPicker({
  part,
  label,
  usedCount,
  onPick,
  onClose,
}: {
  part: EquipPart
  label: string
  usedCount: Map<string, number>
  onPick: (id: string | null) => void
  onClose: () => void
}) {
  const equipment = useEquipment()
  const [query, setQuery] = useState('')
  const list = useMemo(() => equipCandidates(equipment ?? [], part, query), [equipment, part, query])

  return (
    <Sheet title={`${label}を選ぶ`} onClose={onClose}>
      <input className="search" type="search" placeholder="名前・メモで検索" value={query} onChange={(e) => setQuery(e.target.value)} />
      <button type="button" className="btn link" onClick={() => onPick(null)}>
        この枠を空にする
      </button>
      <ul className="list">
        {list.map((e) => {
          const used = usedCount.get(e.id) ?? 0
          return (
            <li key={e.id} className={`item ${used >= e.count ? 'dim' : ''}`} onClick={() => onPick(e.id)}>
              <div className="item-main">
                <div className="item-title">{e.name}</div>
                <div className="item-sub">
                  {e.memo}
                  {used > 0 && `${e.memo ? ' ・ ' : ''}使用中 ${used}/${e.count}`}
                </div>
              </div>
              <span className="item-sub equip-stat">
                <span className={e.limitBreak >= 4 ? 'lb-max' : ''}>{limitBreakLabel(e.limitBreak)}</span> Lv{e.level}
              </span>
            </li>
          )
        })}
      </ul>
      {list.length === 0 && <p className="empty">この部位の装備がありません。装備タブで登録してください。</p>}
    </Sheet>
  )
}

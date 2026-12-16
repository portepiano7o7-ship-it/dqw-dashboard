import { useMemo, useState } from 'react'
import { useAllTags, useKokoro } from '../../db/hooks'
import type { SlotColor } from '../../db/types'
import { ColorDots, Sheet } from '../../components/ui'
import { candidates, isColorMatch } from '../../lib/partyRules'

export function KokoroPicker({
  slotColor,
  usedCount,
  onPick,
  onClose,
}: {
  slotColor: SlotColor | null
  usedCount: Map<string, number>
  onPick: (id: string | null) => void
  onClose: () => void
}) {
  const kokoro = useKokoro()
  const tags = useAllTags()
  const [matchOnly, setMatchOnly] = useState(slotColor !== null)
  const [tag, setTag] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const list = useMemo(() => candidates(kokoro ?? [], { slotColor, matchOnly, tag, query }), [kokoro, slotColor, matchOnly, tag, query])

  return (
    <Sheet title={`こころを選ぶ（${slotColor ?? '色未設定'}スロット）`} onClose={onClose}>
      <input className="search" type="search" placeholder="名前・タグで検索" value={query} onChange={(e) => setQuery(e.target.value)} />
      <div className="chips scroll">
        {slotColor && (
          <button type="button" className={`chip ${matchOnly ? 'on' : ''}`} onClick={() => setMatchOnly(!matchOnly)}>
            色一致のみ
          </button>
        )}
        {tags.map((t) => (
          <button type="button" key={t} className={`chip ${tag === t ? 'on' : ''}`} onClick={() => setTag(tag === t ? null : t)}>
            {t}
          </button>
        ))}
      </div>
      <button type="button" className="btn link" onClick={() => onPick(null)}>
        このスロットを空にする
      </button>
      <ul className="list">
        {list.map((k) => {
          const used = usedCount.get(k.id) ?? 0
          const full = used >= k.count
          return (
            <li key={k.id} className={`item ${full ? 'dim' : ''}`} onClick={() => onPick(k.id)}>
              <ColorDots colors={k.colors} />
              <div className="item-main">
                <div className="item-title">
                  {k.name} <span className={`grade g-${k.grade}`}>{k.grade}</span>
                  {isColorMatch(slotColor, k.colors) && <span className="badge ok">一致</span>}
                </div>
                <div className="item-sub">
                  {k.tags.join(' / ')}
                  {used > 0 && ` ・ 使用中 ${used}/${k.count}`}
                </div>
              </div>
              <span className="cost">{k.cost}</span>
            </li>
          )
        })}
      </ul>
      {list.length === 0 && <p className="empty">候補がありません。絞り込みを外してみてください。</p>}
    </Sheet>
  )
}

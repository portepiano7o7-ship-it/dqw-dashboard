import { useMemo, useState } from 'react'
import { db } from '../../db/db'
import { useAllTags, useKokoro } from '../../db/hooks'
import { COLORS, GRADES, type Color, type Grade, type Kokoro } from '../../db/types'
import { ColorDots, Empty } from '../../components/ui'
import { KokoroForm } from './KokoroForm'
import { CsvImport } from './CsvImport'

const GRADE_ORDER: Record<Grade, number> = { S: 0, A: 1, B: 2, C: 3, D: 4 }

export function KokoroPage() {
  const all = useKokoro()
  const tags = useAllTags()
  const [q, setQ] = useState('')
  const [color, setColor] = useState<Color | null>(null)
  const [grade, setGrade] = useState<Grade | null>(null)
  const [tag, setTag] = useState<string | null>(null)
  const [editing, setEditing] = useState<Kokoro | 'new' | null>(null)
  const [csv, setCsv] = useState(false)

  const list = useMemo(() => {
    const query = q.trim()
    return (all ?? [])
      .filter((k) => !color || k.colors.includes(color))
      .filter((k) => !grade || k.grade === grade)
      .filter((k) => !tag || k.tags.includes(tag))
      .filter((k) => !query || k.name.includes(query) || k.tags.some((t) => t.includes(query)) || k.memo.includes(query))
      .sort((a, b) => a.name.localeCompare(b.name, 'ja') || GRADE_ORDER[a.grade] - GRADE_ORDER[b.grade])
  }, [all, q, color, grade, tag])

  const bumpGrade = async (k: Kokoro) => {
    const idx = GRADES.indexOf(k.grade)
    if (idx === 0) return
    const next = GRADES[idx - 1]
    const dup = await db.kokoro.where('name').equals(k.name).filter((x) => x.grade === next).first()
    if (dup) {
      if (!confirm(`「${k.name}」${next}が既にあります。${k.grade}を1つ減らして${next}を1つ増やしますか？`)) return
      await db.transaction('rw', db.kokoro, async () => {
        await db.kokoro.update(dup.id, { count: dup.count + 1, updatedAt: Date.now() })
        if (k.count <= 1) await db.kokoro.delete(k.id)
        else await db.kokoro.update(k.id, { count: k.count - 1, updatedAt: Date.now() })
      })
      return
    }
    await db.kokoro.update(k.id, { grade: next, updatedAt: Date.now() })
  }

  return (
    <div className="page">
      <div className="page-head">
        <h1>こころ <small>{all?.length ?? 0}種</small></h1>
        <div className="head-actions">
          <button type="button" className="btn" onClick={() => setCsv(true)}>
            一括登録
          </button>
          <button type="button" className="btn primary" onClick={() => setEditing('new')}>
            ＋追加
          </button>
        </div>
      </div>
      <input className="search" type="search" placeholder="名前・タグ・メモで検索" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="chips scroll">
        {COLORS.map((c) => (
          <button type="button" key={c} className={`chip ${color === c ? 'on' : ''}`} onClick={() => setColor(color === c ? null : c)}>
            <ColorDots colors={[c]} />
            {c}
          </button>
        ))}
        {GRADES.map((g) => (
          <button type="button" key={g} className={`chip ${grade === g ? 'on' : ''}`} onClick={() => setGrade(grade === g ? null : g)}>
            {g}
          </button>
        ))}
      </div>
      {tags.length > 0 && (
        <div className="chips scroll">
          {tags.map((t) => (
            <button type="button" key={t} className={`chip ${tag === t ? 'on' : ''}`} onClick={() => setTag(tag === t ? null : t)}>
              {t}
            </button>
          ))}
        </div>
      )}
      {all && all.length === 0 && <Empty>まだこころがありません。「＋追加」か「一括登録」から登録しましょう。</Empty>}
      <ul className="list">
        {list.map((k) => (
          <li key={k.id} className="item" onClick={() => setEditing(k)}>
            <ColorDots colors={k.colors} />
            <div className="item-main">
              <div className="item-title">
                {k.name} <span className={`grade g-${k.grade}`}>{k.grade}</span>
                {k.count > 1 && <span className="muted"> ×{k.count}</span>}
              </div>
              {k.tags.length > 0 && <div className="item-sub">{k.tags.join(' / ')}</div>}
            </div>
            <span className="cost">{k.cost}</span>
            {k.grade !== 'S' && (
              <button
                type="button"
                className="mini-btn"
                title="グレードを1つ上げる"
                onClick={(e) => {
                  e.stopPropagation()
                  bumpGrade(k)
                }}
              >
                ↑
              </button>
            )}
          </li>
        ))}
      </ul>
      {editing && <KokoroForm initial={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />}
      {csv && <CsvImport onClose={() => setCsv(false)} />}
    </div>
  )
}

import { useState } from 'react'
import { db, updateJobLevel } from '../../db/db'
import { useCharacters, useJobLevels, useJobs } from '../../db/hooks'
import { TIERS, type Job } from '../../db/types'
import { ColorDots } from '../../components/ui'
import { JobForm } from './JobForm'

export function JobsPage() {
  const jobs = useJobs()
  const characters = useCharacters() ?? []
  const levels = useJobLevels()
  const [charIdx, setCharIdx] = useState(0)
  const [editing, setEditing] = useState<Job | 'new' | null>(null)
  const character = characters[charIdx]
  const maxOrder = Math.max(-1, ...(jobs ?? []).map((j) => j.order))

  const rename = async () => {
    if (!character) return
    const name = prompt('キャラの名前', character.name)?.trim()
    if (name) await db.characters.update(character.id, { name })
  }

  return (
    <div className="page">
      <div className="page-head">
        <h1>職業</h1>
        <button type="button" className="btn primary" onClick={() => setEditing('new')}>
          ＋追加
        </button>
      </div>
      <div className="char-tabs">
        {characters.map((c, i) => (
          <button type="button" key={c.id} className={`char-tab ${i === charIdx ? 'on' : ''}`} onClick={() => setCharIdx(i)}>
            {c.name}
          </button>
        ))}
      </div>
      {character && (
        <button type="button" className="btn link small" onClick={rename}>
          ✎ 「{character.name}」の名前を変更
        </button>
      )}
      {character &&
        TIERS.map((tier) => {
          const list = (jobs ?? []).filter((j) => j.tier === tier)
          if (list.length === 0) return null
          return (
            <section key={tier}>
              <h2 className="section-title">
                {tier}職 <span className="muted">（スロット{tier === '基本' ? 3 : 4}つ）</span>
              </h2>
              <ul className="list">
                {list.map((j) => {
                  const lv = levels.get(character.id, j.id)
                  const done = lv.targetLevel !== null && lv.level >= lv.targetLevel
                  const pct = lv.targetLevel ? Math.min(100, (lv.level / lv.targetLevel) * 100) : 0
                  const step = (d: number) => updateJobLevel(character.id, j.id, { level: Math.max(1, lv.level + d) })
                  return (
                    <li key={j.id} className="item" onClick={() => setEditing(j)}>
                      <ColorDots colors={j.slotColors} />
                      <div className="item-main">
                        <div className="item-title">
                          {j.name} {done && <span className="badge ok">目標達成</span>}
                        </div>
                        {lv.targetLevel !== null && (
                          <div className="progress">
                            <span style={{ width: `${pct}%` }} />
                          </div>
                        )}
                        {j.slotColors.some((c) => c === null) && <div className="item-sub warn">スロット色が未設定</div>}
                      </div>
                      <div className="stepper" onClick={(e) => e.stopPropagation()}>
                        <button type="button" className="mini-btn" onClick={() => step(-1)} aria-label="レベルを下げる">
                          −
                        </button>
                        <span className="lv">
                          Lv{lv.level}
                          {lv.targetLevel !== null && <small>/{lv.targetLevel}</small>}
                        </span>
                        <button type="button" className="mini-btn" onClick={() => step(1)} aria-label="レベルを上げる">
                          ＋
                        </button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        })}
      {editing && character && (
        <JobForm
          initial={editing === 'new' ? undefined : editing}
          character={character}
          level={editing === 'new' ? null : levels.get(character.id, editing.id)}
          nextOrder={maxOrder + 1}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  )
}

import { useState } from 'react'
import { db } from '../../db/db'
import { useJobs } from '../../db/hooks'
import { TIERS, type Job } from '../../db/types'
import { ColorDots } from '../../components/ui'
import { JobForm } from './JobForm'

export function JobsPage() {
  const jobs = useJobs()
  const [editing, setEditing] = useState<Job | 'new' | null>(null)
  const step = (j: Job, d: number) => db.jobs.update(j.id, { level: Math.max(1, j.level + d) })
  const maxOrder = Math.max(-1, ...(jobs ?? []).map((j) => j.order))

  return (
    <div className="page">
      <div className="page-head">
        <h1>職業</h1>
        <button type="button" className="btn primary" onClick={() => setEditing('new')}>
          ＋追加
        </button>
      </div>
      {TIERS.map((tier) => {
        const list = (jobs ?? []).filter((j) => j.tier === tier)
        if (list.length === 0) return null
        return (
          <section key={tier}>
            <h2 className="section-title">{tier}職</h2>
            <ul className="list">
              {list.map((j) => {
                const done = j.targetLevel !== null && j.level >= j.targetLevel
                const pct = j.targetLevel ? Math.min(100, (j.level / j.targetLevel) * 100) : 0
                return (
                  <li key={j.id} className="item" onClick={() => setEditing(j)}>
                    <ColorDots colors={j.slotColors} />
                    <div className="item-main">
                      <div className="item-title">
                        {j.name} {done && <span className="badge ok">目標達成</span>}
                      </div>
                      {j.targetLevel !== null && (
                        <div className="progress">
                          <span style={{ width: `${pct}%` }} />
                        </div>
                      )}
                      {j.slotColors.some((c) => c === null) && <div className="item-sub warn">スロット色が未設定</div>}
                    </div>
                    <div className="stepper" onClick={(e) => e.stopPropagation()}>
                      <button type="button" className="mini-btn" onClick={() => step(j, -1)} aria-label="レベルを下げる">
                        −
                      </button>
                      <span className="lv">
                        Lv{j.level}
                        {j.targetLevel !== null && <small>/{j.targetLevel}</small>}
                      </span>
                      <button type="button" className="mini-btn" onClick={() => step(j, 1)} aria-label="レベルを上げる">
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
      {editing && <JobForm initial={editing === 'new' ? undefined : editing} nextOrder={maxOrder + 1} onClose={() => setEditing(null)} />}
    </div>
  )
}

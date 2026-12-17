import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db } from '../../db/db'
import { useJobs } from '../../db/hooks'
import { EQUIP_SLOTS, type Party } from '../../db/types'
import { Empty } from '../../components/ui'
import { newId } from '../../lib/id'
import { PartyEditor } from './PartyEditor'

const emptyParty = (): Party => ({
  id: newId(),
  name: '',
  members: Array.from({ length: 4 }, () => ({ jobId: null, kokoroIds: [null, null, null, null], equipIds: EQUIP_SLOTS.map(() => null) })),
  memo: '',
  updatedAt: 0,
})

export function PartyPage() {
  const parties = useLiveQuery(() => db.parties.toArray().then((l) => l.sort((a, b) => b.updatedAt - a.updatedAt)), [])
  const jobs = useJobs() ?? []
  const [editing, setEditing] = useState<Party | null>(null)
  const jobName = (id: string | null) => jobs.find((j) => j.id === id)?.name ?? '—'

  if (editing) return <PartyEditor key={editing.id} initial={editing} onDone={() => setEditing(null)} />

  return (
    <div className="page">
      <div className="page-head">
        <h1>編成</h1>
        <button type="button" className="btn primary" onClick={() => setEditing(emptyParty())}>
          ＋新規
        </button>
      </div>
      {parties && parties.length === 0 && <Empty>ボスやほこらごとに編成を作って保存できます。</Empty>}
      <ul className="list">
        {(parties ?? []).map((p) => (
          <li key={p.id} className="item" onClick={() => setEditing(p)}>
            <div className="item-main">
              <div className="item-title">{p.name}</div>
              <div className="item-sub">{p.members.map((m) => jobName(m.jobId)).join(' / ')}</div>
            </div>
            <button
              type="button"
              className="mini-btn"
              title="複製"
              onClick={(e) => {
                e.stopPropagation()
                setEditing({ ...structuredClone(p), id: newId(), name: `${p.name}のコピー` })
              }}
            >
              ⧉
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

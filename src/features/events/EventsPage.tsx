import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db } from '../../db/db'
import type { GameEvent } from '../../db/types'
import { Empty } from '../../components/ui'
import { eventStatus } from '../../lib/date'
import { useNow } from '../../lib/useNow'
import { EventCard } from './EventCard'
import { EventForm } from './EventForm'

export function EventsPage() {
  const events = useLiveQuery(() => db.events.orderBy('endAt').toArray(), [])
  const [editing, setEditing] = useState<GameEvent | 'new' | null>(null)
  const [showEnded, setShowEnded] = useState(false)
  const now = useNow()
  const groups = {
    active: (events ?? []).filter((e) => eventStatus(e.startAt, e.endAt, now) === 'active'),
    upcoming: (events ?? []).filter((e) => eventStatus(e.startAt, e.endAt, now) === 'upcoming'),
    ended: (events ?? []).filter((e) => eventStatus(e.startAt, e.endAt, now) === 'ended').reverse(),
  }

  return (
    <div className="page">
      <div className="page-head">
        <h1>イベント</h1>
        <button type="button" className="btn primary" onClick={() => setEditing('new')}>
          ＋追加
        </button>
      </div>
      {events && events.length === 0 && <Empty>イベントを登録すると、ホームに残り日数とやることが表示されます。</Empty>}
      {groups.active.length > 0 && <h2 className="section-title">開催中</h2>}
      {groups.active.map((e) => (
        <EventCard key={e.id} ev={e} onEdit={() => setEditing(e)} />
      ))}
      {groups.upcoming.length > 0 && <h2 className="section-title">開催予定</h2>}
      {groups.upcoming.map((e) => (
        <EventCard key={e.id} ev={e} onEdit={() => setEditing(e)} />
      ))}
      {groups.ended.length > 0 && (
        <button type="button" className="btn link" onClick={() => setShowEnded(!showEnded)}>
          終了したイベント（{groups.ended.length}）{showEnded ? '▲' : '▼'}
        </button>
      )}
      {showEnded && groups.ended.map((e) => <EventCard key={e.id} ev={e} onEdit={() => setEditing(e)} />)}
      {editing && <EventForm initial={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />}
    </div>
  )
}

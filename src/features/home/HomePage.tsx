import { useLiveQuery } from 'dexie-react-hooks'
import { db, getMeta } from '../../db/db'
import { useJobs, useKokoro } from '../../db/hooks'
import { Empty } from '../../components/ui'
import { eventStatus, gameDate } from '../../lib/date'
import { useNow } from '../../lib/useNow'
import { EventCard } from '../events/EventCard'

const BACKUP_WARN_DAYS = 7

export function HomePage({ go }: { go: (tab: string) => void }) {
  const events = useLiveQuery(() => db.events.orderBy('endAt').toArray(), [])
  const kokoro = useKokoro()
  const jobs = useJobs()
  const characters = useLiveQuery(() => db.characters.orderBy('order').toArray(), [])
  const jobLevels = useLiveQuery(() => db.jobLevels.toArray(), [])
  const lastBackupAt = useLiveQuery(() => getMeta<number>('lastBackupAt'), [])
  const now = useNow()
  const active = (events ?? []).filter((e) => eventStatus(e.startAt, e.endAt, now) === 'active')
  const upcoming = (events ?? []).filter((e) => eventStatus(e.startAt, e.endAt, now) === 'upcoming').slice(0, 3)
  const hasData = (kokoro?.length ?? 0) > 0 || (events?.length ?? 0) > 0
  const daysSinceBackup = lastBackupAt ? Math.floor((now.getTime() - lastBackupAt) / 86400_000) : null
  const needBackup = hasData && (daysSinceBackup === null || daysSinceBackup >= BACKUP_WARN_DAYS)
  const jobName = new Map((jobs ?? []).map((j) => [j.id, j.name]))
  const charOrder = new Map((characters ?? []).map((c) => [c.id, c]))
  const behind = (jobLevels ?? [])
    .filter((l) => l.targetLevel !== null && l.level < l.targetLevel && jobName.has(l.jobId) && charOrder.has(l.characterId))
    .sort((a, b) => charOrder.get(a.characterId)!.order - charOrder.get(b.characterId)!.order)
  const [, m, d] = gameDate(now).split('-')

  return (
    <div className="page">
      <div className="page-head">
        <h1>
          今日 <small>{Number(m)}/{Number(d)}</small>
        </h1>
      </div>
      {needBackup && (
        <button type="button" className="banner" onClick={() => go('settings')}>
          ⚠ {daysSinceBackup === null ? 'まだバックアップがありません' : `最後のバックアップから${daysSinceBackup}日`}。タップしてバックアップ
        </button>
      )}
      <h2 className="section-title">開催中のイベント</h2>
      {active.length === 0 && <Empty>開催中のイベントはありません。</Empty>}
      {active.map((e) => (
        <EventCard key={e.id} ev={e} compact onEdit={() => go('events')} />
      ))}
      {upcoming.length > 0 && (
        <>
          <h2 className="section-title">もうすぐ開始</h2>
          {upcoming.map((e) => (
            <EventCard key={e.id} ev={e} compact onEdit={() => go('events')} />
          ))}
        </>
      )}
      <h2 className="section-title">育成状況</h2>
      <div className="stats">
        <button type="button" className="stat" onClick={() => go('kokoro')}>
          <span className="stat-num">{kokoro?.length ?? 0}</span>
          <span className="stat-label">こころ（種）</span>
        </button>
        <button type="button" className="stat" onClick={() => go('kokoro')}>
          <span className="stat-num">{kokoro?.filter((k) => k.grade === 'S' || k.grade === 'S覚醒').length ?? 0}</span>
          <span className="stat-label">S以上のこころ</span>
        </button>
        <button type="button" className="stat" onClick={() => go('jobs')}>
          <span className="stat-num">{behind.length}</span>
          <span className="stat-label">目標未達の職業</span>
        </button>
      </div>
      {behind.length > 0 && (
        <ul className="list compact">
          {behind.slice(0, 5).map((l) => (
            <li key={`${l.characterId}|${l.jobId}`} className="item" onClick={() => go('jobs')}>
              <div className="item-main">
                {jobName.get(l.jobId)} <span className="muted small">{charOrder.get(l.characterId)?.name}</span>
              </div>
              <span className="lv">
                Lv{l.level}
                <small>/{l.targetLevel}</small>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

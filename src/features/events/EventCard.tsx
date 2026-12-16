import type { GameEvent } from '../../db/types'
import { eventStatus, formatDateTime, hoursUntil, remainingLabel } from '../../lib/date'
import { useNow } from '../../lib/useNow'
import { addToCalendar, isChecked, toggleTask, useCheckedSet } from './tasks'

export function EventCard({ ev, onEdit, compact }: { ev: GameEvent; onEdit?: () => void; compact?: boolean }) {
  const now = useNow()
  const checked = useCheckedSet(now)
  const status = eventStatus(ev.startAt, ev.endAt, now)
  const urgent = status === 'active' && hoursUntil(ev.endAt, now) < 48
  const done = (t: (typeof ev.tasks)[number]) => isChecked(checked, ev.id, t, now)
  const tasks = compact ? ev.tasks.filter((t) => !done(t)) : ev.tasks
  const doneCount = ev.tasks.filter(done).length

  return (
    <div className={`card ${urgent ? 'urgent' : ''} ${status === 'ended' ? 'ended' : ''}`}>
      <div className="card-head" onClick={onEdit}>
        <div>
          <div className="card-title">{ev.name}</div>
          <div className="item-sub">
            {formatDateTime(ev.startAt)} 〜 {formatDateTime(ev.endAt)}
          </div>
        </div>
        <span className={`badge ${urgent ? 'danger' : status === 'upcoming' ? '' : 'ok'}`}>
          {status === 'upcoming' ? `開始${remainingLabel(ev.startAt, now)}` : status === 'ended' ? '終了' : `終了${remainingLabel(ev.endAt, now)}`}
        </span>
      </div>
      {status === 'active' && ev.tasks.length > 0 && (
        <>
          {compact && tasks.length === 0 ? (
            <p className="ok small">今日のやることは完了 ✓</p>
          ) : (
            <ul className="tasks">
              {tasks.map((t) => (
                <li key={t.id}>
                  <label className="check">
                    <input type="checkbox" checked={done(t)} onChange={() => toggleTask(ev.id, t)} />
                    <span>{t.label}</span>
                    {t.daily && <span className="muted small">毎日</span>}
                  </label>
                </li>
              ))}
            </ul>
          )}
          {!compact && (
            <div className="item-sub">
              {doneCount}/{ev.tasks.length} 完了
            </div>
          )}
        </>
      )}
      {!compact && ev.memo && <p className="memo">{ev.memo}</p>}
      {!compact && status !== 'ended' && (
        <div className="actions">
          <button type="button" className="btn" onClick={() => addToCalendar(ev)}>
            📅 カレンダーに追加
          </button>
        </div>
      )}
    </div>
  )
}

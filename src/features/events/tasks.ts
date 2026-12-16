import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/db'
import type { EventTask } from '../../db/types'
import { gameDate } from '../../lib/date'
import { downloadBlob } from '../../lib/backup'
import { buildIcs } from '../../lib/ics'
import type { GameEvent } from '../../db/types'

export const checkDate = (task: EventTask, today = gameDate()) => (task.daily ? today : 'once')

export async function toggleTask(eventId: string, task: EventTask): Promise<void> {
  const key: [string, string, string] = [eventId, task.id, checkDate(task)]
  if (await db.taskChecks.get(key)) await db.taskChecks.delete(key)
  else await db.taskChecks.put({ eventId, taskId: task.id, date: key[2] })
}

/** 'eventId|taskId|date' の集合 */
export function useCheckedSet(now: Date): Set<string> {
  const today = gameDate(now)
  return (
    useLiveQuery(async () => {
      const all = await db.taskChecks.toArray()
      return new Set(all.filter((c) => c.date === 'once' || c.date === today).map((c) => `${c.eventId}|${c.taskId}|${c.date}`))
    }, [today]) ?? new Set()
  )
}

export const isChecked = (set: Set<string>, eventId: string, task: EventTask, now: Date) =>
  set.has(`${eventId}|${task.id}|${checkDate(task, gameDate(now))}`)

export function addToCalendar(ev: GameEvent) {
  const blob = new Blob([buildIcs(ev)], { type: 'text/calendar;charset=utf-8' })
  downloadBlob(blob, `dqw-${ev.id.slice(0, 8)}.ics`)
}

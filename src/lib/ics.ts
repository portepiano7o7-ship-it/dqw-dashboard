import type { GameEvent } from '../db/types'
import { parseLocal } from './date'

const pad = (n: number) => String(n).padStart(2, '0')

function toUtcStamp(d: Date): string {
  return (
    `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T` +
    `${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`
  )
}

function escapeText(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;')
}

function vevent(uid: string, summary: string, start: Date, end: Date, description: string, now: Date): string[] {
  return [
    'BEGIN:VEVENT',
    `UID:${uid}@dqw-dashboard`,
    `DTSTAMP:${toUtcStamp(now)}`,
    `DTSTART:${toUtcStamp(start)}`,
    `DTEND:${toUtcStamp(end)}`,
    `SUMMARY:${escapeText(summary)}`,
    `DESCRIPTION:${escapeText(description)}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeText(summary)}`,
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
  ]
}

/**
 * イベント期間の予定（開始時に通知）と、
 * 終了24時間前の「終了間近」予定（その時刻に通知）の2件を含む .ics を生成。
 * RELATED=END のアラームは対応していないカレンダーがあるため、別予定にしている。
 */
export function buildIcs(ev: GameEvent, now: Date = new Date()): string {
  const start = parseLocal(ev.startAt)
  const end = parseLocal(ev.endAt)
  const tasks = ev.tasks.map((t) => `・${t.label}${t.daily ? '（毎日）' : ''}`).join('\n')
  const desc = [tasks, ev.memo].filter(Boolean).join('\n\n')
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//dqw-dashboard//JA', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH']
  lines.push(...vevent(`${ev.id}-period`, `【DQW】${ev.name}`, start, end, desc, now))
  const reminderStart = new Date(end.getTime() - 24 * 3600_000)
  if (reminderStart > start) {
    const reminderEnd = new Date(reminderStart.getTime() + 15 * 60_000)
    lines.push(...vevent(`${ev.id}-ending`, `【DQW】${ev.name} 終了まで24時間`, reminderStart, reminderEnd, desc, now))
  }
  lines.push('END:VCALENDAR')
  return lines.join('\r\n') + '\r\n'
}

/** ゲーム内の日付切り替え時刻（デイリーミッションのリセットに合わせて調整） */
export const DAY_START_HOUR = 4

const pad = (n: number) => String(n).padStart(2, '0')

/** 日付切り替え時刻を考慮した「今日」 'YYYY-MM-DD' */
export function gameDate(now: Date = new Date()): string {
  const d = new Date(now.getTime() - DAY_START_HOUR * 3600_000)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** 'YYYY-MM-DDTHH:mm'（ローカル時刻）を Date に */
export function parseLocal(s: string): Date {
  return new Date(s)
}

export function toLocalInput(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export type EventStatus = 'upcoming' | 'active' | 'ended'

export function eventStatus(startAt: string, endAt: string, now: Date = new Date()): EventStatus {
  if (now < parseLocal(startAt)) return 'upcoming'
  if (now > parseLocal(endAt)) return 'ended'
  return 'active'
}

/** 残り時間を「あと3日」「あと5時間」形式で */
export function remainingLabel(target: string, now: Date = new Date()): string {
  const ms = parseLocal(target).getTime() - now.getTime()
  if (ms <= 0) return '終了'
  const hours = Math.floor(ms / 3600_000)
  if (hours < 24) return hours <= 0 ? `あと${Math.ceil(ms / 60_000)}分` : `あと${hours}時間`
  return `あと${Math.floor(hours / 24)}日`
}

export function hoursUntil(target: string, now: Date = new Date()): number {
  return (parseLocal(target).getTime() - now.getTime()) / 3600_000
}

export function formatDateTime(s: string): string {
  const d = parseLocal(s)
  const w = '日月火水木金土'[d.getDay()]
  return `${d.getMonth() + 1}/${d.getDate()}(${w}) ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

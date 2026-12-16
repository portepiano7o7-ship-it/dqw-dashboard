import { describe, expect, it } from 'vitest'
import { buildIcs } from './ics'

describe('buildIcs', () => {
  const ev = { id: 'e1', name: 'テスト, イベント;A', startAt: '2026-12-01T15:00', endAt: '2026-12-20T14:59', tasks: [{ id: 't', label: '討伐', daily: true }], memo: '' }
  const ics = buildIcs(ev, new Date('2026-12-01T00:00:00Z'))
  it('期間予定と終了24時間前の予定を含む', () => {
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(2)
    expect(ics).toContain('SUMMARY:【DQW】テスト\\, イベント\\;A')
    expect(ics).toContain('終了まで24時間')
    expect(ics).toContain('BEGIN:VALARM')
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true)
  })
  it('終了24時間前が開始より前なら終了予定は作らない', () => {
    const short = buildIcs({ ...ev, startAt: '2026-12-01T15:00', endAt: '2026-12-02T10:00' })
    expect(short.match(/BEGIN:VEVENT/g)).toHaveLength(1)
  })
})

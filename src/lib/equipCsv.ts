import { EQUIP_PARTS, MAX_LIMIT_BREAK, type EquipPart } from '../db/types'
import { splitLine, toHalfWidth } from './csvImport'

export interface EquipRow {
  name: string
  part: EquipPart
  limitBreak: number
  level: number
  count: number
  memo: string
}

export interface EquipParseResult {
  rows: EquipRow[]
  errors: string[]
}

const PART_ALIASES: Record<string, EquipPart> = {
  武器: '武器', ぶき: '武器',
  盾: '盾', たて: '盾',
  頭: '頭', あたま: '頭',
  よろい上: 'よろい上', 鎧上: 'よろい上', からだ上: 'よろい上', 体上: 'よろい上',
  よろい下: 'よろい下', 鎧下: 'よろい下', からだ下: 'よろい下', 体下: 'よろい下',
  アクセサリー: 'アクセサリー', アクセサリ: 'アクセサリー', アクセ: 'アクセサリー',
}

export const parseEquipPart = (raw: string): EquipPart | undefined => PART_ALIASES[raw.replace(/[\s(（)）]/g, '')]

/**
 * 形式: 名前,部位,凸数,レベル,数,メモ
 * - 部位は 武器/盾/頭/よろい上/よろい下/アクセサリー（鎧上・体上・アクセ なども可）
 * - 凸数は 0〜4（「完凸」「3凸」も可）、レベル以降は省略可（既定: 凸0・Lv1・数1）
 * - 1行目が「名前」で始まる場合はヘッダーとして無視
 */
export function parseEquipCsv(text: string): EquipParseResult {
  const rows: EquipRow[] = []
  const errors: string[] = []
  text.split(/\r?\n/).forEach((raw, idx) => {
    const line = raw.trim()
    if (!line) return
    const cols = splitLine(line)
    if (idx === 0 && cols[0] === '名前') return
    const lineNo = idx + 1
    const [name, partRaw = '', lbRaw = '', levelRaw = '', countRaw = '', memo = ''] = cols
    if (!name) return errors.push(`${lineNo}行目: 名前がありません`)
    const part = parseEquipPart(partRaw)
    if (!part) return errors.push(`${lineNo}行目: 部位「${partRaw}」が不正です（${EQUIP_PARTS.join('/')}）`)
    const lb = toHalfWidth(lbRaw).replace(/凸$/, '')
    const limitBreak = lb === '' ? 0 : lb === '完' ? MAX_LIMIT_BREAK : Number(lb)
    if (!Number.isInteger(limitBreak) || limitBreak < 0 || limitBreak > MAX_LIMIT_BREAK)
      return errors.push(`${lineNo}行目: 凸数「${lbRaw}」が不正です（0〜${MAX_LIMIT_BREAK}）`)
    const level = levelRaw ? Number(toHalfWidth(levelRaw).replace(/^Lv\.?/i, '')) : 1
    if (!Number.isInteger(level) || level < 1) return errors.push(`${lineNo}行目: レベル「${levelRaw}」が不正です`)
    const count = countRaw ? Number(toHalfWidth(countRaw)) : 1
    if (!Number.isInteger(count) || count < 0) return errors.push(`${lineNo}行目: 数「${countRaw}」が不正です`)
    rows.push({ name, part, limitBreak, level, count, memo })
  })
  return { rows, errors }
}

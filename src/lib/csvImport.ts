import { COLORS, GRADES, type Color, type Grade } from '../db/types'

export interface KokoroRow {
  name: string
  grade: Grade
  colors: Color[]
  cost: number
  count: number
  tags: string[]
  memo: string
}

export interface ParseResult {
  rows: KokoroRow[]
  errors: string[]
}

/** 1行をカンマ/タブ区切りで分割（ダブルクォート対応） */
export function splitLine(line: string): string[] {
  const sep = line.includes('\t') ? '\t' : ','
  const out: string[] = []
  let cur = ''
  let quoted = false
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (quoted) {
      if (c === '"' && line[i + 1] === '"') {
        cur += '"'
        i++
      } else if (c === '"') quoted = false
      else cur += c
    } else if (c === '"') quoted = true
    else if (c === sep) {
      out.push(cur)
      cur = ''
    } else cur += c
  }
  out.push(cur)
  return out.map((s) => s.trim())
}

export const toHalfWidth = (s: string) => s.replace(/[０-９Ａ-Ｚａ-ｚ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))

/**
 * 形式: 名前,グレード,色,コスト,所持数,タグ,メモ
 * - 色は「黄」または「黄/紫」
 * - タグは「;」または「、」区切り
 * - 所持数以降は省略可（所持数の既定は1）
 * - 1行目が「名前」で始まる場合はヘッダーとして無視
 */
export function parseKokoroCsv(text: string): ParseResult {
  const rows: KokoroRow[] = []
  const errors: string[] = []
  const lines = text.split(/\r?\n/)
  lines.forEach((raw, idx) => {
    const line = raw.trim()
    if (!line) return
    const cols = splitLine(line)
    if (idx === 0 && cols[0] === '名前') return
    const lineNo = idx + 1
    const [name, gradeRaw = '', colorRaw = '', costRaw = '', countRaw = '', tagsRaw = '', memo = ''] = cols
    if (!name) return errors.push(`${lineNo}行目: 名前がありません`)
    const g = toHalfWidth(gradeRaw).toUpperCase().replace(/\s/g, '')
    const grade = (g === '覚醒' || g === 'S+' ? 'S覚醒' : g) as Grade
    if (!GRADES.includes(grade)) return errors.push(`${lineNo}行目: グレード「${gradeRaw}」が不正です（${GRADES.join('/')}）`)
    const colors = colorRaw.split(/[/／・]/).map((s) => s.trim()).filter(Boolean) as Color[]
    if (colors.length === 0 || colors.length > 2 || colors.some((c) => !COLORS.includes(c)))
      return errors.push(`${lineNo}行目: 色「${colorRaw}」が不正です（${COLORS.join('/')}、2色は「黄/紫」）`)
    const cost = Number(toHalfWidth(costRaw))
    if (!costRaw || !Number.isFinite(cost) || cost < 0) return errors.push(`${lineNo}行目: コスト「${costRaw}」が不正です`)
    const count = countRaw ? Number(toHalfWidth(countRaw)) : 1
    if (!Number.isInteger(count) || count < 0) return errors.push(`${lineNo}行目: 所持数「${countRaw}」が不正です`)
    const tags = tagsRaw.split(/[;；、]/).map((s) => s.trim()).filter(Boolean)
    rows.push({ name, grade, colors, cost, count, tags, memo })
  })
  return { rows, errors }
}

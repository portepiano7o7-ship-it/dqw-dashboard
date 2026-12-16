import { slotParts, type Color, type Kokoro, type Party, type SlotColor } from '../db/types'

/**
 * スロット色とこころの色が一致するか
 * - 虹スロット・虹こころは常に一致
 * - 混合色スロット（例: 赤/黄）はどちらかの色を含むこころで一致
 */
export function isColorMatch(slot: SlotColor | null, colors: Color[]): boolean {
  if (slot === null) return false
  if (slot === '虹' || colors.includes('虹')) return true
  return slotParts(slot).some((p) => (colors as string[]).includes(p))
}

export function memberCost(kokoroIds: (string | null)[], kokoroMap: Map<string, Kokoro>): number {
  return kokoroIds.reduce((sum, id) => sum + (id ? (kokoroMap.get(id)?.cost ?? 0) : 0), 0)
}

export interface OveruseWarning {
  kokoroId: string
  used: number
  owned: number
}

/** パーティ全体で所持数を超えて使っているこころ */
export function findOveruse(party: Pick<Party, 'members'>, kokoroMap: Map<string, Kokoro>): OveruseWarning[] {
  const used = new Map<string, number>()
  for (const m of party.members) {
    for (const id of m.kokoroIds) if (id) used.set(id, (used.get(id) ?? 0) + 1)
  }
  const out: OveruseWarning[] = []
  for (const [kokoroId, n] of used) {
    const owned = kokoroMap.get(kokoroId)?.count ?? 0
    if (n > owned) out.push({ kokoroId, used: n, owned })
  }
  return out
}

export interface CandidateFilter {
  slotColor: SlotColor | null
  matchOnly: boolean
  tag: string | null
  query: string
}

const GRADE_ORDER = { S: 0, A: 1, B: 2, C: 3, D: 4 } as const

/** スロットに入れる候補こころ（色一致→グレード順） */
export function candidates(kokoro: Kokoro[], f: CandidateFilter): Kokoro[] {
  const q = f.query.trim()
  return kokoro
    .filter((k) => k.count > 0)
    .filter((k) => !f.matchOnly || isColorMatch(f.slotColor, k.colors))
    .filter((k) => !f.tag || k.tags.includes(f.tag))
    .filter((k) => !q || k.name.includes(q) || k.tags.some((t) => t.includes(q)))
    .sort((a, b) => {
      const ma = isColorMatch(f.slotColor, a.colors) ? 0 : 1
      const mb = isColorMatch(f.slotColor, b.colors) ? 0 : 1
      return ma - mb || GRADE_ORDER[a.grade] - GRADE_ORDER[b.grade] || b.cost - a.cost
    })
}

export function costOver(costLimit: number | null | undefined, cost: number): boolean {
  return !!costLimit && cost > costLimit
}

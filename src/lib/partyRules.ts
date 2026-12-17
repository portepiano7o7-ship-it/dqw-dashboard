import { equipPartRank, gradeRank, slotParts, type Color, type EquipPart, type Equipment, type Kokoro, type Party, type SlotColor } from '../db/types'

/**
 * スロット色とこころの色が一致するか
 * - 虹スロット・虹こころは常に一致
 * - 混合色スロット（例: 赤/黄）はどちらかの色を含むこころで一致
 */
export function isColorMatch(slot: SlotColor | null, colors: Color[]): boolean {
  if (slot === null) return false
  if (slot === '虹' || colors.includes('虹')) return true
  return slotParts(slot).some((p) => colors.includes(p))
}

export function memberCost(kokoroIds: (string | null)[], kokoroMap: Map<string, Kokoro>): number {
  return kokoroIds.reduce((sum, id) => sum + (id ? (kokoroMap.get(id)?.cost ?? 0) : 0), 0)
}

export interface OveruseWarning {
  id: string
  used: number
  owned: number
}

function overuse(ids: (string | null)[], owned: (id: string) => number): OveruseWarning[] {
  const used = new Map<string, number>()
  for (const id of ids) if (id) used.set(id, (used.get(id) ?? 0) + 1)
  return [...used].filter(([id, n]) => n > owned(id)).map(([id, n]) => ({ id, used: n, owned: owned(id) }))
}

/** パーティ全体で所持数を超えて使っているこころ */
export function findOveruse(party: Pick<Party, 'members'>, kokoroMap: Map<string, Kokoro>): OveruseWarning[] {
  return overuse(party.members.flatMap((m) => m.kokoroIds), (id) => kokoroMap.get(id)?.count ?? 0)
}

/** パーティ全体で所持数を超えて使っている装備 */
export function findEquipOveruse(party: Pick<Party, 'members'>, equipMap: Map<string, Equipment>): OveruseWarning[] {
  return overuse(party.members.flatMap((m) => m.equipIds), (id) => equipMap.get(id)?.count ?? 0)
}

/** 装備枠に入れる候補（部位一致・凸数→レベルの高い順） */
export function equipCandidates(equipment: Equipment[], part: EquipPart, query: string): Equipment[] {
  const q = query.trim()
  return equipment
    .filter((e) => e.count > 0 && e.part === part)
    .filter((e) => !q || e.name.includes(q) || e.memo.includes(q))
    .sort((a, b) => b.limitBreak - a.limitBreak || b.level - a.level || a.name.localeCompare(b.name, 'ja'))
}

export const sortEquipment = (list: Equipment[]): Equipment[] =>
  [...list].sort((a, b) => equipPartRank(a.part) - equipPartRank(b.part) || a.name.localeCompare(b.name, 'ja'))

export const limitBreakLabel = (n: number): string => (n >= 4 ? '完凸' : `${n}凸`)

export interface CandidateFilter {
  slotColor: SlotColor | null
  matchOnly: boolean
  tag: string | null
  query: string
}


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
      return ma - mb || gradeRank(a.grade) - gradeRank(b.grade) || b.cost - a.cost
    })
}

export function costOver(costLimit: number | null | undefined, cost: number): boolean {
  return !!costLimit && cost > costLimit
}

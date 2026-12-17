import { EQUIP_SLOTS, slotCount, type Character, type Job, type JobLevel, type Party, type PartyMember, type Tier } from './types'
import { presetCharacters } from './seed'

/** v1 の職業（レベル等を職業に持っていた形式） */
export interface JobV1 {
  id: string
  name: string
  tier: Tier
  level: number
  targetLevel: number | null
  slotColors: unknown[]
  costLimit: number | null
  memo: string
  order: number
}

export function fitSlots<T>(slots: T[], tier: Tier, fill: T): T[] {
  const n = slotCount(tier)
  return Array.from({ length: n }, (_, i) => (i < slots.length ? slots[i] : fill))
}

/** v1→v2: キャラ4人を作り、職業ごとのレベルはキャラ1に移す。スロット数を区分に合わせる */
export function migrateJobsV1(old: JobV1[]): { jobs: Job[]; characters: Character[]; jobLevels: JobLevel[] } {
  const characters = presetCharacters()
  const jobs: Job[] = old.map((j) => ({
    id: j.id,
    name: j.name,
    tier: j.tier,
    slotColors: fitSlots(j.slotColors as Job['slotColors'], j.tier, null),
    memo: j.memo,
    order: j.order,
  }))
  const jobLevels: JobLevel[] = old
    .filter((j) => j.level > 1 || j.targetLevel !== null || j.costLimit !== null)
    .map((j) => ({ characterId: characters[0].id, jobId: j.id, level: j.level, targetLevel: j.targetLevel, costLimit: j.costLimit }))
  return { jobs, characters, jobLevels }
}

/** 装備枠のない古い編成（v2以前）に空の装備枠を足す */
export function withEquipSlots(party: Party): Party {
  return {
    ...party,
    members: party.members.map((m: Omit<PartyMember, 'equipIds'> & { equipIds?: (string | null)[] }) => ({
      ...m,
      equipIds: EQUIP_SLOTS.map((_, i) => m.equipIds?.[i] ?? null),
    })),
  }
}

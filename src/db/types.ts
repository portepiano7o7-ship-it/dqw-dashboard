/** こころの色 */
export const COLORS = ['黄', '赤', '青', '紫', '緑', '黒', '白', '虹'] as const
export type Color = (typeof COLORS)[number]

/** 基本職でも選べる単色スロット（黒・白は混合色スロットでのみ登場） */
export const BASIC_SLOT_COLORS = ['黄', '赤', '青', '紫', '緑', '虹'] as const

/** 上位から順。S覚醒はSより上 */
export const GRADES = ['S覚醒', 'S', 'A', 'B', 'C', 'D'] as const
export type Grade = (typeof GRADES)[number]
export const gradeRank = (g: Grade): number => GRADES.indexOf(g)

export const TIERS = ['基本', '上級', '特級'] as const
export type Tier = (typeof TIERS)[number]

export interface Kokoro {
  id: string
  name: string
  grade: Grade
  /** 1〜2色（2色こころはどちらの色スロットでも一致扱い） */
  colors: Color[]
  cost: number
  count: number
  tags: string[]
  memo: string
  updatedAt: number
}

/** 上級職・特級職のみにある混合色・特殊色スロット（どちらかの色のこころで一致） */
export const MIXED_SLOT_COLORS = [
  '赤/黄', '紫/緑', '赤/青', '黄/紫', '黄/緑', '青/緑', '黄/青', '青/紫', '赤/紫', '赤/黒', '赤/白', '青/白', '黄/黒',
] as const
export type SlotColor = (typeof BASIC_SLOT_COLORS)[number] | (typeof MIXED_SLOT_COLORS)[number]

/** スロット色の構成色（例: '赤/黒' → ['赤', '黒']） */
export const slotParts = (c: SlotColor | Color): Color[] => c.split('/') as Color[]

/** 職業区分で選べるスロット色（基本職は単色と虹のみ） */
export const slotColorOptions = (tier: Tier): readonly SlotColor[] => (tier === '基本' ? BASIC_SLOT_COLORS : [...BASIC_SLOT_COLORS, ...MIXED_SLOT_COLORS])

/** 基本職はスロット3つ、上級職・特級職は4つ */
export const slotCount = (tier: Tier): number => (tier === '基本' ? 3 : 4)

export interface Character {
  id: string
  name: string
  order: number
}

/** 職業の共通情報（全キャラ共通） */
export interface Job {
  id: string
  name: string
  tier: Tier
  /** こころスロットの色（基本職3つ・上級/特級職4つ）。未設定は null */
  slotColors: (SlotColor | null)[]
  memo: string
  order: number
}

/** キャラごとの職業レベル（行がなければ Lv1 扱い） */
export interface JobLevel {
  characterId: string
  jobId: string
  level: number
  targetLevel: number | null
  /** こころの最大コスト（任意） */
  costLimit: number | null
}

export interface EventTask {
  id: string
  label: string
  /** true: 毎日リセット / false: 期間中1回 */
  daily: boolean
}

export interface GameEvent {
  id: string
  name: string
  /** ローカル時刻 'YYYY-MM-DDTHH:mm' */
  startAt: string
  endAt: string
  tasks: EventTask[]
  memo: string
}

export interface TaskCheck {
  eventId: string
  taskId: string
  /** dailyタスクはゲーム内日付 'YYYY-MM-DD'、1回タスクは 'once' */
  date: string
}

/** 装備の部位（アクセサリーは部位の区別なし） */
export const EQUIP_PARTS = ['武器', '盾', '頭', 'よろい上', 'よろい下', 'アクセサリー'] as const
export type EquipPart = (typeof EQUIP_PARTS)[number]
export const equipPartRank = (p: EquipPart): number => EQUIP_PARTS.indexOf(p)

/** 編成の装備枠（アクセサリーは2枠） */
export const EQUIP_SLOTS: readonly { part: EquipPart; label: string }[] = [
  { part: '武器', label: '武器' },
  { part: '盾', label: '盾' },
  { part: '頭', label: '頭' },
  { part: 'よろい上', label: 'よろい上' },
  { part: 'よろい下', label: 'よろい下' },
  { part: 'アクセサリー', label: 'アクセ1' },
  { part: 'アクセサリー', label: 'アクセ2' },
]

export const MAX_LIMIT_BREAK = 4

export interface Equipment {
  id: string
  name: string
  part: EquipPart
  /** 凸数（0〜4、4が完凸） */
  limitBreak: number
  level: number
  count: number
  memo: string
  updatedAt: number
}

/** members[i] はキャラ i（order 順）に対応 */
export interface PartyMember {
  jobId: string | null
  kokoroIds: (string | null)[]
  /** EQUIP_SLOTS の順（武器・盾・頭・よろい上・よろい下・アクセ1・アクセ2） */
  equipIds: (string | null)[]
}

export interface Party {
  id: string
  name: string
  members: PartyMember[]
  memo: string
  updatedAt: number
}

export interface Meta {
  key: string
  value: unknown
}

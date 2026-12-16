export const COLORS = ['黄', '赤', '青', '紫', '緑', '虹'] as const
export type Color = (typeof COLORS)[number]

export const GRADES = ['S', 'A', 'B', 'C', 'D'] as const
export type Grade = (typeof GRADES)[number]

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

export interface Job {
  id: string
  name: string
  tier: Tier
  level: number
  targetLevel: number | null
  /** こころスロット4つの色。未設定は null */
  slotColors: (Color | null)[]
  /** こころの最大コスト（任意） */
  costLimit: number | null
  memo: string
  order: number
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

export interface PartyMember {
  jobId: string | null
  kokoroIds: (string | null)[]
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

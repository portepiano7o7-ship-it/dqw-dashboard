import { slotCount, type Character, type Job, type Tier } from './types'
import { newId } from '../lib/id'

// 初期プリセット。ゲーム側の追加・変更に合わせて職業タブで編集してください。
// スロット色は未設定（null）なので、各職業の画面で設定してください。
const PRESET: [string, Tier][] = [
  ['戦士', '基本'],
  ['魔法使い', '基本'],
  ['僧侶', '基本'],
  ['武闘家', '基本'],
  ['盗賊', '基本'],
  ['魔物使い', '基本'],
  ['踊り子', '基本'],
  ['バトルマスター', '上級'],
  ['賢者', '上級'],
  ['レンジャー', '上級'],
  ['パラディン', '上級'],
  ['魔法戦士', '上級'],
  ['スーパースター', '上級'],
  ['海賊', '上級'],
  ['ゴッドハンド', '特級'],
  ['大魔道士', '特級'],
  ['大神官', '特級'],
  ['天地雷鳴士', '特級'],
]

export function presetJobs(): Job[] {
  return PRESET.map(([name, tier], i) => ({
    id: newId(),
    name,
    tier,
    slotColors: Array.from({ length: slotCount(tier) }, () => null),
    memo: '',
    order: i,
  }))
}

export function presetCharacters(): Character[] {
  return [1, 2, 3, 4].map((n, i) => ({ id: newId(), name: `キャラ${n}`, order: i }))
}

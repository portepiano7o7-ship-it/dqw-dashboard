import { db } from '../../db/db'
import { CsvSheet } from '../../components/CsvSheet'
import { parseEquipCsv } from '../../lib/equipCsv'
import { newId } from '../../lib/id'

const SAMPLE = `名前,部位,凸数,レベル,数,メモ
ロトのつるぎ,武器,4,70,1
ロトのたて,盾,2,40,1
ロトのかぶと,頭,完凸,40,1
ロトのよろい上,よろい上,0,1,1
ほしふるうでわ,アクセサリー,0,1,2`

export function EquipCsvImport({ onClose }: { onClose: () => void }) {
  const run = async (text: string) => {
    const r = parseEquipCsv(text)
    if (r.rows.length === 0) return { errors: r.errors, done: '' }
    let added = 0
    let updated = 0
    await db.transaction('rw', db.equipment, async () => {
      for (const row of r.rows) {
        const existing = await db.equipment.where('name').equals(row.name).first()
        if (existing) {
          await db.equipment.put({ ...existing, ...row, updatedAt: Date.now() })
          updated++
        } else {
          await db.equipment.add({ id: newId(), ...row, updatedAt: Date.now() })
          added++
        }
      }
    })
    return { errors: r.errors, done: `追加 ${added}件 / 更新 ${updated}件` }
  }

  return (
    <CsvSheet
      title="装備をCSVで一括登録"
      sample={SAMPLE}
      onRun={run}
      onClose={onClose}
      hint={
        <>
          1行に1つ: <code>名前,部位,凸数,レベル,数,メモ</code>
          <br />
          部位は 武器/盾/頭/よろい上/よろい下/アクセサリー（鎧上・体上・アクセ なども可）、凸数は 0〜4（「完凸」も可）。凸数以降は省略可（凸0・Lv1・数1）。同じ名前は上書きされます。
        </>
      }
    />
  )
}

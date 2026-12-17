import { db } from '../../db/db'
import { CsvSheet } from '../../components/CsvSheet'
import { parseKokoroCsv } from '../../lib/csvImport'
import { newId } from '../../lib/id'

const SAMPLE = `名前,グレード,色,コスト,所持数,タグ,メモ
キラーマシン,S,黄,56,1,斬撃UP;機械系
スライム,A,青,10,2,回復
デスタムーア,S,黄/紫,90,1,呪文UP`

export function CsvImport({ onClose }: { onClose: () => void }) {
  const run = async (text: string) => {
    const r = parseKokoroCsv(text)
    if (r.rows.length === 0) return { errors: r.errors, done: '' }
    let added = 0
    let updated = 0
    await db.transaction('rw', db.kokoro, async () => {
      for (const row of r.rows) {
        const existing = await db.kokoro.where('name').equals(row.name).filter((x) => x.grade === row.grade).first()
        if (existing) {
          await db.kokoro.put({ ...existing, ...row, updatedAt: Date.now() })
          updated++
        } else {
          await db.kokoro.add({ id: newId(), ...row, updatedAt: Date.now() })
          added++
        }
      }
    })
    return { errors: r.errors, done: `追加 ${added}件 / 更新 ${updated}件` }
  }

  return (
    <CsvSheet
      title="CSVで一括登録"
      sample={SAMPLE}
      onRun={run}
      onClose={onClose}
      hint={
        <>
          1行に1つ: <code>名前,グレード,色,コスト,所持数,タグ,メモ</code>
          <br />
          グレードは S覚醒/S/A/B/C/D、色は 黄/赤/青/紫/緑/黒/白/虹（2色は「黄/紫」）、タグは「;」区切り。所持数以降は省略可。同じ名前+グレードは上書きされます。スプレッドシートからのコピー（タブ区切り）もOK。
        </>
      }
    />
  )
}

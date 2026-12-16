import { useRef, useState } from 'react'
import { db } from '../../db/db'
import { Sheet } from '../../components/ui'
import { parseKokoroCsv, type ParseResult } from '../../lib/csvImport'
import { newId } from '../../lib/id'

const SAMPLE = `名前,グレード,色,コスト,所持数,タグ,メモ
キラーマシン,S,黄,56,1,斬撃UP;機械系
スライム,A,青,10,2,回復
デスタムーア,S,黄/紫,90,1,呪文UP`

export function CsvImport({ onClose }: { onClose: () => void }) {
  const [text, setText] = useState('')
  const [result, setResult] = useState<ParseResult | null>(null)
  const [done, setDone] = useState('')
  const [busy, setBusy] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const lineCount = text.split(/\r?\n/).filter((l) => l.trim() && !l.startsWith('名前,')).length

  const run = async () => {
    const r = parseKokoroCsv(text)
    setResult(r)
    setDone('')
    if (r.rows.length === 0) return
    setBusy(true)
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
    setBusy(false)
    setDone(`追加 ${added}件 / 更新 ${updated}件`)
  }

  return (
    <Sheet title="CSVで一括登録" onClose={onClose}>
      <p className="hint">
        1行に1つ: <code>名前,グレード,色,コスト,所持数,タグ,メモ</code>
        <br />
        グレードは S覚醒/S/A/B/C/D、色は 黄/赤/青/紫/緑/黒/白/虹（2色は「黄/紫」）、タグは「;」区切り。所持数以降は省略可。同じ名前+グレードは上書きされます。スプレッドシートからのコピー（タブ区切り）もOK。
      </p>
      <div className="actions" style={{ justifyContent: 'flex-start', marginTop: 0, marginBottom: 8 }}>
        <button type="button" className="btn" onClick={() => fileRef.current?.click()}>
          📄 CSVファイルを選ぶ
        </button>
        {text.trim() && <span className="muted small" style={{ alignSelf: 'center' }}>{lineCount}行</span>}
      </div>
      <input
        ref={fileRef}
        type="file"
        accept=".csv,text/csv,text/plain"
        hidden
        onChange={async (e) => {
          const f = e.target.files?.[0]
          if (f) setText((await f.text()).replace(/^\uFEFF/, ''))
          e.target.value = ''
        }}
      />
      <textarea rows={10} value={text} onChange={(e) => setText(e.target.value)} placeholder={SAMPLE} />
      {result && result.errors.length > 0 && (
        <ul className="error">
          {result.errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}
      {done && <p className="ok">{done}</p>}
      <div className="actions">
        <button type="button" className="btn" onClick={() => setText(SAMPLE)}>
          例を入れる
        </button>
        <button type="button" className="btn primary" onClick={run} disabled={!text.trim() || busy}>
          {busy ? '取り込み中…' : '取り込む'}
        </button>
      </div>
    </Sheet>
  )
}

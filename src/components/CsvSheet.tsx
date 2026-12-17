import { useRef, useState, type ReactNode } from 'react'
import { Sheet } from './ui'

export interface CsvRunResult {
  errors: string[]
  /** 取り込み結果のメッセージ（取り込む行がなければ空） */
  done: string
}

/** CSVの貼り付け・ファイル選択・取り込みの共通シート */
export function CsvSheet({
  title,
  hint,
  sample,
  onRun,
  onClose,
}: {
  title: string
  hint: ReactNode
  sample: string
  onRun: (text: string) => Promise<CsvRunResult>
  onClose: () => void
}) {
  const [text, setText] = useState('')
  const [result, setResult] = useState<CsvRunResult | null>(null)
  const [busy, setBusy] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const lineCount = text.split(/\r?\n/).filter((l) => l.trim() && !l.startsWith('名前,')).length

  const run = async () => {
    setBusy(true)
    setResult(null)
    try {
      setResult(await onRun(text))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Sheet title={title} onClose={onClose}>
      <p className="hint">{hint}</p>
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
          if (f) setText((await f.text()).replace(/^﻿/, ''))
          e.target.value = ''
        }}
      />
      <textarea rows={10} value={text} onChange={(e) => setText(e.target.value)} placeholder={sample} />
      {result && result.errors.length > 0 && (
        <ul className="error">
          {result.errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}
      {result?.done && <p className="ok">{result.done}</p>}
      <div className="actions">
        <button type="button" className="btn" onClick={() => setText(sample)}>
          例を入れる
        </button>
        <button type="button" className="btn primary" onClick={run} disabled={!text.trim() || busy}>
          {busy ? '取り込み中…' : '取り込む'}
        </button>
      </div>
    </Sheet>
  )
}

import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef, useState } from 'react'
import { db, getMeta } from '../../db/db'
import { useAllTags } from '../../db/hooks'
import { downloadBackup, importAll, parseBackup } from '../../lib/backup'

export function SettingsPage() {
  const lastBackupAt = useLiveQuery(() => getMeta<number>('lastBackupAt'), [])
  const tags = useAllTags()
  const fileRef = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')
  const [persisted, setPersisted] = useState<boolean | null>(null)

  useEffect(() => {
    navigator.storage?.persisted?.().then(setPersisted)
  }, [])

  const restore = async (file: File) => {
    try {
      const backup = parseBackup(await file.text())
      const d = backup.data
      const when = new Date(backup.exportedAt).toLocaleString('ja-JP')
      if (!confirm(`${when} のバックアップ（こころ${d.kokoro.length}件・装備${d.equipment.length}件・イベント${d.events.length}件・編成${d.parties.length}件）で、今のデータをすべて置き換えます。よろしいですか？`))
        return
      await importAll(backup)
      setMsg('復元しました')
    } catch (e) {
      setMsg(`復元できませんでした: ${(e as Error).message}`)
    }
  }

  const renameTag = async (from: string) => {
    const to = prompt(`タグ「${from}」の新しい名前（空欄で削除）`, from)
    if (to === null || to === from) return
    const name = to.trim()
    await db.kokoro
      .where('tags')
      .equals(from)
      .modify((k) => {
        k.tags = [...new Set(k.tags.flatMap((t) => (t === from ? (name ? [name] : []) : [t])))]
      })
  }

  return (
    <div className="page">
      <div className="page-head">
        <h1>設定</h1>
      </div>
      <section className="card">
        <h2 className="card-title">バックアップ</h2>
        <p className="hint">
          データはこの端末のブラウザ内だけに保存されています。機種変更やブラウザのデータ削除で消えるので、定期的に書き出して iCloud Drive / Google ドライブなどに保存してください。
        </p>
        <p className="item-sub">最終バックアップ: {lastBackupAt ? new Date(lastBackupAt).toLocaleString('ja-JP') : 'なし'}</p>
        <div className="actions">
          <button type="button" className="btn" onClick={() => fileRef.current?.click()}>
            ファイルから復元
          </button>
          <button
            type="button"
            className="btn primary"
            onClick={() => downloadBackup().then(() => setMsg('書き出しました'), (e) => setMsg(`失敗: ${(e as Error).message}`))}
          >
            バックアップを書き出す
          </button>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) restore(f)
            e.target.value = ''
          }}
        />
        {msg && <p className="ok">{msg}</p>}
        {persisted === false && <p className="item-sub warn">ブラウザがデータを自動削除する可能性があります。ホーム画面に追加して使うと消えにくくなります。</p>}
      </section>
      <section className="card">
        <h2 className="card-title">タグの整理</h2>
        <p className="hint">タップで名前変更・削除（全こころに反映）</p>
        <div className="chips">
          {tags.map((t) => (
            <button type="button" key={t} className="chip" onClick={() => renameTag(t)}>
              {t}
            </button>
          ))}
          {tags.length === 0 && <span className="muted">タグはまだありません</span>}
        </div>
      </section>
      <section className="card">
        <h2 className="card-title">このアプリについて</h2>
        <p className="hint">
          ドラクエウォーク個人用ダッシュボード（非公式）。デイリーの「毎日」タスクは毎朝4:00にリセットされます。職業名・スロット色は職業タブで編集できます。
        </p>
      </section>
    </div>
  )
}

import { useEffect, type ReactNode } from 'react'
import type { Color } from '../db/types'

const COLOR_CLASS: Record<Color, string> = { 黄: 'c-yellow', 赤: 'c-red', 青: 'c-blue', 紫: 'c-purple', 緑: 'c-green', 虹: 'c-rainbow' }

export function ColorDots({ colors }: { colors: (Color | null)[] }) {
  return (
    <span className="dots">
      {colors.map((c, i) => (
        <span key={i} className={`dot ${c ? COLOR_CLASS[c] : 'c-none'}`} title={c ?? '未設定'} />
      ))}
    </span>
  )
}

export function ColorPicker({ value, onChange, allowNull }: { value: Color | null; onChange: (c: Color | null) => void; allowNull?: boolean }) {
  const opts: (Color | null)[] = allowNull ? [null, '黄', '赤', '青', '紫', '緑', '虹'] : ['黄', '赤', '青', '紫', '緑', '虹']
  return (
    <div className="seg">
      {opts.map((c) => (
        <button type="button" key={c ?? 'none'} className={`seg-btn ${value === c ? 'on' : ''}`} onClick={() => onChange(c)}>
          <span className={`dot ${c ? COLOR_CLASS[c] : 'c-none'}`} />
          {c ?? '—'}
        </button>
      ))}
    </div>
  )
}

export function Segmented<T extends string>({ options, value, onChange }: { options: readonly T[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="seg">
      {options.map((o) => (
        <button type="button" key={o} className={`seg-btn ${value === o ? 'on' : ''}`} onClick={() => onChange(o)}>
          {o}
        </button>
      ))}
    </div>
  )
}

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [])
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={title}>
        <div className="sheet-head">
          <h2>{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="閉じる">
            ✕
          </button>
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  )
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
    </label>
  )
}

export function TagInput({ value, onChange, suggestions }: { value: string[]; onChange: (v: string[]) => void; suggestions: string[] }) {
  const add = (raw: string) => {
    const t = raw.trim()
    if (t && !value.includes(t)) onChange([...value, t])
  }
  const rest = suggestions.filter((s) => !value.includes(s))
  return (
    <div className="tag-input">
      <div className="chips">
        {value.map((t) => (
          <button type="button" key={t} className="chip on" onClick={() => onChange(value.filter((x) => x !== t))}>
            {t} ✕
          </button>
        ))}
      </div>
      <input
        placeholder="タグを入力してEnter"
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
            e.preventDefault()
            add(e.currentTarget.value)
            e.currentTarget.value = ''
          }
        }}
        onBlur={(e) => {
          add(e.currentTarget.value)
          e.currentTarget.value = ''
        }}
      />
      {rest.length > 0 && (
        <div className="chips suggest">
          {rest.map((t) => (
            <button type="button" key={t} className="chip" onClick={() => add(t)}>
              + {t}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="empty">{children}</p>
}

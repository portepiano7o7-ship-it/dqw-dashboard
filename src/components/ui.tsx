import { useEffect, type ReactNode } from 'react'
import { COLORS, slotParts, type Color, type SlotColor } from '../db/types'

const COLOR_HEX: Record<Exclude<Color, '虹'>, string> = {
  黄: '#f2c230', 赤: '#e0473a', 青: '#3f7fe0', 紫: '#9a52d6', 緑: '#3dae5c', 黒: '#2a2a2e', 白: '#f7f7f4',
}

/** 色の丸。混合色は斜めに塗り分ける */
export function Dot({ color }: { color: SlotColor | Color | null }) {
  if (color === null) return <span className="dot c-none" title="未設定" />
  if (color === '虹') return <span className="dot c-rainbow" title="虹" />
  const parts = slotParts(color) as Exclude<Color, '虹'>[]
  const background =
    parts.length === 1 ? COLOR_HEX[parts[0]] : `linear-gradient(135deg, ${COLOR_HEX[parts[0]]} 50%, ${COLOR_HEX[parts[1]]} 50%)`
  return <span className="dot" style={{ background }} title={color} />
}

export function ColorDots({ colors }: { colors: (SlotColor | Color | null)[] }) {
  return (
    <span className="dots">
      {colors.map((c, i) => (
        <Dot key={i} color={c} />
      ))}
    </span>
  )
}

export function ColorPicker<T extends SlotColor | Color>({
  value,
  onChange,
  allowNull,
  options = COLORS as readonly Color[] as readonly T[],
}: {
  value: T | null
  onChange: (c: T | null) => void
  allowNull?: boolean
  options?: readonly T[]
}) {
  const opts: (T | null)[] = allowNull ? [null, ...options] : [...options]
  return (
    <div className="seg">
      {opts.map((c) => (
        <button type="button" key={c ?? 'none'} className={`seg-btn ${value === c ? 'on' : ''}`} onClick={() => onChange(c)}>
          <Dot color={c} />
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

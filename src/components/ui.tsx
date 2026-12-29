import { Minus, Plus } from 'lucide-react'
import { type AnchorHTMLAttributes, type ReactNode, useCallback, useEffect, useId, useRef, useState } from 'react'
import { create } from 'zustand'
import { go } from '../router'

export const A = ({ href, onClick, ...p }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
  <a href={href} {...p} onClick={(e) => {
    onClick?.(e)
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return
    e.preventDefault(); go(href)
  }} />
)

export const useToast = create<{ text: string; action?: { label: string; run: () => void } }>(() => ({ text: '' }))
let toastTimer: ReturnType<typeof setTimeout>
export const toast = (text: string, action?: { label: string; run: () => void }, ms = 5000) => {
  useToast.setState({ text, action })
  clearTimeout(toastTimer)
  if (ms) toastTimer = setTimeout(() => useToast.setState({ text: '', action: undefined }), ms)
}
export const fail = (e: unknown) => toast(e instanceof Error ? e.message : 'Something went wrong. Try again.')

export const Seg = <T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void }) => (
  <div className="seg" role="radiogroup" aria-label={label} onKeyDown={(e) => {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
    if (!d) return
    e.preventDefault(); e.stopPropagation()
    const i = (options.findIndex(([v]) => v === value) + d + options.length) % options.length
    onChange(options[i][0]); (e.currentTarget.children[i] as HTMLElement).focus()
  }}>
    {options.map(([v, text]) => <button key={v} type="button" role="radio" aria-checked={v === value} tabIndex={v === value ? 0 : -1} onClick={() => onChange(v)}>{text}</button>)}
  </div>
)
export const Field = ({ label, children }: { label: string; children: ReactNode }) => <label className="field"><span>{label}</span>{children}</label>
export const Select = <T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void }) => (
  <Field label={label}><select value={value} onChange={(e) => onChange((typeof value === 'number' ? +e.target.value : e.target.value) as T)}>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></Field>
)
export const Range = ({ label, value, min, max, step = 1, show, onChange }: { label: string; value: number; min: number; max: number; step?: number; show?: string; onChange: (v: number) => void }) => (
  <label className="field"><span className="row end"><span>{label}</span><span className="mono">{show ?? value}</span></span><input type="range" min={min} max={max} step={step} value={value} aria-valuetext={show} onChange={(e) => onChange(+e.target.value)} /></label>
)
export const Tempo = ({ value, min = 30, max = 300, step = 2, onChange, unit = 'BPM' }: { value: number; min?: number; max?: number; step?: number; onChange: (v: number) => void; unit?: string }) => {
  const set = (v: number) => onChange(Math.max(min, Math.min(max, Math.round(v))))
  return <div className="tempo" role="group" aria-label="Tempo">
    <button type="button" className="btn icon" aria-label={`Slower by ${step}`} onClick={() => set(value - step)}><Minus /></button>
    <output aria-live="polite">{value}</output><Term k="BPM"><span className="small dim">{unit}</span></Term>
    <button type="button" className="btn icon" aria-label={`Faster by ${step}`} onClick={() => set(value + step)}><Plus /></button>
  </div>
}

const TERMS: Record<string, string> = {
  BPM: 'Beats per minute: how many beats the click plays each minute.', TAB: 'Tablature: six lines for six strings, with numbers for frets.', 'P.M.': 'Palm mute: rest the edge of your picking hand on the strings beside the bridge.', CAGED: 'Five movable shapes based on the open C, A, G, E and D chords.',
  barre: 'One finger laid flat to press several strings at once.', cents: 'Hundredths of a semitone. 100 cents is one fret.', voicing: 'A particular way of arranging a chord’s notes on the strings.', semitone: 'One fret.',
}
export const Term = ({ k, children }: { k: keyof typeof TERMS | string; children?: ReactNode }) => {
  const [at, setAt] = useState<{ x: number; y: number } | null>(null)
  const id = useId()
  const show = (e: { currentTarget: Element }) => { const r = e.currentTarget.getBoundingClientRect(); setAt({ x: Math.max(8, Math.min(r.left, innerWidth - 296)), y: r.bottom + 6 }) }
  return <><button type="button" className="term" aria-describedby={at ? id : undefined} onMouseEnter={show} onMouseLeave={() => setAt(null)} onFocus={show} onBlur={() => setAt(null)} onClick={show}>{children ?? k}</button>
    {at && <span role="tooltip" id={id} className="tip" style={{ left: at.x, top: at.y }}>{TERMS[k]}</span>}</>
}

/** Keyboard shortcuts. Ignored while typing or while a control is using the key itself. */
export const useKeys = (map: Record<string, () => void>, on = true) => {
  const ref = useRef(map)
  ref.current = map
  useEffect(() => {
    if (!on) return
    const f = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      // Only tempo repeats while a key is held; a held page key must not race through a lesson.
      if (e.repeat && e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
      if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented || t.closest('input:not([type=range]), textarea, select, [contenteditable]') || document.querySelector('dialog[open]')) return
      if ((e.key === ' ' || e.key === 'Enter') && t.closest('button, a, summary')) return
      if (e.key.startsWith('Arrow') && t.closest('input, [role=radiogroup], svg')) return
      // Most Bluetooth page-turn pedals send PageUp and PageDown.
      const key = { PageDown: 'ArrowRight', PageUp: 'ArrowLeft' }[e.key] ?? (e.key.length === 1 ? e.key.toLowerCase() : e.key)
      const run = ref.current[key]
      if (run) { e.preventDefault(); run() }
    }
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [on])
}
export const useFrame = (f: () => void, on: boolean) => {
  const ref = useRef(f)
  ref.current = f
  useEffect(() => {
    if (!on) return
    let id = requestAnimationFrame(function run() { ref.current(); id = requestAnimationFrame(run) })
    return () => cancelAnimationFrame(id)
  }, [on])
}
export const useWidth = (start = 720) => {
  const [w, setW] = useState(start)
  const ro = useRef<ResizeObserver | null>(null)
  const ref = useCallback((el: HTMLElement | null) => {
    ro.current?.disconnect()
    if (!el) return
    setW(el.clientWidth)
    ro.current = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)))
    ro.current.observe(el)
  }, [])
  return [ref, w] as const
}
export const Dialog = ({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) => {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = ref.current!; if (open && !d.open) d.showModal(); if (!open && d.open) d.close() }, [open])
  return <dialog ref={ref} aria-label={title} onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose() }}>{open && <div className="stack"><h2>{title}</h2>{children}</div>}</dialog>
}
export const Head = ({ title, children, crumb }: { title: string; children?: ReactNode; crumb?: ReactNode }) => {
  useEffect(() => { document.title = `${title} · Strings` }, [title])
  return <header className="page-head">{crumb && <div className="crumb">{crumb}</div>}<h1>{title}</h1>{typeof children === 'string' ? <p>{children}</p> : children}</header>
}
export const mmss = (s: number) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`
export const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`
export const mins = (s: number) => (s < 60 ? `${Math.round(s)} s` : s < 3600 ? `${Math.round(s / 60)} min` : `${Math.floor(s / 3600)} h ${Math.round((s % 3600) / 60)} min`)
export const day = (t: number) => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: new Date(t).getFullYear() === new Date().getFullYear() ? undefined : 'numeric' })
export const LEVELS = ['', 'First steps', 'Easy', 'Moderate', 'Challenging', 'Hard']

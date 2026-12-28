import { useState } from 'react'
import { play } from '../lib/audio'
import { STRINGS, midiAt, midiName } from '../lib/theory'
import { useStore } from '../store'
import { useWidth } from './ui'

export interface Mark { s: number; f: number; label?: string; role?: 'root' | 'tone' | 'dim' | 'live' | 'next' | 'good' | 'bad'; say?: string }
interface Props { marks?: Mark[]; from?: number; to?: number; onPick?: (s: number, f: number, midi: number) => void; silent?: boolean; strings?: number[]; label?: string; realistic?: boolean; compact?: boolean }

const DOTS = [3, 5, 7, 9, 15, 17, 19, 21]
const FILL = { root: '#f5a442', tone: '#e9e4d8', dim: '#57534c', live: '#8fb7d9', next: 'none', good: '#6fcf9f', bad: '#ee8b83' }
/**
 * Six strings, any fret range. High E is drawn at the top, as in tab. Root notes are square so they never rely on colour alone.
 * Every note comes from tuning + fret through the theory engine.
 */
export const Fretboard = ({ marks = [], from = 0, to = 12, onPick, silent, strings = STRINGS, label = 'Guitar fretboard', realistic, compact }: Props) => {
  const { hand, frets } = useStore((s) => s.profile), real = useStore((s) => s.settings.realistic)
  const [ref, width] = useWidth()
  const [shaking, setShaking] = useState('')
  const end = Math.min(to, frets), first = Math.max(1, from), open = from === 0
  const n = end - first + 1
  const min = compact ? 34 : 46
  const W = Math.max(width, n * min + 60), H = compact ? 158 : 200
  const left = open ? 52 : 26, right = W - 12, top = 18, gap = (H - 48) / 5
  const scale = (f: number) => 1 - 2 ** (-f / 12)
  const lo = scale(first - 1), hi = scale(end)
  const wire = (f: number) => left + (right - left) * ((realistic ?? real) ? (scale(f) - lo) / (hi - lo) : (f - first + 1) / n)
  const flip = (x: number) => (hand === 'left' ? W - x : x)
  const mid = (f: number) => flip(f === 0 ? left - 24 : (wire(f - 1) + wire(f)) / 2)
  const y = (s: number) => top + (s - 1) * gap
  const tap = (s: number, f: number) => {
    const m = midiAt(s, f)
    if (!silent) void play(m).catch(() => {})
    setShaking(`${s}-${performance.now()}`)
    onPick?.(s, f, m)
  }
  const shown = marks.filter((m) => m.f <= end && (m.f >= first || (m.f === 0 && open)))
  const cols = [...(open ? [0] : []), ...Array.from({ length: n }, (_, i) => first + i)]
  return (
    <div className="fb" ref={ref}>
      <div className="scroll">
        <svg viewBox={`0 0 ${W} ${H}`} style={{ minWidth: Math.min(W, n * min + 60) }} role="group" aria-label={`${label}. High E string at the top${hand === 'left' ? ', mirrored for left-handed playing' : ''}.`}>
          <rect className="wood" x={flip(left) - (hand === 'left' ? right - left : 0)} y={top - 9} width={right - left} height={gap * 5 + 18} rx="3" />
          {cols.filter((f) => f > 0).map((f) => f % 12 === 0
            ? <g key={f} className="inlay"><circle cx={mid(f)} cy={y(2) + gap / 2} r="6" /><circle cx={mid(f)} cy={y(4) + gap / 2} r="6" /></g>
            : DOTS.includes(f) && <circle key={f} className="inlay" cx={mid(f)} cy={y(3) + gap / 2} r="6" />)}
          {cols.filter((f) => f > 0).map((f) => <line key={f} className="fret" x1={flip(wire(f))} x2={flip(wire(f))} y1={top - 9} y2={y(6) + 9} strokeWidth="2.5" />)}
          {open ? <rect className="nut" x={flip(left) - 3} y={top - 9} width="6" height={gap * 5 + 18} /> : <line className="fret" x1={flip(left)} x2={flip(left)} y1={top - 9} y2={y(6) + 9} strokeWidth="2.5" />}
          {STRINGS.map((s) => <g key={s + (shaking.startsWith(`${s}-`) ? shaking : '')} className={shaking.startsWith(`${s}-`) ? 'shake' : ''} opacity={strings.includes(s) ? 1 : 0.3}><line x1={flip(open ? left - 40 : left)} x2={flip(right)} y1={y(s)} y2={y(s)} stroke={s > 3 ? '#b59a68' : '#c9c5bb'} strokeWidth={0.8 + s * 0.42} /></g>)}
          {cols.map((f) => <text key={f} x={mid(f)} y={H - 6} textAnchor="middle" fontSize="11" fill="#aaa69c">{f}</text>)}
          {shown.map((m) => {
            const role = m.role ?? 'tone', x = mid(m.f), cy = y(m.s), r = compact ? 10.5 : 12.5
            const stroke = role === 'next' ? '#f5a442' : role === 'dim' ? '#77736b' : '#121212'
            return <g key={`${m.s}-${m.f}-${role}`} className="dot pop" style={{ transformOrigin: `${x}px ${cy}px` }} pointerEvents="none">
              {role === 'root' ? <rect x={x - r} y={cy - r} width={r * 2} height={r * 2} rx="4" fill={FILL.root} stroke={stroke} strokeWidth="1.5" /> : <circle cx={x} cy={cy} r={r} fill={role === 'next' ? '#1f1a17' : FILL[role]} stroke={stroke} strokeWidth={role === 'next' ? 2 : 1.5} strokeDasharray={role === 'next' ? '3 2.5' : undefined} />}
              {m.label && <text x={x} y={cy + 4} textAnchor="middle" fontSize={m.label.length > 2 ? 9.5 : 11.5} fill={role === 'dim' || role === 'next' ? '#f4f1ea' : '#121212'}>{m.label}</text>}
            </g>
          })}
          {strings.flatMap((s) => cols.map((f) => {
            const a = f === 0 ? left - 42 : wire(f - 1), b = f === 0 ? left : wire(f), mk = marks.find((m) => m.s === s && m.f === f)
            return <rect key={`${s}-${f}`} className="hit" x={Math.min(flip(a), flip(b))} y={y(s) - gap / 2} width={Math.abs(b - a)} height={gap} role="button" tabIndex={s === strings[0] && f === cols[0] ? 0 : -1} data-s={s} data-f={f}
              aria-label={`String ${s}, ${f ? `fret ${f}` : 'open'}${onPick && silent ? '' : `, ${midiName(midiAt(s, f))}`}${mk?.say ? `, ${mk.say}` : ''}`}
              onClick={() => tap(s, f)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(s, f); return }
                const d = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key]
                if (!d) return
                e.preventDefault(); e.stopPropagation()
                const next = e.currentTarget.ownerSVGElement?.querySelector<SVGElement>(`[data-s="${s + d[0]}"][data-f="${f + d[1] * (hand === 'left' ? -1 : 1)}"]`)
                if (next) { e.currentTarget.tabIndex = -1; next.tabIndex = 0; next.focus() }
              }} />
          }))}
        </svg>
      </div>
    </div>
  )
}

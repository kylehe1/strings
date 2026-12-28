import { memo } from 'react'
import type { Ev, Score } from '../lib/music'

export interface Spot { x: number; y: number }
export interface Layout { lines: { bars: number[]; y: number }[]; barX: number[]; barW: number[]; width: number; height: number; x: (beat: number) => Spot }
const LINE = 15, HEAD = 40, FOOT = 46, ROW = HEAD + LINE * 5 + FOOT

export const layout = (s: Score, width: number): Layout => {
  const min = Array.from({ length: s.bars }, (_, b) => {
    const evs = s.events.filter((e) => e.start >= b * s.barLen - 1e-6 && e.start < (b + 1) * s.barLen - 1e-6)
    const short = Math.min(...evs.map((e) => e.dur))
    return Math.max(104, Math.min(s.barLen / short, 16) * 23 + 24)
  })
  const inner = Math.max(width - 34, Math.max(...min)), lines: Layout['lines'] = [], barX: number[] = [], barW: number[] = []
  let row: number[] = [], used = 0
  const flush = (last: boolean) => {
    if (!row.length) return
    const stretch = Math.min(inner / used, last ? 1.5 : 9)
    let x = 26
    for (const b of row) { barX[b] = x; barW[b] = min[b] * stretch; x += barW[b] }
    lines.push({ bars: row, y: lines.length * ROW }); row = []; used = 0
  }
  min.forEach((w, b) => { if (used + w > inner || row.length === 4) flush(false); row.push(b); used += w })
  flush(true)
  const lineOf = new Map(lines.flatMap((l) => l.bars.map((b) => [b, l] as const)))
  const x = (beat: number) => {
    const b = Math.min(s.bars - 1, Math.max(0, Math.floor(beat / s.barLen + 1e-9)))
    return { x: barX[b] + 14 + ((beat - b * s.barLen) / s.barLen) * (barW[b] - 18), y: lineOf.get(b)!.y }
  }
  return { lines, barX, barW, width: inner + 34, height: lines.length * ROW, x }
}

const Y = (string: number) => HEAD + (string - 1) * LINE
const label = (e: Ev, f: number, dead?: boolean) => (dead ? '×' : e.harm ? `‹${f}›` : String(f))
const REST = { 1: 'M-6 0h12v5h-12z', 2: 'M-6 -5h12v5h-12z', 4: 'M-3 -11l6 8-4 5 5 7c-6-2-8 1-4 5-7-3-7-9-1-8l-5-6 4-5z', 8: 'M-4 -6a2.4 2.4 0 1 0 2 3l6-3-5 15', 16: 'M-4 -8a2.4 2.4 0 1 0 2 3l6-3M-5 -1a2.4 2.4 0 1 0 2 3l5-3M4 -8l-6 20' } as Record<number, string>

interface Props { score: Score; lay: Layout; active: number; results?: Record<number, boolean>; loop?: [number, number] | null; onBar?: (bar: number, extend: boolean) => void; fingers?: boolean; label: string }
export const TabView = memo(({ score, lay, active, results, loop, onBar, fingers, label: title }: Props) => {
  const beams: { x1: number; x2: number; y: number }[] = [], beamed = new Set<number>()
  const groups = new Map<number, number[]>()
  score.events.forEach((e, i) => { if (e.notes.length && e.written.den >= 8) { const k = Math.floor(e.start + 1e-6); groups.set(k, [...(groups.get(k) ?? []), i]) } })
  for (const g of groups.values()) {
    if (g.length < 2) continue
    const at = g.map((i) => lay.x(score.events[i].start)), base = Y(6) + 32
    beams.push({ x1: at[0].x, x2: at.at(-1)!.x, y: at[0].y + base })
    g.forEach((i, k) => {
      beamed.add(i)
      if (score.events[i].written.den < 16) return
      const right = k + 1 < g.length && score.events[g[k + 1]].written.den >= 16, left = k > 0 && score.events[g[k - 1]].written.den >= 16
      if (right) beams.push({ x1: at[k].x, x2: at[k + 1].x, y: at[k].y + base - 6 })
      else if (!left) beams.push({ x1: at[k].x, x2: at[k].x + (k + 1 < g.length ? 7 : -7), y: at[k].y + base - 6 })
    })
  }
  const trips = [...groups.values()].filter((g) => score.events[g[0]].written.trip)
  return (
    <svg width={lay.width} height={lay.height} role="group" aria-label={`${title}, tablature, ${score.bars} bars`}>
      {lay.lines.map((l) => {
        const a = lay.barX[l.bars[0]], b = lay.barX[l.bars.at(-1)!] + lay.barW[l.bars.at(-1)!]
        return <g key={l.y} transform={`translate(0 ${l.y})`}>
          {[1, 2, 3, 4, 5, 6].map((s) => <g key={s}><line className="ln" x1={a} x2={b} y1={Y(s)} y2={Y(s)} strokeWidth={0.7 + s * 0.1} /><text className="m" x="11" y={Y(s) + 4}>{'eBGDAE'[s - 1]}</text></g>)}
          {l.bars.map((bar) => <g key={bar}><line className="ln" x1={lay.barX[bar]} x2={lay.barX[bar]} y1={Y(1)} y2={Y(6)} strokeWidth="1.3" />
            <text className="m" x={lay.barX[bar] + 3} y={Y(1) - 27} style={{ textAnchor: 'start', fontSize: 10 }}>{bar + 1}</text>
            <rect className={`bar${loop && bar >= loop[0] && bar <= loop[1] ? ' sel' : ''}`} x={lay.barX[bar]} width={lay.barW[bar]} y="4" height={ROW - 12} rx="4" {...(onBar && { role: 'button', tabIndex: 0, 'aria-label': `Bar ${bar + 1}: start here. Shift to extend the loop.`, onClick: (e) => onBar(bar, e.shiftKey), onKeyDown: (e) => { if (e.key === 'Enter') onBar(bar, e.shiftKey) } })} /></g>)}
          <line className="ln" x1={b} x2={b} y1={Y(1)} y2={Y(6)} strokeWidth={l === lay.lines.at(-1) ? 4 : 1.3} />
        </g>
      })}
      <g pointerEvents="none">
        {score.events.map((e, i) => {
          const { x, y } = lay.x(e.start), prev = score.events[i - 1], px = prev && lay.x(prev.start)
          const same = px && px.y === y, newChord = e.chord && e.chord !== score.events.slice(0, i).findLast((p) => p.chord)?.chord
          if (!e.notes.length) return <g key={i}><path d={REST[e.written.den] ?? REST[16]} transform={`translate(${e.written.den === 1 ? x + (lay.barW[0] - 40) / 2 : x} ${y + Y(3) + 7})`} fill={e.written.den >= 8 ? 'none' : '#aaa69c'} stroke={e.written.den >= 8 ? '#aaa69c' : 'none'} strokeWidth="1.6" /></g>
          const res = results?.[i], top = Math.min(...e.notes.map((n) => n.s)), n0 = e.notes[0]
          return <g key={i} className={`${i === active ? 'on' : ''}${res === undefined ? '' : res ? ' ok' : ' miss'}`}>
            {(e.chord ? newChord : false) && <text className="cn" x={x - 5} y={y + 13 + (top ? 0 : 0)}>{e.chord}</text>}
            {e.notes.map((n) => { const t = label(e, n.f, n.dead), w = t.length * 8.5 + 3; return <g key={n.s}><rect className="bgn" x={x - w / 2} y={y + Y(n.s) - 7.5} width={w} height="15" rx="4" />{e.tie ? <text className="n" x={x} y={y + Y(n.s) + 5} opacity="0.5">({t})</text> : <text className="n" x={x} y={y + Y(n.s) + 5}>{t}</text>}
              {fingers && n.finger && e.notes.length === 1 && <text className="m" x={x + w / 2 + 3} y={y + Y(n.s) + 11} style={{ fontSize: 9, fill: '#8fb7d9' }}>{n.finger}</text>}</g> })}
            {e.pick && !e.tie && (e.pick === 'd' ? <path d={`M${x - 4} ${y + Y(1) - 11}v-7h8v7`} fill="none" stroke="#aaa69c" strokeWidth="1.8" /> : <path d={`M${x - 4} ${y + Y(1) - 19}l4 8 4-8`} fill="none" stroke="#aaa69c" strokeWidth="1.4" />)}
            {same && (e.tech === 'h' || e.tech === 'p' || e.tie) && <><path d={`M${px.x + 5} ${y + Y(n0.s) - 8}Q${(px.x + x) / 2} ${y + Y(n0.s) - 17} ${x - 5} ${y + Y(n0.s) - 8}`} fill="none" stroke="#aaa69c" strokeWidth="1.3" />{e.tech && <text className="m" x={(px.x + x) / 2} y={y + Y(1) - 10}>{e.tech}</text>}</>}
            {same && e.tech === 's' && <line x1={px.x + 9} x2={x - 9} y1={y + Y(n0.s) + (prev.notes[0].f < n0.f ? 5 : -5)} y2={y + Y(n0.s) + (prev.notes[0].f < n0.f ? -5 : 5)} stroke="#aaa69c" strokeWidth="1.5" />}
            {e.bend && <><path d={e.bendKind === 'pre' ? `M${x + 9} ${y + Y(n0.s)}V${y + Y(1) - 8}` : `M${x + 9} ${y + Y(n0.s)}Q${x + 19} ${y + Y(n0.s)} ${x + 19} ${y + Y(1) - 8}`} fill="none" stroke="#f5a442" strokeWidth="1.4" /><path d={`M${x + (e.bendKind === 'pre' ? 9 : 19) - 3} ${y + Y(1) - 6}l3-5 3 5z`} fill="#f5a442" />{e.bendKind === 'release' && <path d={`M${x + 19} ${y + Y(1) - 6}Q${x + 31} ${y + Y(1) - 6} ${x + 31} ${y + Y(n0.s) - 4}`} fill="none" stroke="#f5a442" strokeWidth="1.4" />}<text className="m" x={x + (e.bendKind === 'pre' ? 9 : 19)} y={y + Y(1) - 14} style={{ fill: '#f5a442' }}>{e.bend === 2 ? 'full' : '½'}</text></>}
            {e.vib && <path d={`M${x + 11} ${y + Y(n0.s) - 9}q3-4 6 0t6 0 6 0 6 0`} fill="none" stroke="#aaa69c" strokeWidth="1.5" />}
            {e.accent && <path d={`M${x - 5} ${y + Y(6) + 11}l10 3-10 3`} fill="none" stroke="#aaa69c" strokeWidth="1.4" />}
            {e.stop && <circle cx={x} cy={y + Y(6) + 13} r="2" fill="#aaa69c" />}
            {e.pm && !(prev?.pm && same) && <text className="m" x={x - 6} y={y + Y(1) - 24} style={{ textAnchor: 'start' }}>P.M.</text>}
            {e.written.den > 1 && !e.tie && <line className="stem" x1={x} x2={x} y1={y + Y(6) + (e.written.den === 2 ? 22 : 18)} y2={y + Y(6) + 33} strokeWidth="1.4" />}
            {!beamed.has(i) && e.written.den >= 8 && <path className="stem" d={`M${x} ${y + Y(6) + 33}q7-2 6-10${e.written.den >= 16 ? 'm-6 5q7-2 6-10' : ''}`} strokeWidth="1.6" />}
            {e.written.dot && <circle cx={x + 5} cy={y + Y(6) + 31} r="1.7" fill="#aaa69c" />}
          </g>
        })}
        {beams.map((b, i) => <line key={i} className="beam" x1={b.x1 - 0.7} x2={b.x2 + 0.7} y1={b.y} y2={b.y} />)}
        {trips.map((g) => { const a = lay.x(score.events[g[0]].start), b = lay.x(score.events[g.at(-1)!].start); return <text key={g[0]} className="m" x={(a.x + b.x) / 2} y={a.y + Y(6) + 45} style={{ fontSize: 10 }}>3</text> })}
      </g>
    </svg>
  )
})
export const CURSOR = { top: HEAD - 8, height: LINE * 5 + 16 }

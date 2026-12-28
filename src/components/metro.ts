import { create } from 'zustand'
import { type Drum, drum, silence, wake } from '../lib/audio'
import { Transport } from '../lib/transport'
import { get } from '../store'

export type Accent = 2 | 1 | 0
export interface Metro {
  on: boolean; bpm: number; sig: string; beats: Accent[]; sub: number; swing: number; countIn: boolean
  ramp: 'off' | 'bars' | 'reps' | 'ladder'; every: number; by: number; target: number; good: number
  play: number; rest: number; drop: number; poly: number
  beat: number; bar: number; silent: boolean; error: string
}
export const SIGS: Record<string, { beats: number; sub: number; unit: string }> = {
  '2/4': { beats: 2, sub: 1, unit: 'quarter note' }, '3/4': { beats: 3, sub: 1, unit: 'quarter note' }, '4/4': { beats: 4, sub: 1, unit: 'quarter note' }, '5/4': { beats: 5, sub: 1, unit: 'quarter note' },
  '6/8': { beats: 2, sub: 3, unit: 'dotted quarter (three eighths)' }, '9/8': { beats: 3, sub: 3, unit: 'dotted quarter (three eighths)' }, '12/8': { beats: 4, sub: 3, unit: 'dotted quarter (three eighths)' }, custom: { beats: 7, sub: 1, unit: 'one click each' },
}
const accents = (n: number): Accent[] => Array.from({ length: n }, (_, i) => (i ? 1 : 2))
export const useMetro = create<Metro>(() => ({ on: false, bpm: 80, sig: '4/4', beats: accents(4), sub: 1, swing: 50, countIn: false, ramp: 'off', every: 4, by: 4, target: 120, good: 0, play: 2, rest: 0, drop: 0, poly: 0, beat: -1, bar: 0, silent: false, error: '' }))

const group = {}
let tr: Transport | null = null, rungs = 0, raf = 0, base = 0
const clamp = (n: number) => Math.max(30, Math.min(300, Math.round(n)))

/** Next tempo for the chosen practice mode. A ladder climbs two rungs, then steps back one. */
export const nextTempo = (bpm: number, by: number, target: number, ladder: boolean, rung: number) => {
  const up = target >= bpm || (ladder && target >= bpm - by)
  const step = ladder && rung % 3 === 2 ? -by : by
  const n = up ? bpm + step : bpm - step
  return clamp(up ? Math.min(target, n) : Math.max(target, n))
}
const raise = () => { const m = useMetro.getState(); const n = nextTempo(m.bpm, m.by, m.target, m.ramp === 'ladder', rungs++); if (n !== m.bpm) { useMetro.setState({ bpm: n }); tr?.setBpm(n) } }

const fill = (from: number, to: number, time: (b: number) => number) => {
  const m = useMetro.getState(), n = m.beats.length, kind = get().settings.clickSound
  for (let b = Math.ceil(from - 1e-6); b < to - 1e-6; b++) {
    const i = ((b % n) + n) % n, bar = Math.floor(b / n)
    if (i === 0 && bar > base && (m.ramp === 'bars' || m.ramp === 'ladder') && bar % m.every === 0) { base = bar; raise() }
  }
  const off = Math.ceil((from - 1) * m.sub - 1e-6)
  for (let k = off; k / m.sub < to; k++) {
    const beat = Math.floor(k / m.sub), part = k - beat * m.sub
    // Swing delays every second part of an even subdivision.
    const shift = m.sub % 2 === 0 && part % 2 ? ((m.swing - 50) / 50) * (1 / m.sub) : 0
    const at = k / m.sub + shift
    if (at < from - 1e-9 || at >= to - 1e-9) continue
    const i = ((beat % n) + n) % n, bar = Math.floor(beat / n), acc = m.beats[i], cycle = m.play + m.rest
    if (bar >= 0 && m.rest && bar % cycle >= m.play) continue
    if (bar >= 0 && m.drop && Math.random() * 100 < m.drop) continue
    if (!part && (acc || bar < 0)) drum(`${kind}${acc === 2 ? 'Hi' : ''}` as Drum, time(at), acc === 2 ? 0.9 : 0.6, 'click', group)
    else if (part) drum('hat', time(at), 0.5, 'click', group)
  }
  if (m.poly) for (let k = Math.ceil(((from) * m.poly) / n - 1e-6); (k * n) / m.poly < to - 1e-9; k++) if (k >= 0) drum('rim', time((k * n) / m.poly), 0.8, 'click', group)
}
const watch = () => {
  if (!tr) return
  const m = useMetro.getState(), b = Math.floor(tr.beat() + 1e-3), n = m.beats.length, bar = Math.floor(b / n), beat = ((b % n) + n) % n
  if (beat !== m.beat || bar !== m.bar) useMetro.setState({ beat, bar, silent: bar >= 0 && m.rest > 0 && bar % (m.play + m.rest) >= m.play })
  raf = requestAnimationFrame(watch)
}
export const metro = {
  start: async () => {
    try { await wake() } catch (e) { useMetro.setState({ error: (e as Error).message }); return }
    metro.stop(); rungs = 0; base = 0
    const m = useMetro.getState()
    tr = new Transport(m.bpm, fill)
    tr.start(m.countIn ? -m.beats.length : 0)
    useMetro.setState({ on: true, error: '', beat: -1, bar: 0 })
    raf = requestAnimationFrame(watch)
  },
  stop: () => { tr?.stop(); tr = null; cancelAnimationFrame(raf); silence(group); useMetro.setState({ on: false, beat: -1, bar: 0, silent: false }) },
  toggle: () => (useMetro.getState().on ? metro.stop() : void metro.start()),
  bpm: (v: number) => { const bpm = clamp(v); useMetro.setState({ bpm }); tr?.setBpm(bpm) },
  sig: (sig: string, beats = SIGS[sig].beats) => { useMetro.setState({ sig, beats: accents(beats), sub: SIGS[sig].sub }); if (tr) void metro.start() },
  set: (p: Partial<Metro>) => useMetro.setState(p),
  good: () => { const good = useMetro.getState().good + 1, { every } = useMetro.getState(); if (good >= every) { useMetro.setState({ good: 0 }); raise() } else useMetro.setState({ good }) },
}
let taps: number[] = []
export const tap = () => {
  const t = performance.now()
  if (taps.length && t - taps[taps.length - 1] > 2000) taps = []
  taps = [...taps, t].slice(-6)
  if (taps.length > 2) metro.bpm(60000 / ((t - taps[0]) / (taps.length - 1)))
}

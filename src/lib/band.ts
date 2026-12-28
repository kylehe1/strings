import { drum, keys, note, type Drum } from './audio'
import { chord, chordMidi } from './chords'
import { QUALITIES, degree, mod, pcOf } from './theory'

/** Step grids, one character per step. Bass: R root, 5 fifth, 8 octave, 3 third, > step into the next chord. */
interface Style { name: string; steps: 3 | 4; feel: string; drums: Partial<Record<Drum, string>>; bass: string; gtr?: string; ep?: string; piano?: string; pad?: boolean; drive?: boolean; beats?: 3 }
export const STYLES: Record<string, Style> = {
  blues: { name: 'Blues shuffle', steps: 3, feel: 'Triplet shuffle', drums: { kick: 'x.....x.....', snare: '...x.....x..', ride: 'x.xx.xx.xx.x' }, bass: 'R..3..5..>..', gtr: 'x.xx.xx.xx.x', piano: '...x.....x..' },
  rock: { name: 'Rock', steps: 4, feel: 'Straight eighths', drums: { kick: 'x.....x.x.......', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' }, bass: 'R.R.R.R.R.R.R.R.', gtr: 'x.....x.x.....x.', drive: true },
  pop: { name: 'Pop', steps: 4, feel: 'Straight, light', drums: { kick: 'x......xx.......', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' }, bass: 'R......RR.....>.', gtr: 'x...x.x...x.x.x.', piano: 'x.......x.......', pad: true },
  indie: { name: 'Indie', steps: 4, feel: 'Driving eighths', drums: { kick: 'x...x...x...x...', snare: '....x.......x...', open: '..x...x...x...x.' }, bass: 'R.R.8.R.R.R.8.R.', gtr: 'x..x..x.x..x..x.', pad: true },
  funk: { name: 'Funk', steps: 4, feel: 'Sixteenth pocket', drums: { kick: 'x..x..x...x.....', snare: '....x..x.x..x...', hat: 'xxxxxxxxxxxxxxxx' }, bass: 'R..R..8...R.5.>.', gtr: '....x..x....x..x', ep: 'x.........x.....' },
  ballad: { name: 'Ballad', steps: 4, feel: 'Slow, spacious', drums: { kick: 'x.........x.....', rim: '....x.......x...', shaker: 'x.x.x.x.x.x.x.x.' }, bass: 'R.........5.....', ep: 'x.......x.......', pad: true },
  jazz: { name: 'Basic jazz', steps: 3, feel: 'Swing, walking bass', drums: { ride: 'x..x.xx..x.x', hat: '...x.....x..', kick: 'x...........' }, bass: 'R..3..5..>..', ep: 'x....x......' },
  alt: { name: 'Alternative rock', steps: 4, feel: 'Heavy, half-time', drums: { kick: 'x..x......x..x..', snare: '........x.......', open: 'x...x...x...x...' }, bass: 'R..R..R.R..R..R.', gtr: 'x..x..x.x..x..x.', drive: true },
  folk: { name: 'Acoustic-style', steps: 4, feel: 'Brushed strums', drums: { shaker: 'x.x.x.x.x.x.x.x.', kick: 'x.......x.......' }, bass: 'R.......5.......', gtr: 'x...x.x...x.x.x.' },
  waltz: { name: 'Waltz', steps: 4, feel: 'Three in a bar', beats: 3, drums: { kick: 'x...........', rim: '....x...x...' }, bass: 'R.........>.', gtr: '....x...x...', pad: true },
  pad: { name: 'Atmospheric', steps: 4, feel: 'No drums, long chords', drums: { shaker: '....x.......x...' }, bass: 'R...............', ep: 'x...............', pad: true },
  punk: { name: 'Pop punk', steps: 4, feel: 'Fast eighths', drums: { kick: 'x.....x.x.x.....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' }, bass: 'R.R.R.R.R.R.R.R.', gtr: 'x.x.x.x.x.x.x.x.', drive: true },
  metal: { name: 'Metal rhythm', steps: 4, feel: 'Tight gallop', drums: { kick: 'x.xxx.xxx.xxx.xx', snare: '....x.......x...', ride: 'x...x...x...x...' }, bass: 'R.RRR.RRR.RRR.RR', gtr: 'x.......x.......', drive: true },
}
/** Drum grids for other meters; the style still supplies its sounds and feel. */
const METER: Record<string, Style['drums']> = { '3/4': { kick: 'x...........', rim: '....x...x...', hat: 'x.x.x.x.x.x.' }, '6/8': { kick: 'x...........', snare: '......x.....', hat: 'x.x.x.x.x.x.' } }

export interface Slot { chord: string; start: number; dur: number }
/** 'Am | F G' in 4/4 becomes Am for four beats, then F and G for two each. Unknown chords throw. */
export const parseBars = (src: string, barLen: number): Slot[] =>
  src.split('|').map((b) => b.trim()).filter(Boolean).flatMap((b, i) => {
    const names = b.split(/\s+/)
    return names.map((n, k) => ({ chord: chord(n).name, start: i * barLen + (k * barLen) / names.length, dur: barLen / names.length }))
  })

export const PARTS = ['drums', 'bass', 'guitar', 'keys', 'pad'] as const
export type Mix = Record<(typeof PARTS)[number], number>
export const FULL: Mix = { drums: 0.8, bass: 0.9, guitar: 0.45, keys: 0.6, pad: 0.6 }

const bassNote = (pc: number) => 28 + mod(pc - 4, 12)
/** Everything the band plays between two beats of a loop, as calls on the audio clock. */
export const playBand = (styleId: string, slots: Slot[], meter: [number, number], from: number, to: number, time: (b: number) => number, mix: Mix, group: object) => {
  const st = STYLES[styleId], barLen = (meter[0] * 4) / meter[1], total = slots.at(-1)!.start + slots.at(-1)!.dur
  const per = st.steps, key = meter.join('/')
  const native = barLen === (st.beats ?? 4)
  const drums = native ? st.drums : (METER[key] ?? st.drums)
  const hit = (grid: string | undefined, step: number) => !!grid && step < grid.length && grid[step] !== '.' && grid[step]
  const drumPer = native ? per : 4
  const each = (div: number, f: (abs: number, inBar: number) => void) => { for (let i = Math.ceil(from * div - 1e-6); i < to * div - 1e-6; i++) f(i / div, mod(i, Math.round(barLen * div))) }
  const slotAt = (b: number) => { const p = mod(b + 1e-6, total); return slots.findIndex((s) => p >= s.start && p < s.start + s.dur) }

  if (mix.drums) each(drumPer, (b, i) => { for (const [d, grid] of Object.entries(drums)) if (hit(grid, i)) drum(d as Drum, time(b), mix.drums * (i === 0 ? 0.85 : 0.65), 'backing', group) })
  each(per, (b, i) => {
    const idx = slotAt(b), s = slots[idx], v = chord(s.chord), pc = pcOf(v.root)
    const first = Math.abs(mod(b, total) - s.start) < 1e-6
    const left = s.start + s.dur - mod(b, total)
    const len = (n: number) => Math.max(0.05, time(b + Math.min(n, left)) - time(b))
    const c = hit(st.bass, i)
    if (mix.bass && (c || first)) {
      const f = QUALITIES[v.quality].formula, root = bassNote(pc), third = f[1] === '5' ? '5' : f[1]
      const next = bassNote(pcOf(chord(slots[(idx + 1) % slots.length].chord).root))
      const m = first || c === 'R' ? root : c === '8' ? root + 12 : c === '5' ? root + (f.includes('b5') ? 6 : 7) : c === '3' ? root + degree(third).semitones : next === root ? root + 7 : next + (next > root ? -1 : 1)
      let gap = 1; while (gap < per * 2 && !hit(st.bass, (i + gap) % st.bass.length)) gap++
      note({ midi: m, when: time(b), dur: len(gap / per) * 0.92, touch: 'bass', bus: 'backing', vel: mix.bass * (first ? 0.8 : 0.6), group })
    }
    const midis = chordMidi(v), mid = midis.filter((m) => m >= 45).slice(-4)
    if (mix.guitar && (hit(st.gtr, i) || (first && st.gtr))) {
      const set = st.drive ? midis.slice(0, 3).filter((m) => mod(m - pc, 12) === 0 || mod(m - pc, 12) === 7) : mid
      set.forEach((m, k) => note({ midi: m, when: time(b) + k * 0.008, dur: len(styleId === 'funk' ? 0.12 : st.drive ? 0.9 : 0.8), bus: 'backing', tone: st.drive ? 'drive' : 'clean', vel: mix.guitar * 0.6, group }))
    }
    const upper = [...new Set(midis.map((m) => 60 + mod(m - 60, 12)))].slice(0, 4)
    const kind = st.ep ? 'ep' : 'piano', grid = st.ep ?? st.piano
    if (mix.keys && grid && (hit(grid, i) || first)) upper.forEach((m) => keys(m, time(b), len(kind === 'ep' ? 1.8 : 0.9), kind, mix.keys * 0.45, group))
    if (mix.pad && st.pad && first) upper.forEach((m) => keys(m, time(b), len(s.dur), 'pad', mix.pad * 0.35, group))
  })
}

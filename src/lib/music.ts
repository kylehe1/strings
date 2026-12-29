import { type Voicing, chord, identify } from './chords'
import { midiAt } from './theory'

/** One moment in a piece. Times are in quarter-note beats from the start. Playback, tab, staff, fretboard and feedback all read this. */
export interface Ev {
  start: number; dur: number
  notes: { s: number; f: number; finger?: number; dead?: boolean }[]
  written: { den: number; dot: boolean; trip: boolean }
  /** The whole shape the hand is holding, even when only some of its strings are struck. */
  shape?: Voicing
  chord?: string; pick?: 'd' | 'u'; tech?: 'h' | 'p' | 's'
  bend?: number; bendKind?: 'up' | 'pre' | 'release'
  vib?: boolean; pm?: boolean; accent?: boolean; tie?: boolean; harm?: boolean; stop?: boolean; ring?: boolean
}
export interface Score { events: Ev[]; meter: [number, number]; bars: number; barLen: number; beats: number }

const MODS = /^(d|u|f[1-4]|h|p|s|b[12]|pb[12]|br[12]|~|pm|>|=|har|st|lr)$/
const HARMONIC: Record<number, number> = { 12: 12, 7: 19, 5: 24 }
export const sounding = (n: { s: number; f: number }, e: Pick<Ev, 'harm'>) => (e.harm ? midiAt(n.s, 0) + HARMONIC[n.f] : midiAt(n.s, n.f))

/**
 * Compact tab: `string.fret` (add `f3` for a finger), stacks joined with +, `@Em` for a strummed chord, `x` for a muted strum, `r` for a rest.
 * `[Em]` takes no time: it says which shape is held from here on, for picked or partial strums.
 * `:8` sets the note value (sticks until changed), `.` dots it, `t` makes a triplet. `{h,f3}` adds techniques. `%` repeats a bar.
 * `pos` is the fret under the first finger, used to work out fingerings that are not written.
 */
export const parseTab = (src: string, meter: [number, number] = [4, 4], pos = 1): Score => {
  const barLen = (meter[0] * 4) / meter[1]
  const bars: string[][] = []
  for (const b of src.split('|').map((x) => x.trim()).filter(Boolean)) {
    if (b === '%' && !bars.length) throw new Error('Nothing to repeat')
    bars.push(b === '%' ? bars[bars.length - 1] : b.split(/\s+/))
  }
  const events: Ev[] = []
  let written = { den: 4, dot: false, trip: false }, held: Voicing | undefined
  bars.forEach((tokens, bi) => {
    let t = bi * barLen
    for (const tok of tokens) {
      if (tok[0] === '[') { held = chord(tok.slice(1, -1)); continue }
      const m = /^([^:{]+)(?::(\d+)(t?)(\.?))?(?:\{([^}]*)\})?$/.exec(tok)
      if (!m) throw new Error(`Bad token ${tok}`)
      if (m[2]) written = { den: +m[2], trip: !!m[3], dot: !!m[4] }
      const dur = (4 / written.den) * (written.dot ? 1.5 : 1) * (written.trip ? 2 / 3 : 1)
      const e: Ev = { start: t, dur, notes: [], written }
      const mods = m[5]?.split(',') ?? []
      for (const x of mods) {
        if (!MODS.test(x)) throw new Error(`Unknown technique ${x} in ${tok}`)
        if (x === 'd' || x === 'u') e.pick = x
        else if (x === 'h' || x === 'p' || x === 's') e.tech = x
        else if (/^p?b/.test(x)) { e.bend = +x.at(-1)!; e.bendKind = x[0] === 'p' ? 'pre' : x[1] === 'r' ? 'release' : 'up' }
        else if (x === '~') e.vib = true
        else if (x === 'pm') e.pm = true
        else if (x === '>') e.accent = true
        else if (x === '=') e.tie = true
        else if (x === 'har') e.harm = true
        else if (x === 'st') e.stop = true
        else if (x === 'lr') e.ring = true
      }
      const finger = mods.find((x) => /^f\d/.test(x))
      if (m[1] === 'x') e.notes = [5, 4, 3, 2].map((s) => ({ s, f: 0, dead: true }))
      else if (m[1][0] === '@') {
        const v = chord(m[1].slice(1))
        e.chord = v.name; held = v
        e.notes = v.frets.flatMap((f, i) => (f === null ? [] : [{ s: i + 1, f, finger: v.fingers[i] || undefined }]))
      } else if (m[1] !== 'r') {
        e.notes = m[1].split('+').map((p) => {
          const q = /^([1-6])\.(\d+|x)(?:f([1-4]))?$/.exec(p)
          if (!q) throw new Error(`Bad note ${p}`)
          if (q[2] === 'x') return { s: +q[1], f: 0, dead: true }
          const f = +q[2]
          return { s: +q[1], f, finger: f === 0 || e.harm ? undefined : q[3] ? +q[3] : finger ? +finger[1] : Math.min(4, Math.max(1, f - pos + 1)) }
        })
      }
      const sounding = e.notes.filter((n) => !n.dead)
      if (!held || !holds(held, sounding)) { const found = identify(sounding); if (found) held = found }
      if (held && holds(held, sounding)) e.shape = held
      // Default picking: down on the beat, up between beats, unless the fretting hand makes the note.
      if (e.notes.length && !e.pick && !e.tech && !e.tie) {
        const unit = written.den >= 16 ? 0.25 : 0.5
        e.pick = written.trip ? undefined : Math.round((t - bi * barLen) / unit) % 2 && written.den >= 8 ? 'u' : 'd'
      }
      events.push(e)
      t += dur
    }
    if (Math.abs(t - (bi + 1) * barLen) > 1e-6) throw new Error(`Bar ${bi + 1} lasts ${t - bi * barLen} beats, expected ${barLen}`)
  })
  return { events, meter, bars: bars.length, barLen, beats: bars.length * barLen }
}

const holds = (v: Voicing, notes: Ev['notes']) => notes.every((n) => v.frets[n.s - 1] === n.f && (!n.f || !n.finger || v.fingers[n.s - 1] === n.finger))

/** The shape to draw at every event. Between shapes (open strings while the hand travels) the last one stays up. */
export const heldShapes = (s: Score): (Voicing | undefined)[] => {
  const out: (Voicing | undefined)[] = []
  let last = s.events.find((e) => e.shape)?.shape
  for (const e of s.events) out.push(last = e.shape ?? last)
  return out
}
/** Chord work is drawn as chord boxes and a strum pattern; everything else as tab. */
export const isChordal = (s: Score) => { const played = s.events.filter((e) => e.notes.length); return played.filter((e) => e.shape || e.notes[0].dead).length >= played.length * 0.6 }

/** Physical and musical sanity checks on parsed material. Returns problems; empty means playable. */
export const problems = (score: Score, maxFret = 22): string[] => {
  const out: string[] = []
  score.events.forEach((e, i) => {
    const at = `beat ${e.start}`
    const prev = score.events[i - 1]
    if (new Set(e.notes.map((n) => n.s)).size !== e.notes.length) out.push(`${at}: two notes on one string`)
    if (e.notes.some((n) => n.f > maxFret)) out.push(`${at}: past fret ${maxFret}`)
    const fretted = e.notes.filter((n) => n.f > 0 && !n.dead).map((n) => n.f)
    if (fretted.length && Math.max(...fretted) - Math.min(...fretted) > 4) out.push(`${at}: stretch too wide`)
    if (e.tech || e.tie) {
      const a = prev?.notes[0], b = e.notes[0]
      if (!a || !b || a.s !== b.s) out.push(`${at}: ${e.tech ?? 'tie'} needs a previous note on the same string`)
      else if (e.tech === 'h' && b.f <= a.f) out.push(`${at}: hammer-on must go up`)
      else if (e.tech === 'p' && b.f >= a.f) out.push(`${at}: pull-off must go down`)
      else if (e.tie && b.f !== a.f) out.push(`${at}: tie changes pitch`)
    }
    if (e.bend && (e.notes.length !== 1 || e.notes[0].f < 3)) out.push(`${at}: bend is not practical`)
    if (e.harm && e.notes.some((n) => !HARMONIC[n.f])) out.push(`${at}: no simple harmonic there`)
  })
  return out
}

/** Moves a score along the neck. Returns null when a note would leave the fretboard or an open string would have to move. */
export const transpose = (score: Score, semis: number, maxFret = 22): Score | null => {
  if (score.events.some((e) => e.harm || e.notes.some((n) => !n.dead && ((n.f === 0 && semis !== 0) || n.f + semis < 1 || n.f + semis > maxFret)))) return semis === 0 ? score : null
  return { ...score, events: score.events.map((e) => ({ ...e, chord: undefined, shape: undefined, notes: e.notes.map((n) => (n.dead ? n : { ...n, f: n.f + semis })) })) }
}

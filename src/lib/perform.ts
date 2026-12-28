import { type Tone, note, strum } from './audio'
import { type Ev, type Score, sounding } from './music'

/** Joins ties so a held note is one sound, and lets `ring` notes last to the end of the bar. */
const lengthOf = (s: Score, i: number) => {
  const e = s.events[i]
  let end = e.start + e.dur
  for (let k = i + 1; k < s.events.length && s.events[k].tie; k++) end = s.events[k].start + s.events[k].dur
  if (e.ring) end = Math.max(end, Math.min((Math.floor(e.start / s.barLen + 1e-9) + 1) * s.barLen, s.beats))
  return (end - e.start) * (e.stop ? 0.45 : 1)
}
export const perform = (s: Score, i: number, when: number, secPerBeat: number, tone: Tone, group?: object, gain = 1) => {
  const e = s.events[i]
  if (!e.notes.length || e.tie) return
  const dur = lengthOf(s, i) * secPerBeat, prev = s.events[i - 1]
  const vel = (e.accent ? 0.95 : e.tech ? 0.55 : 0.72) * gain
  const touch = e.notes[0].dead ? 'dead' : e.pm ? 'palm' : 'open'
  const midis = [...e.notes].sort((a, b) => b.s - a.s).map((n) => sounding(n, e))
  if (midis.length > 1) return strum(midis, when, dur, { up: e.pick === 'u', vel, touch, tone, group, spread: Math.min(0.012, (dur / midis.length) * 0.2) })
  note({ midi: midis[0], when, dur, vel, touch, tone, group, bend: e.bend, bendKind: e.bendKind, vib: e.vib, soft: !!e.tech, slideFrom: e.tech === 's' && prev?.notes[0] ? sounding(prev.notes[0], prev) : undefined })
}
export const describe = (e: Ev) => (!e.notes.length ? 'Rest' : e.notes[0].dead ? 'Muted strum' : e.chord ? `${e.chord} chord` : e.notes.map((n) => (n.f ? `string ${n.s} fret ${n.f}` : `string ${n.s} open`)).join(' + '))

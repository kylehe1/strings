import type { SkillId } from '../content/types'
import type { Log } from '../store'

export type State = 'Unseen' | 'Introduced' | 'Learning' | 'Developing' | 'Comfortable' | 'Consistent' | 'Needs review'
export interface Reading { state: State; why: string; score: number | null; attempts: number; days: number; last: number }
const DAY = 86400000

/** 0–1. Measured accuracy when there is any, otherwise your own rating, blended when both exist. */
export const quality = (l: Log) => {
  const self = l.rating ? (l.rating - 1) / 4 : null
  if (l.acc !== undefined && self !== null) return 0.6 * l.acc + 0.4 * self
  return l.acc ?? self
}

/** Lessons finished only ever count as "introduced". Everything above that needs repeated good attempts on different days. */
export const readSkill = (entries: Log[], introduced: boolean, t = Date.now()): Reading => {
  const scored = entries.filter((l) => !l.skipped && quality(l) !== null)
  const last = scored.at(-1)?.t ?? 0
  if (!scored.length) return { state: introduced ? 'Introduced' : 'Unseen', why: introduced ? 'You have met this in a lesson but have no practice results yet.' : 'Not started.', score: null, attempts: 0, days: 0, last }
  const recent = scored.slice(-6)
  const score = recent.reduce((a, l) => a + quality(l)!, 0) / recent.length
  const good = scored.filter((l) => quality(l)! >= 0.7)
  const days = new Set(good.map((l) => new Date(l.t).toDateString())).size
  const musical = good.some((l) => l.kind === 'piece' || l.kind === 'jam')
  const idle = Math.floor((t - last) / DAY)
  const pct = `${Math.round(score * 100)}% average over your last ${recent.length === 1 ? 'attempt' : `${recent.length} attempts`}`
  const base = { score, attempts: scored.length, days, last }
  const solid = score >= 0.7 && good.length >= 3 && days >= 2
  if (solid && idle > (days >= 4 ? 21 : 10)) return { ...base, state: 'Needs review', why: `Solid before, but last practised ${idle} days ago.` }
  if (score >= 0.8 && good.length >= 5 && days >= 3 && musical) return { ...base, state: 'Consistent', why: `${pct}, good on ${days} different days and used in music.` }
  if (solid) return { ...base, state: 'Comfortable', why: `${pct}, good on ${days} days.${musical ? '' : ' Use it in a piece to make it consistent.'}` }
  if (score >= 0.5) return { ...base, state: 'Developing', why: `${pct}. Good results on more days will settle it.` }
  return { ...base, state: 'Learning', why: `${pct}. Keep it slow and short.` }
}

export interface TempoAdvice { bpm: number; why: string; verdict: 'up' | 'same' | 'down' | 'new' }
/** Small steps up only after two good runs at a tempo; back off straight away after a poor one. */
export const adviseTempo = (runs: Log[], [start, target]: [number, number]): TempoAdvice => {
  const r = runs.filter((l) => l.bpm && !l.skipped && quality(l) !== null)
  const last = r.at(-1)
  if (!last) return { bpm: start, why: 'Starting tempo. Slower is fine.', verdict: 'new' }
  const q = quality(last)!, bpm = last.bpm!
  const goodHere = r.slice(-4).filter((l) => l.bpm! >= bpm && quality(l)! >= 0.75).length
  if (q < 0.45) return { bpm: Math.max(30, Math.round(bpm * 0.85)), why: `${bpm} was a struggle last time, so start 15% slower and loop one bar.`, verdict: 'down' }
  if (goodHere >= 2) return bpm >= target ? { bpm: target, why: `At target (${target}). Try it in a piece.`, verdict: 'same' } : { bpm: Math.min(target, bpm + Math.max(3, Math.round(bpm * 0.06))), why: `Two good runs at ${bpm}, so a small step up.`, verdict: 'up' }
  return { bpm, why: q >= 0.75 ? `Good at ${bpm}. One more clean run before going up.` : `Stay at ${bpm} until it is clean.`, verdict: 'same' }
}

/** Skill names touched by a log entry, looked up by the caller's content index. */
export const bySkill = (log: Log[], skillsOf: (l: Log) => SkillId[]) => {
  const out = new Map<SkillId, Log[]>()
  for (const l of log) for (const s of skillsOf(l)) out.set(s, [...(out.get(s) ?? []), l])
  return out
}

import type { Log } from '../store'
import { exercises0, phase0 } from './p0'
import { exercises1, phase1 } from './p1'
import { PIECES, pieceById } from './pieces'
import type { Lesson, Phase, SkillId } from './types'

export const PHASES: Phase[] = [phase0, phase1]
export const EXERCISES = [...exercises0, ...exercises1]
export const exerciseById = new Map(EXERCISES.map((e) => [e.id, e]))
export interface Placed extends Lesson { phase: Phase; moduleTitle: string; index: number }
export const LESSONS: Placed[] = PHASES.flatMap((p) => p.modules.flatMap((m) => m.lessons.map((l) => ({ ...l, phase: p, moduleTitle: m.title, index: 0 })))).map((l, i) => ({ ...l, index: i }))
export const lessonById = new Map(LESSONS.map((l) => [l.id, l]))
export { PIECES, pieceById }
export { SKILLS, type SkillId } from './types'

const KIND_SKILLS: Partial<Record<Log['kind'], SkillId[]>> = { changes: ['changes', 'chords'], ear: ['ear'], fretboard: ['fretboard'], scale: ['scales'], jam: ['improv'], setup: ['setup'] }
export const skillsOf = (l: Pick<Log, 'kind' | 'ref'>): SkillId[] =>
  exerciseById.get(l.ref)?.skills ?? pieceById.get(l.ref)?.skills ?? KIND_SKILLS[l.kind] ?? []
export const titleOf = (l: Pick<Log, 'kind' | 'ref'>) =>
  exerciseById.get(l.ref)?.title ?? pieceById.get(l.ref)?.title ?? lessonById.get(l.ref)?.title ?? l.ref

import type { Log } from '../store'
import { exercises0, phase0 } from './p0'
import { exercises1, phase1 } from './p1'
import { exercises2, phase2 } from './p2'
import { exercises3, phase3 } from './p3'
import { exercises4, phase4 } from './p4'
import { exercises5, phase5 } from './p5'
import { exercises6, phase6 } from './p6'
import { exercises7, phase7 } from './p7'
import { exercises8, phase8 } from './p8'
import { PIECES, pieceById } from './pieces'
import type { Lesson, Phase, SkillId } from './types'

export const PHASES: Phase[] = [phase0, phase1, phase2, phase3, phase4, phase5, phase6, phase7, phase8]
export const EXERCISES = [...exercises0, ...exercises1, ...exercises2, ...exercises3, ...exercises4, ...exercises5, ...exercises6, ...exercises7, ...exercises8]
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
  exerciseById.get(l.ref)?.title ?? pieceById.get(l.ref)?.title ?? lessonById.get(l.ref.replace('demo:', ''))?.title ?? l.ref.replace(/:\w+$/, '')

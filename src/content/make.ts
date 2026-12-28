import type { Exercise, Mistake, SkillId } from './types'

export const M = (sign: string, cause: string, check: string, fix: string, ex: string): Mistake => ({ sign, cause, check, fix, ex })
type Opt = Partial<Pick<Exercise, 'tab' | 'meter' | 'pos' | 'tone' | 'chords' | 'vary' | 'hard'>>
/** Exercise ids start with their phase number: `1-chromatic`. */
export const X = (id: string, title: string, level: Exercise['level'], skills: SkillId[], bpm: [number, number], minutes: number, why: string, steps: string[], done: string, o: Opt = {}): Exercise =>
  ({ id, title, level, skills, bpm, minutes, why, steps, done, phase: +id[0], ...o })

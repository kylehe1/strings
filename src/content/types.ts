import type { Tone } from '../lib/audio'

export const SKILLS = {
  setup: 'Instrument and setup', posture: 'Posture and ease', picking: 'Picking accuracy', fretting: 'Fretting accuracy', independence: 'Finger independence',
  muting: 'String muting', reading: 'Tab reading', chords: 'Chord shapes', changes: 'Chord transitions', rhythm: 'Rhythm', fretboard: 'Fretboard knowledge',
  scales: 'Scales', ear: 'Ear training', expression: 'Expression', improv: 'Improvisation', barre: 'Barre chords', harmony: 'Harmony', self: 'Independent practice',
} as const
export type SkillId = keyof typeof SKILLS

export interface Mistake { sign: string; cause: string; check: string; fix: string; ex: string }
interface Playable {
  id: string; title: string; skills: SkillId[]; level: 1 | 2 | 3 | 4 | 5
  tab: string; meter?: [number, number]; pos?: number; tone?: Tone
  /** Starting tempo and target tempo, quarter-note beats per minute. */
  bpm: [number, number]
}
export interface Exercise extends Omit<Playable, 'tab'> {
  why: string; steps: string[]; done: string; minutes: number
  /** Without tab this is a guided physical exercise; with `chords` it opens the change trainer. */
  tab?: string; chords?: string[]
  phase: number; vary?: string; hard?: string
}
export interface Piece extends Playable {
  kind: 'riff' | 'study' | 'song'; genre: string; about: string; goal: string; hard: string; phase: number
  sections: [name: string, from: number, to: number][]
  /** Accompaniment written for this piece: `style: chord | chord chord | …`, one entry per bar. */
  band: string
}
export type Demo =
  | { kind: 'anatomy' | 'amp' | 'posture' | 'pick' | 'press' | 'tuning' | 'tuner' | 'metronome' | 'tones' | 'bend' | 'vibrato' | 'circle' | 'triad' | 'thumb' | 'recorder' | 'planner' }
  | { kind: 'chords'; names: string[] }
  | { kind: 'scale'; root: string; scale: string; from: number; to: number; degrees?: boolean }
  | { kind: 'notes'; pcs?: string[]; from: number; to: number; strings?: number[] }
  | { kind: 'tab'; tab: string; bpm: number; pos?: number; caption: string; meter?: [number, number]; tone?: Tone }
export interface Lesson {
  id: string; title: string; min: number; level: 1 | 2 | 3 | 4 | 5; skills: SkillId[]; gear?: string
  goals: string[]; what: string; why: string; demo: Demo[]; steps: string[]; expect: string
  mistakes: Mistake[]; ex: string[]; piece?: string; apply: string
  violin?: string; theory?: string; choice?: string; checks: string[]
}
export interface Module { id: string; title: string; lessons: Lesson[] }
export interface Phase { id: string; n: number; title: string; goal: string; weeks: string; modules: Module[]; milestone: { title: string; tasks: { text: string; ex?: string; piece?: string }[] } }

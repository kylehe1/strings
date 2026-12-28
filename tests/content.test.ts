import { describe, expect, it } from 'vitest'
import { EXERCISES, LESSONS, PHASES, PIECES, exerciseById, lessonById, pieceById } from '../src/content/all'
import { GUIDES } from '../src/content/clinic'
import { JAMS } from '../src/content/jams'
import { PATHS } from '../src/content/paths'
import { TOPICS } from '../src/content/theory'
import { parseBars, STYLES } from '../src/lib/band'
import { chord, openVoicings, SHAPES } from '../src/lib/chords'
import { EAR, earById } from '../src/lib/ear'
import { parseTab, problems, sounding } from '../src/lib/music'
import { TEMPLATES } from '../src/lib/planner'
import { pcOf, scaleById, SCALES } from '../src/lib/theory'

describe('music', () => {
  for (const p of [...PIECES, ...EXERCISES]) if (p.tab) it(p.title, () => {
    const s = parseTab(p.tab!, p.meter, p.pos)
    expect(problems(s)).toEqual([])
    if ('sections' in p) for (const [, a, b] of p.sections) { expect(a).toBeLessThanOrEqual(b); expect(b).toBeLessThanOrEqual(s.bars) }
    if ('band' in p) { const [style, bars] = p.band.split(': '); expect(STYLES[style]).toBeTruthy(); for (const c of parseBars(bars, s.barLen)) expect(c.chord).toBeTruthy() }
    expect(p.bpm[0]).toBeLessThanOrEqual(p.bpm[1])
  })
})
describe('lessons', () => {
  for (const l of LESSONS) it(l.title, () => {
    for (const e of [...l.ex, ...l.mistakes.map((m) => m.ex)]) expect(exerciseById.has(e), e).toBe(true)
    if (l.piece) expect(pieceById.has(l.piece), l.piece).toBe(true)
    for (const list of [l.goals, l.demo, l.steps, l.ex, l.checks, l.mistakes]) expect(list.length).toBeGreaterThan(0)
    expect(l.steps.length).toBeGreaterThanOrEqual(3)
    for (const d of l.demo) {
      if (d.kind === 'chords') d.names.forEach((n) => chord(n))
      if (d.kind === 'scale') { scaleById(d.scale); pcOf(d.root) }
      if (d.kind === 'notes') d.pcs?.forEach(pcOf)
      if (d.kind === 'tab') expect(problems(parseTab(d.tab, d.meter, d.pos))).toEqual([])
    }
  })
})
it('has unique ids and valid references everywhere', () => {
  for (const ids of [LESSONS, EXERCISES, PIECES, JAMS, GUIDES, PATHS, TOPICS, EAR].map((x) => x.map((y) => y.id))) expect(new Set(ids).size).toBe(ids.length)
  for (const p of PHASES) for (const t of p.milestone.tasks) expect((t.ex && exerciseById.has(t.ex)) || (t.piece && pieceById.has(t.piece)), t.text).toBe(true)
  for (const e of EXERCISES) e.chords?.forEach((c) => chord(c))
  for (const g of GUIDES) { g.ex.forEach((e) => expect(exerciseById.has(e), `${g.id} ${e}`).toBe(true)); g.lessons.forEach((l) => expect(lessonById.has(l), `${g.id} ${l}`).toBe(true)) }
  const known: Record<string, (id: string) => boolean> = { learn: (id) => lessonById.has(id), repertoire: (id) => pieceById.has(id), jam: (id) => JAMS.some((j) => j.id === id), ear: (id) => earById.has(id), practice: (id) => exerciseById.has(id), theory: (id) => TOPICS.some((t) => t.id === id) }
  for (const p of PATHS) for (const s of p.steps) { const [, a, b, c] = s.href.split(/[/#]/); const id = c ?? b; if (id && known[a]) expect(known[a](id), `${p.id} ${s.href}`).toBe(true) }
})
it('uses every exercise in at least one lesson', () => {
  const used = new Set(LESSONS.flatMap((l) => [...l.ex, ...l.mistakes.map((m) => m.ex)]))
  expect(EXERCISES.filter((e) => !used.has(e.id)).map((e) => e.id)).toEqual([])
})
it('meets the promised minimums', () => {
  const n = { phases: PHASES.length, modules: PHASES.flatMap((p) => p.modules).length, lessons: LESSONS.length, exercises: EXERCISES.length, voicings: openVoicings.length + SHAPES.length, scales: SCALES.length, riffs: PIECES.filter((p) => p.kind === 'riff').length, studies: PIECES.filter((p) => p.kind === 'study').length, jams: JAMS.length, ear: EAR.length, guides: GUIDES.length, templates: Object.keys(TEMPLATES).length }
  const min = { phases: 9, modules: 35, lessons: 90, exercises: 120, voicings: 75, scales: 12, riffs: 25, studies: 15, jams: 15, ear: 12, guides: 25, templates: 15 }
  for (const k of Object.keys(min) as (keyof typeof min)[]) expect(n[k], k).toBeGreaterThanOrEqual(min[k])
})
it('writes the pitches that lessons talk about', () => {
  const pcs = (id: string) => parseTab(exerciseById.get(id)!.tab!, exerciseById.get(id)!.meter, exerciseById.get(id)!.pos).events.flatMap((e) => e.notes.filter((n) => !n.dead).map((n) => sounding(n, e) % 12))
  const inScale = (id: string, root: string, sc: string, extra: number[] = []) => { const ok = new Set([...scaleById(sc).formula.map((d) => (pcOf(root) + [0, 2, 4, 5, 7, 9, 11][+d.replace(/\D/g, '') - 1] + (d[0] === 'b' ? 11 : d[0] === '#' ? 1 : 0)) % 12), ...extra]); expect(pcs(id).filter((p) => !ok.has(p)), id).toEqual([]) }
  for (const id of ['5-box-one', '5-roots', '5-threes', '5-fours', '5-link', '5-motif']) inScale(id, 'A', 'minor-pent')
  inScale('5-major-pent', 'A', 'major-pent'); inScale('5-blue-note', 'A', 'blues'); inScale('5-minor-scale', 'A', 'minor')
  for (const id of ['5-major-scale', '5-thirds', '7-three-per']) inScale(id, 'G', 'major')
  expect(new Set(pcs('4-one-note'))).toEqual(new Set([0]))
  expect(new Set(pcs('6-triads'))).toEqual(new Set([0, 4, 7]))
})

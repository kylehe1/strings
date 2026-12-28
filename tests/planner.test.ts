import { describe, expect, it } from 'vitest'
import { JAMS } from '../src/content/jams'
import { PIECES } from '../src/content/pieces'
import { LESSONS } from '../src/content/all'
import { STYLES, parseBars } from '../src/lib/band'
import { parseTab } from '../src/lib/music'
import { TEMPLATES, allot, hardChanges, makePlan } from '../src/lib/planner'
import { adviseTempo, readSkill } from '../src/lib/skills'
import { type Data, type Log, blank, csv, migrate, nextCard, pickCard, safeLink } from '../src/store'

const DAY = 86400000, T = 1.8e12
const log = (o: Partial<Log>): Log => ({ id: String(Math.random()), t: T, kind: 'exercise', ref: '1-alt', sec: 60, src: 'self', ...o })
const with_ = (o: Partial<Data>): Data => ({ ...blank(), ...o })

describe('planner', () => {
  it('fills exactly the time asked for, for any length and history', () => {
    for (const done of [0, 5, 20, LESSONS.length]) for (const m of [5, 7, 10, 15, 20, 30, 45, 60, 90, 120]) for (let seed = 0; seed < 8; seed++) {
      const d = with_({ lessons: Object.fromEntries(LESSONS.slice(0, done).map((l) => [l.id, { state: 'done' as const, t: T }])) })
      const p = makePlan(d, m, seed, undefined, T)
      expect(p.items.reduce((a, i) => a + i.min, 0)).toBe(m)
      expect(p.items.every((i) => i.min >= 1 && i.title && i.why)).toBe(true)
      const refs = p.items.filter((i) => ['exercise', 'piece'].includes(i.kind)).map((i) => i.ref)
      expect(new Set(refs).size).toBe(refs.length)
    }
  })
  it('runs every template', () => { expect(TEMPLATES.length).toBeGreaterThanOrEqual(15); for (const t of TEMPLATES) expect(makePlan(blank(), t.min, 0, t.id, T).items.length).toBeGreaterThan(2) })
  it('never sends sore hands to fretting drills', () => {
    const p = makePlan(with_({ sore: T - DAY / 2 }), 30, 1, undefined, T)
    expect(p.template).toBe('gentle'); expect(p.items.flatMap((i) => i.skills)).not.toContain('independence')
  })
  it('gives a shorter-form welcome after a week away', () => expect(makePlan(with_({ sessions: [{ id: 'a', t: T - 9 * DAY, sec: 900, title: '', items: [] }] }), 20, 1, undefined, T).template).toBe('return'))
  it('splits minutes exactly', () => { expect(allot([1, 1, 1], 10).reduce((a, b) => a + b)).toBe(10); expect(allot([9, 1, 1, 1], 5)).toEqual([2, 1, 1, 1]) })
  it('ranks slow chord changes first', () => expect(hardChanges([log({ kind: 'changes', ref: 'Em>Am', perMin: 40 }), log({ kind: 'changes', ref: 'C>G', perMin: 18 }), log({ kind: 'changes', ref: 'C>G', perMin: 22 })])[0]).toEqual({ pair: 'C>G', perMin: 22, runs: 2 }))
})
describe('skills', () => {
  it('does not call a finished lesson mastery', () => expect(readSkill([], true, T).state).toBe('Introduced'))
  it('needs good results on different days', () => {
    const same = [0, 1, 2, 3].map(() => log({ rating: 5 }))
    expect(readSkill(same, true, T).state).toBe('Developing')
    const spread = [6, 4, 2, 0].map((d) => log({ rating: 5, t: T - d * DAY }))
    expect(readSkill(spread, true, T).state).toBe('Comfortable')
    expect(readSkill(spread, true, T + 40 * DAY).state).toBe('Needs review')
  })
  it('steps tempo up after two good runs and down after a bad one', () => {
    expect(adviseTempo([], [60, 100]).bpm).toBe(60)
    expect(adviseTempo([log({ bpm: 60, rating: 5 })], [60, 100]).bpm).toBe(60)
    expect(adviseTempo([log({ bpm: 60, rating: 5 }), log({ bpm: 60, rating: 4 })], [60, 100]).bpm).toBe(64)
    expect(adviseTempo([log({ bpm: 80, rating: 1 })], [60, 100]).bpm).toBe(68)
  })
  it('spaces cards out and brings misses back', () => {
    const a = nextCard(undefined, true, T), b = nextCard(a, true, a.due)
    expect(b.due - a.due).toBeGreaterThan(a.due - T); expect(nextCard(b, false, T).due).toBe(T)
    expect(pickCard(['x', 'y'], {}, 'x', T)).toBe('y')
  })
})
describe('data', () => {
  it('fills gaps in an older save and keeps its contents', () => {
    const d = migrate({ v: 1, profile: { onboarded: true, name: 'K' }, log: [log({})], extra: 1 })
    expect(d.profile.frets).toBe(22); expect(d.log).toHaveLength(1); expect(d.settings.a4).toBe(440)
  })
  it('refuses files that are not backups', () => {
    for (const bad of [null, [], {}, { v: 1 }, { v: 99, profile: {} }, { v: 1, profile: {}, log: {} }, { v: 1, profile: {}, log: [{}] }]) expect(() => migrate(bad)).toThrow()
  })
  it('round-trips through JSON', () => expect(migrate(JSON.parse(JSON.stringify(blank())))).toEqual(blank()))
  it('only keeps web links', () => { expect(safeLink('javascript:alert(1)')).toBe(''); expect(safeLink('https://example.com/a')).toBe('https://example.com/a') })
  it('escapes CSV', () => expect(csv([['a"b', '=1+1', -3]])).toBe('"a""b","\'=1+1","-3"'))
})
describe('band', () => {
  it('has real styles and chords in every jam', () => { expect(JAMS.length).toBeGreaterThanOrEqual(15); for (const j of JAMS) { expect(STYLES[j.style], j.id).toBeTruthy(); parseBars(j.bars, (j.meter[0] * 4) / j.meter[1]) } })
  it('has grids that fill their bar', () => { for (const [k, s] of Object.entries(STYLES)) for (const g of [...Object.values(s.drums), s.bass, s.gtr, s.ep, s.piano]) if (g) expect(g.length, k).toBe(s.steps * (s.beats ?? 4)) })
  it('accompanies every piece for its full length', () => {
    for (const p of PIECES) { const [style, bars] = p.band.split(': '); const s = parseTab(p.tab, p.meter, p.pos); expect(STYLES[style], p.id).toBeTruthy(); expect(parseBars(bars, s.barLen).reduce((a, x) => a + x.dur, 0), p.id).toBeCloseTo(s.beats, 6) }
  })
})

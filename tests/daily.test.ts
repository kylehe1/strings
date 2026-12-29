import { describe, expect, it } from 'vitest'
import { EXERCISES, LESSONS, exerciseById, lessonById } from '../src/content/all'
import { DAILY, PROGRESSIONS, canPlay, lessonPages } from '../src/content/daily'
import { chord } from '../src/lib/chords'
import { heldShapes, isChordal, parseTab, problems } from '../src/lib/music'
import { currentLesson, dailyPlan, flat, makePlan } from '../src/lib/planner'
import { credit, discard, doneToday, endSession, nextPage, prevPage } from '../src/lib/session'
import { type Data, type Log, blank, migrate } from '../src/store'

const T = 1.8e12, DAY = 86400000
const start = (d: Data = blank(), t = T): Data => ({ ...d, active: { plan: dailyPlan(d, t), index: 0, elapsed: 0, itemElapsed: 0, startedAt: t } })
const run = (d: Data, f: (d: Data) => Partial<Data>): Data => ({ ...d, ...f(d) })
const playThrough = (d: Data, sec: number, t = T) => { d = start(d, t); const n = d.active!.plan.items.length; d = { ...d, active: { ...d.active!, elapsed: sec } }; for (let i = 0; i < n; i++) d = run(d, (x) => nextPage(x, {}, t)); return d }

describe('daily path', () => {
  it('opens on the five pages of the first chord lesson, for new and existing profiles', () => {
    const titles = ['Em shape', 'Am shape', 'Em to Am and back', 'Em and Am in time', 'Em – Am – Em – Am']
    expect(dailyPlan(blank(), T).items.map((i) => i.title)).toEqual(titles)
    const old = { ...blank(), firstDone: true, lessons: { anatomy: { state: 'done' as const, t: T }, seated: { state: 'started' as const, t: T, step: 3 } } }
    expect(dailyPlan(old, T).items.map((i) => i.title)).toEqual(titles)
  })
  it('never plans holding, sitting or gear', () => {
    const banned = new Set(EXERCISES.filter((e) => e.skills.includes('posture') || e.skills.includes('setup')).map((e) => e.id))
    expect(DAILY.every((l) => l.phase.n > 0)).toBe(true)
    for (let n = 0; n <= DAILY.length; n++) {
      const d = { ...blank(), lessons: Object.fromEntries(DAILY.slice(0, n).map((l) => [l.id, { state: 'done' as const, t: T }])) }
      if (n < 32) for (const i of dailyPlan(d, T).items) expect(banned.has(i.ref), i.ref).toBe(false)
    }
    for (let seed = 0; seed < 20; seed++) for (const m of [10, 20, 30, 60]) for (const i of makePlan(blank(), m, seed, undefined, T).items) expect(banned.has(i.ref) || i.ref === 'seated', i.ref).toBe(false)
  })
  it('gives every day something different to play, with a familiar page to begin', () => {
    let d = blank(), before = ''
    for (let i = 0; i < DAILY.length + 5; i++) {
      const p = dailyPlan(d, T + i * DAY), now = p.items.map((x) => x.ref).join()
      expect(p.items.length, p.title).toBeGreaterThan(1); expect(now).not.toBe(before); expect(p.items.every(canPlay)).toBe(true)
      expect(new Set(p.items.map((x) => x.id)).size).toBe(p.items.length)
      before = now; d = playThrough(d, 60, T + i * DAY)
    }
    expect(currentLesson(d)).toBeUndefined()
  })
  it('brings back what was tricky, once', () => {
    let d = start(); d = run(d, (x) => nextPage(x, {}, T)); d = run(d, (x) => nextPage(x, {}, T)); d = run(d, (x) => nextPage(x, { rating: 2 }, T)); d = run(d, (x) => nextPage(x, {}, T)); d = run(d, (x) => nextPage(x, {}, T))
    expect(dailyPlan(d, T + DAY).items[0]).toMatchObject({ ref: 'Em>Am', title: 'Again: Em to Am and back' })
    expect(dailyPlan(playThrough(d, 60, T + DAY), T + 2 * DAY).items[0].ref).not.toBe('Em>Am')
  })
  it('has playable tab on every page', () => {
    for (const l of LESSONS) { const p = lessonPages(l); expect(p.length, l.id).toBeGreaterThan(0); for (const i of p) if (i.page) expect(problems(parseTab(i.page.tab)), `${l.id} ${i.title}`).toEqual([]) }
    for (const p of PROGRESSIONS) p.forEach(chord)
  })
  it('flattens a lesson inside a session and keeps the place', () => {
    const p = makePlan(blank(), 30, 0, 'lesson-first', T), k = p.items.findIndex((i) => i.kind === 'lesson'), f = flat(p, k + 1)
    expect(f.plan.items.some((i) => i.kind === 'lesson')).toBe(false); expect(f.plan.items[f.index].id).toBe(p.items[k + 1].id)
  })
})
describe('finishing', () => {
  it('counts a day of 0, 10 or 59 seconds exactly once', () => {
    for (const sec of [0, 10, 59]) {
      const d = playThrough(blank(), sec)
      expect(d.active).toBeNull(); expect(d.sessions).toHaveLength(1); expect(d.sessions[0]).toMatchObject({ sec, daily: true }); expect(d.sessions[0].partial).toBeUndefined()
      expect(doneToday(d, T)).toBeTruthy(); expect(doneToday(d, T + DAY)).toBeUndefined(); expect(d.lessons['em-am'].state).toBe('done'); expect(d.log).toHaveLength(5)
      expect(run(d, (x) => nextPage(x, {}, T))).toEqual(d)
    }
  })
  it('moves one page at a time and credits a page once, even after going back', () => {
    let d = start(); d = run(d, (x) => nextPage(x, {}, T)); expect(d.active!.index).toBe(1)
    d = run(d, prevPage); d = run(d, prevPage); expect(d.active!.index).toBe(0)
    d = run(d, (x) => nextPage(x, { rating: 4 }, T)); expect(d.log).toHaveLength(1); expect(d.log[0].rating).toBe(4)
  })
  it('resumes the same task and sequence after a reload or a night', () => {
    const d = run(start(), (x) => nextPage(x, {}, T)), again = migrate(JSON.parse(JSON.stringify(d)))
    expect(again.active).toEqual(d.active); expect(doneToday(again, T)).toBeUndefined()
  })
  it('keeps unfinished practice apart from a finished day, and discard apart from both', () => {
    const d = run(start(), (x) => nextPage(x, {}, T)), kept = run(d, (x) => endSession(x, true, T))
    expect(kept.sessions[0]).toMatchObject({ partial: true, items: ['Em shape'] }); expect(doneToday(kept, T)).toBeUndefined(); expect(kept.lessons['em-am']).toBeUndefined()
    const gone = run(d, discard); expect(gone.sessions).toHaveLength(0); expect(gone.log).toHaveLength(0); expect(gone.active).toBeNull()
  })
  it('does not award mastery for finishing', () => { const l: Log[] = credit([], 'a', dailyPlan(blank(), T).items[0], 5, {}, T); expect(l[0].rating).toBeUndefined(); expect(l[0].acc).toBeUndefined() })
  it('retires a half-finished old first session without losing its time', () => {
    const d = migrate({ ...blank(), active: { plan: { id: 'first', template: 'first', title: 'Your first session', objective: '', minutes: 30, items: [{ id: 'f-hold', kind: 'first', ref: 'f-hold', title: 'Get comfortable', min: 3, why: '', skills: [] }] }, index: 0, elapsed: 90, itemElapsed: 90, startedAt: T } })
    expect(d.active).toBeNull(); expect(d.sessions[0]).toMatchObject({ sec: 90, partial: true })
  })
})
describe('held shapes', () => {
  const names = (tab: string, pos?: number) => heldShapes(parseTab(tab, undefined, pos)).map((v) => v?.name)
  it('keeps the whole chord up while part of it is struck', () => {
    const s = parseTab(exerciseById.get('2-top-bottom')!.tab!), h = heldShapes(s)
    expect(h.map((v) => v!.name)).toEqual([...Array(12).fill('Em'), ...Array(12).fill('Am')])
    const strings = (i: number) => s.events[i].notes.map((n) => n.s).sort((a, b) => b - a).join('')
    expect([0, 1, 2, 12, 13, 14].map(strings)).toEqual(['654', '321', '321', '543', '321', '321'])
    expect(s.events.slice(0, 6).map((e) => e.pick).join('')).toBe('dduddu'); expect(s.events.every((e) => e.shape)).toBe(true)
  })
  it('reads shapes written note by note, but not single-note lines', () => {
    expect(names('6.1f1+5.3f3+4.3f4+3.2f2+2.1f1+1.1f1:1')).toEqual(['F']); expect(names('6.5f1+5.7f3:1')).toEqual(['A5'])
    expect(isChordal(parseTab('3.5:4 3.7 3.8 3.7'))).toBe(false)
    for (const id of ['2-inspect', '2-waltz', '2-arpeggio', '2-last-and', '2-push', '3-power-two']) expect(isChordal(parseTab(exerciseById.get(id)!.tab!, exerciseById.get(id)!.meter)), id).toBe(true)
  })
  it('names the movements the diagrams show', () => {
    const at = (n: string, f: number) => { const v = chord(n), i = v.fingers.indexOf(f); return [i + 1, v.frets[i]] }
    expect([at('A', 3), at('D', 3)]).toEqual([[2, 2], [2, 3]]); expect([at('D', 1), at('E', 1)]).toEqual([[3, 2], [3, 1]]); expect([at('G', 3), at('C', 3)]).toEqual([[1, 3], [5, 3]])
    expect([at('Dm', 2), at('F', 2)]).toEqual([[3, 2], [3, 2]]); expect([at('C', 1), at('C', 2)]).toEqual([at('Am', 1), at('Am', 2)]); expect([at('Em', 2), at('Em', 3), at('C', 2), at('C', 3)]).toEqual([[5, 2], [4, 2], [4, 2], [5, 3]])
  })
  it('covers every daily lesson id', () => expect(DAILY.every((l) => lessonById.has(l.id))).toBe(true))
})

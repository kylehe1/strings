import type { Active, Data, Kind, Log, Session } from '../store'
import type { Item } from './planner'

/** What a page learned about your playing. Everything is optional: finishing a page never depends on it. */
export interface Result { bpm?: number; acc?: number; devMs?: number; n?: number; unit?: string; src?: Log['src']; rating?: number }
const KIND: Partial<Record<Item['kind'], Kind>> = { play: 'changes', exercise: 'exercise', piece: 'piece' }

/** Credits a finished page once. Coming back to it adds the time and any newer result to the same entry. */
export const credit = (log: Log[], id: string, item: Item, sec: number, r: Result, t: number): Log[] => {
  const kind = KIND[item.kind]
  if (!kind) return log
  const old = log.find((l) => l.id === id), known = Object.fromEntries(Object.entries(r).filter(([, v]) => v !== undefined))
  const next: Log = { src: 'self', ...old, ...known, id, t, kind, ref: item.ref, sec: Math.round((old?.sec ?? 0) + sec) }
  return old ? log.map((l) => (l === old ? next : l)) : [...log, next]
}
export const sessionId = (a: Active) => `s${a.startedAt}`

/** Ends the running session. `partial` keeps the time without calling the day finished. No minimum length. */
export const endSession = (d: Data, partial: boolean, t = Date.now()): Partial<Data> => {
  const a = d.active
  if (!a) return {}
  const id = sessionId(a), lesson = a.plan.lesson, items = a.plan.items.slice(0, partial ? a.index : undefined).map((i) => i.title)
  const s: Session = { id, t, sec: Math.round(a.elapsed), title: a.plan.title, items, ...(a.plan.template === 'daily' && { daily: true }), ...(partial && { partial: true }) }
  return {
    active: null, sessions: d.sessions.some((x) => x.id === id) ? d.sessions : [...d.sessions, s],
    ...(lesson && !partial && d.lessons[lesson]?.state !== 'done' && { lessons: { ...d.lessons, [lesson]: { ...d.lessons[lesson], state: 'done' as const, t } } }),
  }
}
/** Finishes the page you are on: credit it, then open the next one or end the session. */
export const nextPage = (d: Data, r: Result = {}, t = Date.now()): Partial<Data> => {
  const a = d.active
  if (!a) return {}
  const item = a.plan.items[a.index], log = credit(d.log, `${sessionId(a)}-${item.id}`, item, a.itemElapsed, r, t)
  if (a.index + 1 >= a.plan.items.length) return { log, ...endSession({ ...d, log }, false, t) }
  return { log, active: { ...a, index: a.index + 1, itemElapsed: 0 } }
}
export const prevPage = (d: Data): Partial<Data> => (d.active && d.active.index > 0 ? { active: { ...d.active, index: d.active.index - 1, itemElapsed: 0 } } : {})
/** Throws the session away, including the pages it had credited. */
export const discard = (d: Data): Partial<Data> => (d.active ? { active: null, log: d.log.filter((l) => !l.id.startsWith(`${sessionId(d.active!)}-`)) } : {})
/** The finished daily lesson of this calendar day, if there is one. */
export const doneToday = (d: Pick<Data, 'sessions'>, t = Date.now()) => d.sessions.findLast((s) => s.daily && !s.partial && new Date(s.t).toDateString() === new Date(t).toDateString())

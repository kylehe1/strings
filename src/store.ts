import { openDB, type IDBPDatabase } from 'idb'
import { create } from 'zustand'
import { setLevels, setReference } from './lib/audio'
import type { Plan } from './lib/planner'
import { endSession } from './lib/session'

export const VERSION = 1
export type Kind = 'exercise' | 'lesson' | 'piece' | 'changes' | 'ear' | 'fretboard' | 'scale' | 'jam' | 'free' | 'setup'
/** One finished attempt. `acc` exists only when something was measured or scored; ratings are your own. `devMs` is timing error, `ms` is average answer time. */
export interface Log { id: string; t: number; kind: Kind; ref: string; sec: number; bpm?: number; unit?: string; rating?: number; acc?: number; devMs?: number; ms?: number; perMin?: number; n?: number; src: 'mic' | 'quiz' | 'self'; skipped?: boolean }
export interface Session { id: string; t: number; sec: number; title: string; items: string[]; daily?: boolean; /** Stopped early and kept. */ partial?: boolean }
export interface Entry { id: string; t: number; session?: string; practised: string; improved: string; difficult: string; enjoyed: string; next: string; comfort: number; motivation: number; notes: string; questions: string; goals: string }
export interface Card { due: number; days: number; right: number; wrong: number }
export type Stage = 'want' | 'learning' | 'slow' | 'tempo' | 'ready' | 'review' | 'archived'
export interface MyPiece { id: string; title: string; artist: string; link: string; notes: string; tab: string; meter: [number, number]; bpm: number; target: number; sections: string; hard: string; stage: Stage; t: number; file?: string }
export interface Rec { id: string; t: number; name: string; blob: Blob; sec: number; ref: string; notes: string; peaks: number[] }
export interface Profile {
  onboarded: boolean; name: string; hand: 'right' | 'left'; guitar: string; frets: number; amp: string; genres: string[]; inspire: string; dream: string
  minutes: number; days: number; style: 'structured' | 'flexible'; mic: boolean; theory: boolean; notation: 'tab' | 'staff' | 'both'
  reading: 'fluent' | 'rusty'; knows: string[]
}
export interface Settings {
  master: number; guitar: number; click: number; backing: number; a4: number; gate: number; headphones: boolean; latencyMs: number
  input: string; output: string; clickSound: 'click' | 'wood' | 'soft'; realistic: boolean; wake: boolean; auto: boolean; textSize: number; calm: boolean; lastBackup: number; backupNudge: boolean
}
export interface Active { plan: Plan; index: number; elapsed: number; itemElapsed: number; startedAt: number }
export interface Data {
  v: number; profile: Profile; settings: Settings; log: Log[]; sessions: Session[]; journal: Entry[]
  lessons: Record<string, { state: 'started' | 'done'; t: number; rating?: number; step?: number; page?: number }>
  tasks: Record<string, number>; cards: Record<string, Card>; stages: Record<string, Stage>; mine: MyPiece[]; marks: Record<string, number>
  routines: { id: string; name: string; items: Plan['items'] }[]; active: Active | null; liked: string[]; sore: number; firstDone: boolean; ear: Record<string, number>
}

export const blank = (): Data => ({
  v: VERSION,
  profile: { onboarded: false, name: '', hand: 'right', guitar: '', frets: 22, amp: '', genres: [], inspire: '', dream: '', minutes: 30, days: 4, style: 'structured', mic: true, theory: true, notation: 'tab', reading: 'fluent', knows: [] },
  settings: { master: 0.8, guitar: 0.9, click: 0.7, backing: 0.7, a4: 440, gate: 0.006, headphones: false, latencyMs: 0, input: '', output: '', clickSound: 'click', realistic: false, wake: true, auto: false, textSize: 1, calm: false, lastBackup: 0, backupNudge: true },
  log: [], sessions: [], journal: [], lessons: {}, tasks: {}, cards: {}, stages: {}, mine: [], marks: {}, routines: [], active: null, liked: [], sore: 0, firstDone: false, ear: {},
})

/** Brings any earlier save up to date by filling gaps. Never drops what it does not recognise. Throws on files that are not Strings data. */
export const migrate = (raw: unknown): Data => {
  const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)
  if (!isObj(raw) || typeof raw.v !== 'number' || !isObj(raw.profile)) throw new Error('This file is not a Strings backup.')
  if (raw.v > VERSION) throw new Error('This backup comes from a newer version of Strings. Reload the page to update, then import again.')
  const base = blank()
  const out: Record<string, unknown> = { ...base, ...raw, v: VERSION }
  for (const [k, def] of Object.entries(base)) {
    const got = raw[k]
    if (Array.isArray(def)) { if (got !== undefined && !Array.isArray(got)) throw new Error(`The backup is damaged (${k}).`) }
    else if (isObj(def)) { if (got !== undefined && !isObj(got)) throw new Error(`The backup is damaged (${k}).`); out[k] = { ...def, ...(got as object | undefined) } }
    else if (def !== null && got !== undefined && typeof got !== typeof def) throw new Error(`The backup is damaged (${k}).`)
  }
  const d = out as unknown as Data
  const dated = [...d.log, ...d.sessions, ...d.journal]
  if (dated.some((x) => !isObj(x) || typeof x.t !== 'number' || typeof x.id !== 'string') || d.log.some((l) => typeof l.sec !== 'number' || typeof l.ref !== 'string')) throw new Error('The backup is damaged (history).')
  // The old first session taught sitting and holding. Its time is kept; the daily lesson replaces it.
  if (d.active?.plan?.id === 'first') Object.assign(d, endSession(d, true))
  // A backup opens files and links, so only web addresses survive import.
  d.mine = d.mine.map((m) => ({ ...m, link: safeLink(m.link) }))
  return d
}
export const safeLink = (s: string) => { try { const u = new URL(s); return /^https?:$/.test(u.protocol) ? u.href : '' } catch { return '' } }

let dbp: Promise<IDBPDatabase> | null = null
const db = () => (dbp ??= openDB('strings', 1, { upgrade: (d) => { d.createObjectStore('state'); d.createObjectStore('recordings', { keyPath: 'id' }); d.createObjectStore('files') } }))
const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('strings')

interface UI { ready: boolean; saveError: string; loadError: string }
export const useStore = create<Data & UI>(() => ({ ...blank(), ready: false, saveError: '', loadError: '' }))
export const get = useStore.getState
const dataOf = ({ ready: _r, saveError: _s, loadError: _l, ...d }: Data & UI): Data => d

let timer: ReturnType<typeof setTimeout> | undefined
let dirty = false, saved = 0
const flush = async () => {
  if (!dirty) return
  dirty = false; saved = Date.now()
  clearTimeout(timer)
  try {
    const tx = (await db()).transaction('state', 'readwrite'), put = tx.store.put(dataOf(get()), 'main')
    // An explicit commit survives the page closing; an open transaction would be dropped.
    tx.commit()
    await Promise.all([put, tx.done])
    channel?.postMessage('saved')
    if (get().saveError) useStore.setState({ saveError: '' })
  } catch (e) {
    dirty = true
    useStore.setState({ saveError: `Your progress is not being saved (${e instanceof Error ? e.message : 'storage error'}). Export a backup from Settings now.` })
  }
}
export const update = (f: (d: Data) => Partial<Data>) => {
  useStore.setState((s) => f(s))
  dirty = true
  clearTimeout(timer)
  // Save a lone change at once, so leaving the page straight after a click loses nothing; batch bursts such as typing.
  if (Date.now() - saved > 250) queueMicrotask(flush)
  else timer = setTimeout(flush, 250)
}
export const saveNow = flush

export const load = async () => {
  try {
    const raw = await (await db()).get('state', 'main')
    useStore.setState({ ...(raw ? migrate(raw) : blank()), ready: true })
  } catch (e) {
    // Keep the unreadable save untouched: nothing is written until the user chooses to.
    useStore.setState({ loadError: e instanceof Error ? e.message : 'Storage could not be opened.', ready: true })
  }
  applySettings(get().settings)
}
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => { if (document.hidden) void flush() })
  addEventListener('pagehide', () => void flush())
  // Another tab saved: take its version, so two open tabs do not overwrite each other.
  channel?.addEventListener('message', async () => { if (!dirty) { const raw = await (await db()).get('state', 'main'); if (raw && !dirty) useStore.setState(migrate(raw)) } })
}

export const uid = () => crypto.randomUUID()
const applySettings = (s: Settings) => {
  setLevels({ master: s.master, guitar: s.guitar, click: s.click, backing: s.backing })
  setReference(s.a4)
  document.documentElement.style.fontSize = `${16 * s.textSize}px`
  document.documentElement.classList.toggle('calm', s.calm)
}
export const setSettings = (p: Partial<Settings>) => { update((d) => ({ settings: { ...d.settings, ...p } })); applySettings(get().settings) }
export const setProfile = (p: Partial<Profile>) => update((d) => ({ profile: { ...d.profile, ...p } }))
export const addLog = (l: Omit<Log, 'id' | 't'>) => update((d) => ({ log: [...d.log, { ...l, id: uid(), t: Date.now(), sec: Math.round(l.sec) }] }))
export const mark = (id: string) => { if (!get().marks[id]) update((d) => ({ marks: { ...d.marks, [id]: Date.now() } })) }

/** Spaced repetition: right answers roughly double the gap, a miss brings the card back today. */
export const DAY = 86400000
export const nextCard = (c: Card | undefined, ok: boolean, t: number): Card => {
  const days = ok ? Math.min(120, c?.days ? c.days * 2.1 : 1) : 0
  return { days, due: t + days * DAY, right: (c?.right ?? 0) + +ok, wrong: (c?.wrong ?? 0) + +!ok }
}
export const answer = (id: string, ok: boolean) => update((d) => ({ cards: { ...d.cards, [id]: nextCard(d.cards[id], ok, Date.now()) } }))
/** Due and missed cards come up most, new ones next, well-known ones rarely. */
export const pickCard = (ids: string[], cards: Record<string, Card>, avoid?: string, t = Date.now()) => {
  const pool = ids.length > 1 ? ids.filter((i) => i !== avoid) : ids
  const w = pool.map((i) => { const c = cards[i]; return !c ? 2 : c.due <= t ? 4 + Math.min(4, c.wrong) : 0.4 })
  let r = Math.random() * w.reduce((a, b) => a + b, 0)
  return pool[Math.max(0, w.findIndex((x) => (r -= x) <= 0))]
}

export const recordings = {
  all: async () => ((await (await db()).getAll('recordings')) as Rec[]).sort((a, b) => b.t - a.t),
  put: async (r: Rec) => { await (await db()).put('recordings', r) },
  del: async (id: string) => { await (await db()).delete('recordings', id) },
}
export const files = {
  put: async (id: string, f: File) => { await (await db()).put('files', f, id) },
  get: async (id: string) => (await (await db()).get('files', id)) as File | undefined,
  del: async (id: string) => { await (await db()).delete('files', id) },
}
export const resetAll = async () => { const d = await db(); await Promise.all(['state', 'recordings', 'files'].map((s) => d.clear(s))); useStore.setState({ ...blank(), loadError: '' }); applySettings(get().settings) }
export const replaceData = (d: Data) => { useStore.setState({ ...d, loadError: '' }); dirty = true; applySettings(d.settings); return flush() }

export const download = (name: string, body: Blob | string, type = 'application/json') => {
  const url = URL.createObjectURL(typeof body === 'string' ? new Blob([body], { type }) : body)
  Object.assign(document.createElement('a'), { href: url, download: name }).click()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}
/** Quotes every cell, and defuses text a spreadsheet would run as a formula. */
export const csv = (rows: (string | number | undefined)[][]) => rows.map((r) => r.map((c) => { const s = String(c ?? ''); return `"${(typeof c === 'string' && /^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"` }).join(',')).join('\r\n')

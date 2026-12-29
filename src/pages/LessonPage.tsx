import { useMemo, useRef, useState } from 'react'
import { metro } from '../components/metro'
import { PageFlow } from '../components/PageFlow'
import { markRun, stageAfter } from '../components/Rate'
import { A } from '../components/ui'
import { LESSONS, exerciseById, lessonById, pieceById } from '../content/all'
import { lessonPages } from '../content/daily'
import { runsOf } from '../lib/planner'
import { credit, type Result } from '../lib/session'
import { adviseTempo } from '../lib/skills'
import { get, saveNow, update, useStore } from '../store'
import { Complete, markSession, useAwake } from './Session'

/** A lesson opened from the library: the same pages as the daily lesson, at your own pace. */
export default function LessonPage({ id }: { id: string }) {
  const l = lessonById.get(id)!, rec = useStore((s) => s.lessons[id]), wake = useStore((s) => s.settings.wake)
  const items = useMemo(() => lessonPages(l).map((i, k) => { const range = i.page?.bpm ?? exerciseById.get(i.ref)?.bpm ?? pieceById.get(i.ref)?.bpm; return { ...i, id: `${k}-${i.ref}`, bpm: range && adviseTempo(runsOf(get().log, i.ref), range).bpm } }), [l])
  const index = Math.min(rec?.page ?? 0, items.length - 1), since = useRef(performance.now()), [done, setDone] = useState<{ items: string[]; sec: number } | null>(null)
  useAwake(wake && !done)
  // One entry per lesson, page and day: reviewing a page twice today adds time, not credit.
  const today = new Date().toDateString(), sid = `l-${id}-${today}`
  const turn = (page: number) => { since.current = performance.now(); metro.stop(); update((d) => ({ lessons: { ...d.lessons, [id]: { ...(d.lessons[id] ?? { state: 'started', t: Date.now() }), page } } })) }
  const next = (r: Result) => {
    const it = items[index], sec = Math.min(900, (performance.now() - since.current) / 1000), end = index + 1 >= items.length
    update((d) => ({ log: credit(d.log, `${sid}-${it.id}`, it, sec, r, Date.now()) }))
    markRun(it.ref, r, r.rating)
    if (it.kind === 'piece' && r.rating) stageAfter(it.ref, r.rating)
    if (!end) { turn(index + 1); return void saveNow() }
    turn(0)
    const s = { id: sid, t: Date.now(), title: l.title, items: items.map((i) => i.title), sec: Math.round(get().log.filter((x) => x.id.startsWith(`${sid}-`)).reduce((a, x) => a + x.sec, 0)) }
    update((d) => ({ sessions: [...d.sessions.filter((x) => x.id !== sid), s], lessons: { ...d.lessons, [id]: { ...d.lessons[id], state: 'done', t: Date.now() } } }))
    markSession(); void saveNow(); setDone(s); scrollTo(0, 0)
  }
  const after = LESSONS[l.index + 1]
  if (done) return <Complete title="Lesson complete" s={done}>{after && <A className="btn main big" href={`/learn/${after.id}`}>Next lesson: {after.title}</A>}<A className="btn big" href="/learn">All lessons</A><A className="btn big" href="/">Home</A></Complete>
  return <PageFlow items={items} index={index} name={l.title} leave="/learn" session={sid} onNext={next} onBack={() => turn(index - 1)} finish="Finish lesson" />
}

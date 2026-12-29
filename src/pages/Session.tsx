import { Pause, Play } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { metro } from '../components/metro'
import { PageFlow } from '../components/PageFlow'
import { markRun, stageAfter } from '../components/Rate'
import { A, mins, mmss, toast, useKeys } from '../components/ui'
import { lessonGoal } from '../content/daily'
import { currentLesson, dailyPlan, flat } from '../lib/planner'
import { type Result, doneToday, endSession, nextPage, prevPage, sessionId } from '../lib/session'
import { go } from '../router'
import { get, mark, saveNow, uid, update, useStore, type Active, type Session as Saved } from '../store'

/** Starts a session. One already under way is kept as unfinished practice, never overwritten. */
export const begin = (plan: Active['plan']) => {
  update((d) => ({ ...(d.active && (d.active.index || d.active.elapsed) ? endSession(d, true) : {}), active: { plan: flat(plan).plan, index: 0, elapsed: 0, itemElapsed: 0, startedAt: Date.now() } }))
  go('/session')
}
export const beginDaily = () => begin(dailyPlan(get()))
export const useAwake = (on: boolean) => {
  useEffect(() => {
    if (!on || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | undefined, live = true
    const ask = () => { if (!document.hidden) navigator.wakeLock.request('screen').then((l) => { if (live) lock = l; else void l.release() }).catch(() => {}) }
    ask(); document.addEventListener('visibilitychange', ask)
    return () => { live = false; document.removeEventListener('visibilitychange', ask); void lock?.release() }
  }, [on])
}
export const markSession = () => { mark('session'); if (new Set(get().sessions.filter((s) => s.t > Date.now() - 7 * 86400000).map((s) => new Date(s.t).toDateString())).size >= 3) mark('week') }

export const Complete = ({ title, s, children }: { title: string; s: Pick<Saved, 'items' | 'sec'>; children: React.ReactNode }) => {
  const next = currentLesson(useStore())
  useKeys({ Escape: () => go('/') })
  useEffect(() => { document.title = `${title} · Strings` }, [title])
  return <div className="focus"><section className="fade" style={{ alignContent: 'center', maxWidth: '44rem' }}><h1>{title}</h1><p><strong className="amber">{mins(s.sec)}</strong> of practice{s.items.length > 0 && <>. You played {s.items.join(', ')}</>}.</p>{next && <p className="dim">Next: {lessonGoal(next)}</p>}<div className="row">{children}</div></section></div>
}
export default function Session() {
  const active = useStore((s) => s.active), sessions = useStore((s) => s.sessions), settings = useStore((s) => s.settings)
  const [paused, setPaused] = useState(false), last = useRef(performance.now())
  useAwake(settings.wake && !!active && !paused)
  /** Adds the time since the last tick. Only time with the page visible and unpaused counts. */
  const tick = () => { const t = performance.now(), dt = Math.min(5, (t - last.current) / 1000); last.current = t; if (!document.hidden && !paused) update((d) => (d.active ? { active: { ...d.active, elapsed: d.active.elapsed + dt, itemElapsed: d.active.itemElapsed + dt } } : {})) }
  useEffect(() => { if (!active || paused) return; last.current = performance.now(); const id = setInterval(tick, 1000); return () => clearInterval(id) }, [!!active, paused]) // eslint-disable-line
  // Sessions saved by an earlier version can hold a whole lesson as one step.
  useEffect(() => { update((d) => { if (!d.active?.plan.items.some((i) => i.kind === 'lesson')) return {}; const f = flat(d.active.plan, d.active.index); return { active: { ...d.active, plan: f.plan, index: f.index } } }) }, [])
  const item = active?.plan.items[active.index], daily = active?.plan.template === 'daily', left = item && active ? item.min * 60 - active.itemElapsed : 0
  const next = (r: Result) => {
    const a = get().active
    if (!a) return
    tick(); metro.stop()
    const it = a.plan.items[a.index]
    update((d) => nextPage(d, r))
    if (it.kind === 'exercise' || it.kind === 'piece' || it.kind === 'play') markRun(it.ref, r, r.rating)
    if (it.kind === 'piece' && r.rating) stageAfter(it.ref, r.rating)
    if (!get().active) { markSession(); scrollTo(0, 0) }
    void saveNow()
  }
  const skip = () => { const a = get().active; if (!a) return; const it = a.plan.items[a.index]; metro.stop(); update((d) => ({ ...(['exercise', 'piece'].includes(it.kind) && { log: [...d.log, { id: uid(), t: Date.now(), kind: it.kind as 'exercise', ref: it.ref, sec: 0, src: 'self', skipped: true }] }), ...(a.index + 1 < a.plan.items.length ? { active: { ...a, index: a.index + 1, itemElapsed: 0 } } : endSession(d, false)) })) }
  const stop = () => { tick(); metro.stop(); update((d) => endSession(d, true)); go('/'); toast('Saved. You can pick something new whenever you like.') }
  const timed = !!active && !daily, over = useRef(false)
  useEffect(() => { if (!item || !timed) return; if (left > 0) over.current = false; else if (!over.current) { over.current = true; if (settings.auto) next({}); else toast('Time for the next one, whenever you are ready.') } }, [left <= 0, item?.id]) // eslint-disable-line

  if (!active || !item) {
    const s = doneToday({ sessions }) ?? sessions.findLast((x) => !x.partial && new Date(x.t).toDateString() === new Date().toDateString())
    if (s) return <Complete title={s.daily ? 'Today’s lesson complete' : 'Session complete'} s={s}><button type="button" className="btn main big" onClick={beginDaily}><Play />Keep going</button><A className="btn big" href="/">Home</A></Complete>
    return <div className="focus"><section style={{ alignContent: 'center' }}><h1>Nothing running</h1><p className="dim">Start and your place is saved as you go.</p><div className="row"><button type="button" className="btn main big" onClick={beginDaily}><Play />Start today’s lesson</button><A className="btn big" href="/">Home</A></div></section></div>
  }
  return <PageFlow items={active.plan.items} index={active.index} name={active.plan.title} leave="/" session={sessionId(active)} onNext={next} onBack={() => { tick(); metro.stop(); update(prevPage); void saveNow() }} finish={daily ? 'Finish today’s lesson' : 'Finish session'}
    keys={{ Escape: () => go('/') }}
    tools={timed && <><time className="clock" role="timer" aria-label="Time left">{left >= 0 ? mmss(left) : `+${mmss(-left)}`}</time><button type="button" className="btn icon hide-s" aria-label={paused ? 'Resume timer' : 'Pause timer'} onClick={() => setPaused(!paused)}>{paused ? <Play /> : <Pause />}</button></>}
    foot={timed && <><button type="button" className="btn quiet" onClick={skip}>Skip</button><button type="button" className="btn quiet hide-s" onClick={stop}>Stop and save</button></>} />
}

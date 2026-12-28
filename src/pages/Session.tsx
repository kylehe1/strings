import { ChevronLeft, Maximize, Pause, Play, SkipForward } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Activity } from '../components/Activity'
import { metro, useMetro } from '../components/metro'
import { A, mmss, toast, useKeys } from '../components/ui'
import { currentLesson, makePlan } from '../lib/planner'
import { go } from '../router'
import { get, mark, uid, update, useStore, type Active } from '../store'
import { LessonBody } from './LessonPage'

export const begin = (plan: Active['plan']) => { update(() => ({ active: { plan, index: 0, elapsed: 0, itemElapsed: 0, startedAt: Date.now() } })); go('/session') }
const useAwake = (on: boolean) => {
  useEffect(() => {
    if (!on || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | undefined, live = true
    const ask = () => { if (!document.hidden) navigator.wakeLock.request('screen').then((l) => { if (live) lock = l; else void l.release() }).catch(() => {}) }
    ask(); document.addEventListener('visibilitychange', ask)
    return () => { live = false; document.removeEventListener('visibilitychange', ask); void lock?.release() }
  }, [on])
}
export default function Session() {
  const active = useStore((s) => s.active), settings = useStore((s) => s.settings), met = useMetro()
  const [paused, setPaused] = useState(false), [done, setDone] = useState<{ sec: number; items: string[]; id: string } | null>(null), sid = useRef(uid()), acc = useRef({ last: performance.now(), pending: 0 })
  useAwake(settings.wake && !!active && !paused)
  // Counts only time with the page open and unpaused, and saves every few seconds so a closed tab loses almost nothing.
  useEffect(() => {
    if (!active || paused) return
    acc.current.last = performance.now()
    const id = setInterval(() => { const t = performance.now(), dt = Math.min(5, (t - acc.current.last) / 1000); acc.current.last = t; if (!document.hidden) update((d) => (d.active ? { active: { ...d.active, elapsed: d.active.elapsed + dt, itemElapsed: d.active.itemElapsed + dt } } : {})) }, 1000)
    return () => clearInterval(id)
  }, [!!active, paused]) // eslint-disable-line
  const item = active?.plan.items[active.index], left = item && active ? item.min * 60 - active.itemElapsed : 0
  const move = (d: number, skipped = false) => {
    const a = get().active
    if (!a) return
    metro.stop()
    const it = a.plan.items[a.index]
    if (skipped && ['exercise', 'piece'].includes(it.kind)) update((s) => ({ log: [...s.log, { id: uid(), t: Date.now(), kind: it.kind as 'exercise', ref: it.ref, sec: 0, src: 'self', skipped: true }] }))
    const n = a.index + d
    if (n >= a.plan.items.length) { finish(); return }
    if (n < 0) return
    update(() => ({ active: { ...a, index: n, itemElapsed: 0 } })); scrollTo(0, 0)
  }
  const finish = () => {
    const a = get().active
    if (!a) return
    metro.stop()
    const items = a.plan.items.slice(0, a.index + 1).map((i) => i.title), sec = Math.round(a.elapsed)
    if (sec >= 60) { update((d) => ({ active: null, firstDone: d.firstDone || a.plan.id === 'first', sessions: [...d.sessions, { id: sid.current, t: Date.now(), sec, title: a.plan.title, items }] })); mark('session'); const days = new Set(get().sessions.filter((s) => s.t > Date.now() - 7 * 86400000).map((s) => new Date(s.t).toDateString())); if (days.size >= 3) mark('week') }
    else { update(() => ({ active: null })); toast('Under a minute, so nothing was logged.') }
    setDone({ sec, items, id: sid.current })
  }
  const auto = useRef(false)
  useEffect(() => { if (!item) return; if (left > 0) auto.current = false; else if (!auto.current) { auto.current = true; if (settings.auto) move(1); else toast('Time for the next one, whenever you are ready.', { label: 'Next', run: () => move(1) }) } }, [left <= 0, item?.id]) // eslint-disable-line
  useKeys({ ArrowRight: () => move(1), ArrowLeft: () => move(-1), Escape: () => go('/'), f: () => void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.()), m: metro.toggle })
  useEffect(() => { document.title = item ? `${item.title} · Strings` : 'Practice · Strings' }, [item])

  if (done) { const next = currentLesson(get()); return <div className="focus"><section className="fade" style={{ alignContent: 'center', maxWidth: '44rem' }}><p className="mono amber">{mmss(done.sec)} of practice</p><h1>{done.sec < 300 ? 'Short counts.' : 'Good session.'}</h1><p className="dim">You worked on {done.items.join(', ')}.</p>{next && <p>Next up: <A href={`/learn/${next.id}`}>{next.title}</A>. {next.what.split('. ')[0]}.</p>}<div className="row"><A className="btn main big" href="/">Done</A><A className="btn big" href="/journal">Journal</A><A className="btn big" href="/progress">Progress</A></div></section></div> }
  if (!active || !item) return <div className="focus"><section style={{ alignContent: 'center' }}><h1>No session running</h1><p className="dim">Start one and it will be saved as you go.</p><div className="row"><button type="button" className="btn main big" onClick={() => begin(makePlan(get(), get().profile.minutes))}><Play />Start today’s session</button><A className="btn big" href="/practice">Build my own</A></div></section></div>
  const total = active.plan.items.length, practised = active.plan.items.slice(0, active.index).map((i) => i.title).join(', '), next = active.plan.items[active.index + 1]
  return <div className="focus">
    <header><A className="btn icon quiet" aria-label="Leave. Your place is saved." href="/"><ChevronLeft /></A><div className="grow"><div className="small dim">{active.plan.title} · <span className="mono">{active.index + 1}/{total}</span></div><div className="bar-meter" style={{ marginTop: '0.35rem' }} role="progressbar" aria-label="Session progress" aria-valuenow={active.index + 1} aria-valuemax={total}><i style={{ width: `${((active.index + Math.min(1, active.itemElapsed / (item.min * 60))) / total) * 100}%` }} /></div></div>
      <time className="clock" role="timer" aria-label="Time left">{left >= 0 ? mmss(left) : `+${mmss(-left)}`}</time><button type="button" className="btn icon" aria-label={paused ? 'Resume timer' : 'Pause timer'} onClick={() => setPaused(!paused)}>{paused ? <Play /> : <Pause />}</button><button type="button" className="btn icon hide-s" aria-label="Full screen" onClick={() => void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())}><Maximize /></button></header>
    <section key={item.id} className="fade" style={paused ? { opacity: 0.55 } : undefined}><div className="stack-s"><h1>{item.title}</h1><p className="dim">{item.why}</p></div>
      {item.kind === 'lesson' ? <LessonBody id={item.ref} /> : <Activity item={item} practised={practised} session={sid.current} />}</section>
    <footer><button type="button" className="btn" onClick={() => move(-1)} disabled={!active.index}><ChevronLeft />Back</button><button type="button" className="btn hide-s" aria-pressed={met.on} onClick={metro.toggle}>Click {met.bpm}</button><span className="grow small dim hide-s">{next ? `Next: ${next.title}, ${next.min} min` : 'Last one'}</span><button type="button" className="btn quiet" onClick={() => move(1, true)}>Skip</button><button type="button" className="btn quiet" onClick={finish}>Finish</button><button type="button" className="btn main" onClick={() => move(1)}>{next ? 'Next' : 'Finish'}<SkipForward /></button></footer>
  </div>
}

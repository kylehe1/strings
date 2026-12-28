import { Check } from 'lucide-react'
import { useEffect } from 'react'
import { A, Head, LEVELS } from '../components/ui'
import { LESSONS, PHASES, exerciseById, pieceById } from '../content/all'
import { currentLesson } from '../lib/planner'
import { mark, update, useStore } from '../store'
import { Missing } from './Missing'

export default function Learn() {
  const lessons = useStore((s) => s.lessons), tasks = useStore((s) => s.tasks), now = currentLesson({ lessons })
  useEffect(() => { if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView() }, [])
  const share = (id: string) => { const l = LESSONS.filter((x) => x.phase.id === id); return l.filter((x) => lessons[x.id]?.state === 'done').length / l.length }
  return <div className="stack-l">
    <Head title="The course">{`${LESSONS.length} lessons in ${PHASES.length} phases, from holding the guitar to playing on your own terms. The order is a suggestion. Open anything.`}</Head>
    <nav className="neck" aria-label="Phases">{PHASES.map((p) => <a key={p.id} href={`#${p.id}`} className={`stop ${now?.phase.id === p.id ? 'here' : share(p.id) === 1 ? 'done' : ''}`}><b>{p.title}</b><span className="mono">{p.n} · {Math.round(share(p.id) * 100)}%</span></a>)}</nav>
    {PHASES.map((p) => <section key={p.id} id={p.id} className="cols" style={{ scrollMarginTop: '1.5rem' }}>
      <div className="stack">{p.modules.map((m) => <div key={m.id}><h3 style={{ margin: '0.4rem 0 0.5rem' }}>{m.title}</h3><ul className="list">{m.lessons.map((l) => { const r = lessons[l.id]; return <li key={l.id}><A className="item" href={`/learn/${l.id}`}><span className="mono">{r?.state === 'done' ? <Check size={18} color="var(--green)" aria-label="Done" /> : `${l.min} min`}</span><span><strong>{l.title}</strong><span className="small dim">{l.goals.join(' · ')}</span></span><span className="small dim hide-s">{now?.id === l.id ? <span className="amber">Next</span> : r?.state === 'started' ? 'Started' : LEVELS[l.level]}</span></A></li> })}</ul></div>)}</div>
      <aside className="stack phase-side"><p className="mono amber">Phase {p.n}</p><h2 style={{ fontSize: '1.6rem' }}>{p.title}</h2><p>{p.goal}</p><p className="small dim">Usually {p.weeks}. Yours may differ, and that says nothing about talent.</p>
        <div className="panel stack-s"><h3>Milestone: {p.milestone.title}</h3><p className="small dim">{p.milestone.tasks.filter((_, i) => tasks[`${p.id}:${i}`]).length} of {p.milestone.tasks.length} shown</p><A className="btn" href={`/learn/milestone/${p.id}`}>Open the check</A></div></aside>
    </section>)}
    <section className="stack"><h2>After the core course</h2><p className="dim">Focused paths for blues, funk, metal, jazz, songwriting, tone and more.</p><A className="btn" style={{ width: 'fit-content' }} href="/learn/paths">See the paths</A></section>
  </div>
}
export function Milestone({ id }: { id: string }) {
  const p = PHASES.find((x) => x.id === id), tasks = useStore((s) => s.tasks), log = useStore((s) => s.log)
  if (!p) return <Missing what="milestone" to="/learn" />
  const n = p.milestone.tasks.filter((_, i) => tasks[`${id}:${i}`]).length, all = n === p.milestone.tasks.length
  return <><Head title={p.milestone.title} crumb={<A href={`/learn#${id}`}>Phase {p.n}: {p.title}</A>}>Tick what you can do today, cold, without a warm-up run. Results from exercises are shown to help you judge. Untick anything that slips.</Head>
    <ul className="list">{p.milestone.tasks.map((t, i) => { const ref = t.ex ?? t.piece, last = ref ? log.findLast((l) => l.ref === ref && !l.skipped) : undefined; return <li key={t.text} className="item" style={{ alignItems: 'start' }}><input type="checkbox" id={`t${i}`} checked={!!tasks[`${id}:${i}`]} onChange={(e) => update((d) => { const next = { ...d.tasks }; if (e.target.checked) next[`${id}:${i}`] = Date.now(); else delete next[`${id}:${i}`]; if (e.target.checked && p.milestone.tasks.every((_, k) => next[`${id}:${k}`])) queueMicrotask(() => mark(`phase-${p.n}`)); return { tasks: next } })} /><span><label htmlFor={`t${i}`}><strong>{t.text}</strong></label><span className="small dim">{last ? `Last result: ${last.rating ? ['', 'struggling', 'slow', 'some mistakes', 'consistent', 'comfortable'][last.rating] : ''}${last.acc !== undefined ? ` ${Math.round(last.acc * 100)}%${last.src === 'mic' ? ' measured' : ''}` : ''}${last.bpm ? ` at ${last.bpm} BPM` : ''}` : ref ? 'No result yet.' : 'Judge this one yourself.'}</span></span>{ref && <A className="btn" href={t.ex ? `/practice/x/${ref}` : `/repertoire/${ref}`}>{(t.ex ? exerciseById.get(ref) : pieceById.get(ref))?.title ?? 'Try it'}</A>}</li> })}</ul>
    <p style={{ marginTop: '1.4rem' }} aria-live="polite">{all ? <strong className="good">All {n} shown. Phase {p.n} is yours.</strong> : <span className="dim">{n} of {p.milestone.tasks.length}. Partial is normal: move on and keep the gaps in your sessions.</span>}</p></>
}

import { ArrowRight, AudioLines, BookOpen, Ear, Guitar, Grid3x3, Play, Shuffle, Timer } from 'lucide-react'
import { useMemo, useState } from 'react'
import { metro } from '../components/metro'
import { A, Seg, day, mins, mmss, plural } from '../components/ui'
import { LESSONS, PHASES, SKILLS, titleOf } from '../content/all'
import { firstPlan } from '../content/first'
import { INSIGHTS } from '../content/insights'
import { allSkills, currentLesson, makePlan, runsOf, type Plan } from '../lib/planner'
import { update, useStore } from '../store'
import { begin } from './Session'

export const NeckPlan = ({ plan, index }: { plan: Plan; index?: number }) => <ol className="neck" aria-label="Session plan">{plan.items.map((i, k) => <li key={i.id} style={{ flexGrow: Math.max(2.4, i.min), flexBasis: 0 }} className={index === k ? 'here' : index !== undefined && k < index ? 'done' : ''}><b>{i.title}</b><span className="mono">{i.min} min{i.bpm ? ` · ${i.bpm}` : ''}</span></li>)}</ol>
const MIN = [5, 10, 15, 20, 30, 45, 60] as const

export default function Home() {
  const d = useStore(), [minutes, setMinutes] = useState(d.profile.minutes), [seed, setSeed] = useState(d.sessions.length), [custom, setCustom] = useState(false)
  const plan = useMemo(() => (d.firstDone || d.sessions.length ? makePlan(d, minutes, seed) : firstPlan()), [d.log, d.lessons, d.sessions, d.sore, d.liked, d.profile, minutes, seed]) // eslint-disable-line
  const first = plan.id === 'first', lesson = currentLesson(d), phase = lesson?.phase ?? PHASES.at(-1)!, inPhase = LESSONS.filter((l) => l.phase.id === phase.id), did = inPhase.filter((l) => d.lessons[l.id]?.state === 'done').length
  const skills = [...allSkills(d)].filter(([, r]) => r.attempts > 0).sort((a, b) => b[1].last - a[1].last).slice(0, 6), week = d.sessions.filter((s) => s.t > Date.now() - 7 * 86400000), note = d.journal.at(-1), recent = d.log.filter((l) => !l.skipped && l.sec > 0).slice(-4).reverse()
  const tip = INSIGHTS.filter((i) => i.phase <= phase.n && i.phase >= phase.n - 1)[Math.floor(Date.now() / 86400000) % INSIGHTS.filter((i) => i.phase <= phase.n && i.phase >= phase.n - 1).length], hour = new Date().getHours()
  const before = plan.items.flatMap((i) => { const r = runsOf(d.log, i.ref).filter((l) => l.bpm).at(-1); return r ? [`${i.title}: ${r.bpm} BPM on ${day(r.t)}`] : [] })
  const left = inPhase.length - did, est = Math.ceil(((LESSONS.length - LESSONS.filter((l) => d.lessons[l.id]?.state === 'done').length) * 2.2) / Math.max(1, d.profile.days))
  return <div className="stack-l">
    <section className="stack" aria-labelledby="today">
      <p className="dim">{hour < 5 ? 'Late one' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'}{d.profile.name && `, ${d.profile.name}`}.</p>
      {d.active ? <><h1 id="today">Pick up where you left off</h1><p className="dim">{d.active.plan.title}: {d.active.plan.items[d.active.index]?.title}, {mmss(d.active.elapsed)} so far.</p><NeckPlan plan={d.active.plan} index={d.active.index} /><div className="row"><A className="btn main big" href="/session"><Play />Resume</A><button type="button" className="btn quiet" onClick={() => update(() => ({ active: null }))}>Discard it</button></div></> : <>
        <h1 id="today">{first ? 'Take the guitar out. Thirty minutes from now you will play a riff.' : plan.objective}</h1>
        {!first && <div className="row"><Seg label="Time available" value={custom ? 0 : minutes} onChange={(m) => { if (m) { setCustom(false); setMinutes(m) } else setCustom(true) }} options={[...MIN.map((m) => [m, String(m)] as const), [0, custom ? `${minutes} min` : 'Other'] as const]} /><span className="small dim">minutes today · {plan.title.toLowerCase()}</span>{custom && <input type="number" min={5} max={180} value={minutes} aria-label="Minutes" style={{ width: '6rem' }} onChange={(e) => { const v = Math.round(+e.target.value); if (v >= 5 && v <= 180) setMinutes(v) }} />}</div>}
        <NeckPlan plan={plan} />
        <div className="row"><button type="button" className="btn main big" onClick={() => begin(plan)}><Play />{first ? 'Start your first session' : 'Start practice'}</button>{!first && <><button type="button" className="btn quiet" onClick={() => setSeed(seed + 1)}><Shuffle />Suggest another</button><A className="btn quiet" href={`/practice?m=${minutes}&s=${seed}`}>Adjust</A></>}{first && <button type="button" className="btn quiet" onClick={() => update(() => ({ firstDone: true }))}>I have done this already</button>}</div>
        {!first && <details><summary>Why these?</summary><ul className="list">{plan.items.map((i) => <li key={i.id} className="item"><span className="mono">{i.min} min</span><span><strong>{i.title}</strong><span className="small dim">{i.why}{i.skills.length > 0 && ` Trains ${i.skills.map((s) => SKILLS[s].toLowerCase()).join(', ')}.`}</span></span><span className="mono small dim">{i.bpm ? `${i.bpm} BPM` : ''}</span></li>)}</ul>{before.length > 0 && <p className="small dim" style={{ marginTop: '0.6rem' }}>Last time: {before.join(' · ')}</p>}</details>}
      </>}
    </section>
    <nav className="row" aria-label="Quick tools"><A className="btn" href="/tools"><AudioLines />Tune</A><button type="button" className="btn" onClick={metro.toggle}><Timer />Metronome</button><A className="btn" href="/fretboard"><Grid3x3 />Fretboard</A><A className="btn" href="/chords"><Guitar />Find a chord</A><A className="btn" href="/jam"><Play />Free play</A><A className="btn" href="/ear"><Ear />Ear training</A></nav>
    <div className="cols">
      <section className="stack"><h2>Where you are</h2>
        {lesson ? <A className="item panel" href={`/learn/${lesson.id}`} style={{ padding: '1rem 1.2rem' }}><BookOpen size={20} /><span><span className="small dim">Phase {phase.n}, {phase.title} · {lesson.moduleTitle}</span><strong style={{ fontSize: '1.1rem' }}>{lesson.title}</strong><span className="small dim">{lesson.min} min{d.lessons[lesson.id] ? ` · step ${(d.lessons[lesson.id].step ?? 0) + 1} of 6` : ' · not started'}</span></span><ArrowRight size={18} /></A> : <p>Every core lesson is done. Choose a <A href="/learn/paths">path</A> or live in the <A href="/jam">jam room</A>.</p>}
        <div className="bar-meter"><i style={{ width: `${(did / inPhase.length) * 100}%` }} /></div>
        <p className="small dim">{did} of {inPhase.length} lessons in this phase. {left ? `Milestone “${phase.milestone.title}” after ${left} more.` : <A href={`/learn/milestone/${phase.id}`}>Try the milestone: {phase.milestone.title}</A>} At {d.profile.days} days a week the rest of the course is very roughly {est} weeks; people vary a lot.</p>
        {skills.length > 0 && <><h2 style={{ marginTop: '1rem' }}>Taking shape</h2><ul className="list">{skills.map(([k, r]) => <li key={k} className="item" style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}><span><strong>{SKILLS[k]}</strong><span className="small dim">{r.why}</span></span><span className={`small ${r.state === 'Needs review' ? 'amber' : ''}`}>{r.state}</span></li>)}</ul></>}
      </section>
      <aside className="stack-l">
        <section className="stack-s"><h2>This week</h2>{week.length ? <p><span className="readout" style={{ fontSize: '2rem' }}>{mins(week.reduce((a, s) => a + s.sec, 0))}</span><br /><span className="small dim">on {plural(new Set(week.map((s) => new Date(s.t).toDateString())).size, 'day')}</span></p> : <p className="dim">Nothing yet. Five minutes is a perfectly good start.</p>}{recent.length > 0 && <ul className="small stack-s">{recent.map((l) => <li key={l.id} className="row end"><span className="grow">{titleOf(l).replaceAll('>', ' to ')}</span><span className="mono dim">{l.perMin !== undefined ? `${l.perMin}/min` : l.acc !== undefined ? `${Math.round(l.acc * 100)}%` : l.bpm ? `${l.bpm}` : mins(l.sec)}</span></li>)}</ul>}</section>
        {note && (note.next || note.improved) && <section className="stack-s"><h2>Your last note</h2><p className="note">{note.next || note.improved}<br /><span className="small faint">{day(note.t)}</span></p></section>}
        {tip && <section className="stack-s"><h2>Worth trying today</h2><p className="dim">{tip.text}</p></section>}
      </aside>
    </div>
  </div>
}

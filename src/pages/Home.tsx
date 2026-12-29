import { ArrowRight, AudioLines, BookOpen, Ear, Guitar, Grid3x3, Play, Timer } from 'lucide-react'
import { useMemo } from 'react'
import { metro } from '../components/metro'
import { A, day, mins, plural, toast } from '../components/ui'
import { SKILLS, titleOf } from '../content/all'
import { DAILY, lessonGoal } from '../content/daily'
import { INSIGHTS } from '../content/insights'
import { allSkills, currentLesson, dailyPlan, phaseNow } from '../lib/planner'
import { discard, doneToday, endSession } from '../lib/session'
import { update, useStore } from '../store'
import { begin } from './Session'

export default function Home() {
  const d = useStore(), a = d.active, plan = useMemo(() => dailyPlan(d), [d.log, d.lessons, d.sessions, d.sore]), done = doneToday(d) // eslint-disable-line
  const lesson = currentLesson(d), at = phaseNow(d), did = DAILY.filter((l) => d.lessons[l.id]?.state === 'done').length, daily = a?.plan.template === 'daily'
  const skills = [...allSkills(d)].filter(([, r]) => r.attempts > 0).sort((a, b) => b[1].last - a[1].last).slice(0, 6), week = d.sessions.filter((s) => s.t > Date.now() - 7 * 86400000), note = d.journal.at(-1), recent = d.log.filter((l) => !l.skipped && l.sec > 0).slice(-4).reverse()
  const tip = INSIGHTS.filter((i) => i.phase <= at && i.phase >= Math.max(1, at - 1))[Math.floor(Date.now() / 86400000) % INSIGHTS.filter((i) => i.phase <= at && i.phase >= Math.max(1, at - 1)).length]
  const drop = () => { const { active, log } = d; update(discard); toast('Discarded. Nothing from it was kept.', { label: 'Undo', run: () => update(() => ({ active, log })) }) }
  return <div className="stack-l">
    <section className="stack today" aria-labelledby="today">
      {a ? <><h1 id="today">{daily ? a.plan.objective : a.plan.title}</h1><p className="dim">You are on {a.index + 1} of {a.plan.items.length}: {a.plan.items[a.index]?.title}.</p>
        <A className="btn main big go" href="/session"><Play />{daily ? 'Continue today’s lesson' : 'Continue your session'}</A>
        <div className="row small"><button type="button" className="btn quiet" onClick={() => { update((x) => endSession(x, true)); toast('Saved as unfinished practice.') }}>Stop here and save</button><button type="button" className="btn quiet" onClick={drop}>Discard</button></div></>
        : done ? <><p className="good">Today’s lesson complete · {mins(done.sec)}</p><h1 id="today">You played {done.items.slice(0, 3).join(', ')}{done.items.length > 3 && ' and more'}.</h1><p className="dim">Next: {plan.objective}</p><button type="button" className="btn main big go" onClick={() => begin(plan)}><Play />Keep going</button></>
          : <><h1 id="today">{plan.objective}</h1><button type="button" className="btn main big go" onClick={() => begin(plan)}><Play />Start today’s lesson</button></>}
    </section>
    <nav className="row" aria-label="Quick tools"><A className="btn" href="/tools"><AudioLines />Tune</A><button type="button" className="btn" onClick={metro.toggle}><Timer />Metronome</button><A className="btn" href="/fretboard"><Grid3x3 />Fretboard</A><A className="btn" href="/chords"><Guitar />Find a chord</A><A className="btn" href="/jam"><Play />Free play</A><A className="btn" href="/ear"><Ear />Ear training</A></nav>
    <div className="cols">
      <section className="stack"><h2>Where you are</h2>
        {lesson ? <A className="item panel" href="/learn" style={{ padding: '1rem 1.2rem' }}><BookOpen size={20} /><span><strong style={{ fontSize: '1.1rem' }}>{lesson.title}</strong><span className="small dim">{lessonGoal(lesson)}</span></span><ArrowRight size={18} /></A> : <p>You have played through the whole path. Choose a <A href="/learn/paths">style path</A> or live in the <A href="/jam">jam room</A>.</p>}
        <div className="bar-meter"><i style={{ width: `${(did / DAILY.length) * 100}%` }} /></div>
        <p className="small dim">{did} of {plural(DAILY.length, 'lesson')} on the playing path. The <A href="/learn">library</A> also covers setup, posture and gear, whenever you want them.</p>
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

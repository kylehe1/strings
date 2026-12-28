import { Check, ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useState } from 'react'
import { ExerciseView, PieceView } from '../components/Activity'
import { DemoView } from '../components/Guides'
import { RATINGS } from '../components/Rate'
import { A, Head, LEVELS } from '../components/ui'
import { LESSONS, SKILLS, exerciseById, lessonById, pieceById } from '../content/all'
import { quality } from '../lib/skills'
import { get, update, useStore } from '../store'
import { Missing } from './Missing'

const STEPS = ['Learn', 'Do it', 'Fix it', 'Exercises', 'Music', 'Check'] as const
export const LessonBody = ({ id, onFinished }: { id: string; onFinished?: () => void }) => {
  const l = lessonById.get(id)!, rec = useStore((s) => s.lessons[id]), theory = useStore((s) => s.profile.theory), log = useStore((s) => s.log)
  const [step, setStep] = useState(rec?.state === 'done' ? 0 : (rec?.step ?? 0)), [ticks, setTicks] = useState<number[]>([])
  useEffect(() => { if (!get().lessons[id]) update((d) => ({ lessons: { ...d.lessons, [id]: { state: 'started', t: Date.now(), step: 0 } } })) }, [id])
  const move = (n: number) => { setStep(n); update((d) => ({ lessons: { ...d.lessons, [id]: { ...(d.lessons[id] ?? { state: 'started', t: Date.now() }), step: n } } })); document.getElementById('lesson-top')?.scrollIntoView({ block: 'start' }) }
  const rate = (r: number) => { update((d) => ({ lessons: { ...d.lessons, [id]: { state: r >= 2 ? 'done' : 'started', t: Date.now(), rating: r, step } }, log: [...d.log, { id: crypto.randomUUID(), t: Date.now(), kind: 'lesson', ref: id, sec: 0, src: 'self', rating: r }] })); if (r >= 2) onFinished?.() }
  const next = LESSONS[l.index + 1], weak = l.ex.find((e) => { const x = log.findLast((g) => g.ref === e); return x && quality(x) !== null && quality(x)! < 0.5 }) ?? l.mistakes[0].ex
  return <div className="stack-l">
    <div id="lesson-top" className="seg" role="tablist" aria-label="Lesson steps" style={{ justifySelf: 'start', scrollMarginTop: '1rem' }}>{STEPS.map((s, i) => <button key={s} type="button" role="tab" aria-selected={i === step} aria-pressed={i === step} onClick={() => move(i)}>{s}</button>)}</div>
    <div key={step} className="fade stack-l">
      {step === 0 && <><div className="prose"><p style={{ fontSize: '1.12rem' }}>{l.what}</p><p><strong>Why it matters.</strong> {l.why}</p></div>{l.demo.map((d, i) => <DemoView key={i} d={d} />)}{l.violin && <aside className="note violin"><h3>From violin to guitar</h3><p>{l.violin}</p></aside>}{l.choice && <aside className="note"><h3>More than one way</h3><p>{l.choice}</p></aside>}{l.theory && theory && <details><summary>The theory behind it</summary><p className="prose dim">{l.theory}</p></details>}</>}
      {step === 1 && <><ol className="steps" style={{ fontSize: '1.06rem' }}>{l.steps.map((s) => <li key={s}><span>{s}</span></li>)}</ol><div className="note"><h3>What you should hear and feel</h3><p>{l.expect}</p></div>{l.demo[0] && !['tones', 'amp'].includes(l.demo[0].kind) && <DemoView d={l.demo[0]} />}</>}
      {step === 2 && <div className="stack">{l.mistakes.map((m) => <article key={m.sign} className="panel stack-s" style={{ maxWidth: '46rem' }}><h2>{m.sign}</h2><p><span className="dim">Likely cause: </span>{m.cause}.</p><p><span className="dim">Check: </span>{m.check}</p><p><span className="dim">Fix: </span>{m.fix}</p>{exerciseById.has(m.ex) && <A className="btn" style={{ width: 'fit-content' }} href={`/practice/x/${m.ex}`}>Drill: {exerciseById.get(m.ex)!.title}</A>}</article>)}</div>}
      {step === 3 && l.ex.map((e) => <section key={e} className="stack"><h2>{exerciseById.get(e)!.title}</h2><ExerciseView id={e} /></section>)}
      {step === 4 && <><p className="prose" style={{ fontSize: '1.1rem' }}>{l.apply}</p>{l.piece && <section className="stack"><h2>{pieceById.get(l.piece)!.title}</h2><PieceView id={l.piece} /></section>}</>}
      {step === 5 && <section className="stack"><h2>Honest check</h2><ul>{l.checks.map((c, i) => <li key={c}><label className="check"><input type="checkbox" checked={ticks.includes(i)} onChange={() => setTicks(ticks.includes(i) ? ticks.filter((x) => x !== i) : [...ticks, i])} />{c}</label></li>)}</ul>
        <h3>Overall</h3><div className="chips" role="radiogroup" aria-label="Rate this lesson">{RATINGS.map((t, i) => <button key={t} type="button" role="radio" className="chip" aria-checked={rec?.rating === i + 1} onClick={() => rate(i + 1)}>{t}</button>)}</div>
        {rec?.rating && <div className="note fade" aria-live="polite"><h3>{rec.rating === 1 ? 'Stay with it for another day' : 'Next'}</h3><p>{rec.rating === 1 ? 'Nothing is wrong. Do the drill below at half the tempo, then come back.' : rec.rating <= 3 ? 'Good enough to move on. The exercises from this lesson will keep returning in your sessions until they are solid.' : 'Move on, and use it in music. A review will come round if you leave it for a while.'}</p><div className="row" style={{ marginTop: '0.7rem' }}>{next && rec.rating >= 2 && <A className="btn main" href={`/learn/${next.id}`}>Next: {next.title}</A>}{rec.rating <= 3 && <A className="btn" href={`/practice/x/${weak}`}>Drill: {exerciseById.get(weak)?.title}</A>}<A className="btn quiet" href="/">Home</A></div></div>}</section>}
    </div>
    <div className="row end">{step > 0 ? <button type="button" className="btn" onClick={() => move(step - 1)}><ChevronLeft />{STEPS[step - 1]}</button> : <span />}{step < 5 && <button type="button" className="btn main" onClick={() => move(step + 1)}>{STEPS[step + 1]}<ChevronRight /></button>}</div>
  </div>
}
export default function LessonPage({ id }: { id: string }) {
  const l = lessonById.get(id), rec = useStore((s) => s.lessons[id]), all = useStore((s) => s.lessons)
  if (!l) return <Missing what="lesson" to="/learn" />
  const pre = LESSONS[l.index - 1]
  return <>
    <Head title={l.title} crumb={<><A href="/learn">Learn</A> · <A href={`/learn#${l.phase.id}`}>Phase {l.phase.n}: {l.phase.title}</A> · {l.moduleTitle}</>}>
      <p className="row small"><span className="mono">{l.min} min</span><span>{LEVELS[l.level]}</span>{l.gear && <span>Needs: {l.gear}</span>}<span>{l.skills.map((s) => SKILLS[s]).join(', ')}</span>{rec?.state === 'done' && <span className="good row" style={{ gap: '0.3rem' }}><Check size={15} />Done</span>}</p>
      <ul className="small">{l.goals.map((g) => <li key={g}>– {g}</li>)}</ul>
      {pre && all[pre.id]?.state !== 'done' && !rec && <p className="small">Best after <A href={`/learn/${pre.id}`}>{pre.title}</A>, but you are free to look ahead.</p>}
    </Head>
    <LessonBody key={id} id={id} />
  </>
}

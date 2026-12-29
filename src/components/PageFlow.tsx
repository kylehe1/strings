import { AudioLines, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { SKILLS, exerciseById, lessonById, pieceById } from '../content/all'
import type { Item } from '../lib/planner'
import type { Result } from '../lib/session'
import { Activity } from './Activity'
import { DemoView } from './Guides'
import { type Playable, TabPlayer } from './TabPlayer'
import { Tuner } from './Tuner'
import { A, Dialog, useKeys } from './ui'

/** What a page asks for, whichever kind of item it came from. */
const taskOf = (i: Item): { cue: string[]; ready: string; play?: Playable } => {
  if (i.page) return { cue: [i.page.cue], ready: i.page.ready, play: { id: i.id, title: i.title, tab: i.page.tab, bpm: i.page.bpm } }
  const p = pieceById.get(i.ref), e = exerciseById.get(i.ref)
  if (p) return { cue: [p.about, `Watch for: ${p.hard}`], ready: 'you get to the end without stopping. Slow is fine.', play: p }
  if (!e) return { cue: [i.why], ready: 'you have had enough.' }
  const tab = e.tab ?? e.chords?.map((c) => `@${c}:1{d}`).join(' | ')
  return { cue: tab ? e.steps.slice(0, 2) : e.steps, ready: e.done, play: tab ? { ...e, tab } : undefined }
}

/** Everything a lesson explains, for when you want it. Drawn only once opened. */
const More = ({ item }: { item: Item }) => {
  const [open, setOpen] = useState(false), l = item.lesson ? lessonById.get(item.lesson) : undefined, e = exerciseById.get(item.ref)
  if (!l && !e) return null
  return <details onToggle={(x) => { if (x.target === x.currentTarget) setOpen(x.currentTarget.open) }}><summary>Help and background</summary>{open && <div className="stack-l" style={{ paddingTop: '0.6rem' }}>
    {e && <section className="stack"><h2>{e.title}</h2><p className="prose dim">{e.why}</p><ol className="steps">{e.steps.map((s) => <li key={s}><span>{s}</span></li>)}</ol>{e.hard && <p className="small dim">Usual sticking point: {e.hard}.</p>}{e.vary && <p className="small dim">Variation: {e.vary}</p>}</section>}
    {l && <><section className="stack"><h2>{l.title}</h2><div className="prose"><p>{l.what}</p><p><strong>Why it matters.</strong> {l.why}</p></div>{l.demo.map((d, i) => <DemoView key={i} d={d} />)}<ol className="steps">{l.steps.map((s) => <li key={s}><span>{s}</span></li>)}</ol><p className="prose dim">{l.expect}</p></section>
      {l.violin && <aside className="note violin"><h3>From violin to guitar</h3><p>{l.violin}</p></aside>}{l.choice && <aside className="note"><h3>More than one way</h3><p>{l.choice}</p></aside>}{l.theory && <aside className="note"><h3>The theory behind it</h3><p>{l.theory}</p></aside>}
      <section className="stack"><h2>If something sounds wrong</h2><ul className="stack">{l.mistakes.map((m) => <li key={m.sign} className="stack-s"><strong>{m.sign}</strong><span className="dim">{m.cause}. {m.check}. {m.fix}</span></li>)}</ul></section>
      <section className="stack"><h2>Check yourself</h2><ul className="dim">{l.checks.map((c) => <li key={c}>{c}</li>)}</ul><p className="small dim">Trains {l.skills.map((s) => SKILLS[s].toLowerCase()).join(', ')}. Extra drills: {l.ex.map((x, i) => <span key={x}>{i > 0 && ', '}<A href={`/practice/x/${x}`}>{exerciseById.get(x)!.title}</A></span>)}.</p></section></>}
  </div>}</details>
}
const FEEL = [[2, 'Tricky'], [3, 'Getting there'], [4, 'Solid']] as const

interface Props { items: Item[]; index: number; name: string; leave: string; onNext: (r: Result) => void; onBack: () => void; finish: string; session: string; tools?: ReactNode; foot?: ReactNode; keys?: Record<string, () => void> }
/** One task at a time: what to play, when to move on, and Next always in the same place. */
export const PageFlow = ({ items, index, name, leave, onNext, onBack, finish, session, tools, foot, keys }: Props) => {
  const item = items[index], last = index === items.length - 1, task = taskOf(item), own = !!item.page || pieceById.has(item.ref) || exerciseById.has(item.ref)
  const [rating, setRating] = useState(0), [tune, setTune] = useState(false), result = useRef<Result>({}), shown = useRef(0), title = useRef<HTMLHeadingElement>(null), was = useRef(item.id)
  useEffect(() => {
    shown.current = performance.now(); result.current = {}; setRating(0); document.title = `${item.title} · Strings`
    // Focus leaves the Next button, so the space bar plays the new page instead of skipping it.
    if (was.current !== item.id) { was.current = item.id; scrollTo(0, 0); title.current?.focus({ preventScroll: true }) }
  }, [item.id, item.title])
  // The second half of a double click lands on the next page's button; ignore it.
  const once = (f: () => void) => () => { if (performance.now() - shown.current > 500) { shown.current = performance.now(); f() } }
  const next = once(() => onNext({ ...result.current, rating: rating || undefined })), back = once(() => { if (index) onBack() })
  useKeys({ ArrowRight: next, ArrowLeft: back, ...keys })
  const l = item.lesson ? lessonById.get(item.lesson) : undefined, ready = <p className="ready"><strong>Move on when</strong> {task.ready[0].toLowerCase() + task.ready.slice(1)}</p>
  return <div className="focus flow">
    <header><A className="btn icon quiet" aria-label="Leave. Your place is saved." href={leave}><X /></A>
      <div className="grow"><div className="small dim row end name"><span>{name}</span><span className="mono">{index + 1} of {items.length}</span></div><div className="bar-meter" role="progressbar" aria-label="Lesson progress" aria-valuemin={0} aria-valuenow={index + 1} aria-valuemax={items.length}><i style={{ width: `${((index + 1) / items.length) * 100}%` }} /></div></div>
      {tools}<button type="button" className="btn" onClick={() => setTune(true)}><AudioLines />Tune</button></header>
    <section key={item.id} className="fade"><h1 ref={title} tabIndex={-1} style={{ outline: 'none' }}>{item.title}</h1>
      {!own ? <><p className="dim">{item.why}</p><Activity item={item} practised={items.slice(0, index).map((i) => i.title).join(', ')} session={session} /></> : <>
        {task.cue.length > 2 ? <ol className="steps cue">{task.cue.map((c) => <li key={c}><span>{c}</span></li>)}</ol> : <p className="cue">{task.cue.join(' ')}</p>}
        {task.play ? <TabPlayer p={task.play} startBpm={item.bpm} guided={ready} big onTempo={(bpm) => { result.current = { ...result.current, bpm } }} onRun={(r) => { const { sec: _, ...rest } = r; result.current = { ...result.current, ...rest } }} /> : l?.demo[0] && <DemoView d={l.demo[0]} />}
        {!task.play && ready}
        <div className="row small"><span className="dim" id="feel">How did it feel? Optional.</span><div className="chips" role="group" aria-labelledby="feel">{FEEL.map(([v, t]) => <button key={v} type="button" className="chip" aria-pressed={rating === v} onClick={() => setRating(rating === v ? 0 : v)}>{t}</button>)}</div></div>
        <More item={item} /></>}</section>
    <footer><button type="button" className="btn" onClick={back} disabled={!index}><ChevronLeft />Back</button>{foot}<span className="grow" /><button type="button" className="btn main big next" onClick={next}>{last ? finish : <>Next<ChevronRight /></>}</button></footer>
    <Dialog open={tune} onClose={() => setTune(false)} title="Tune"><Tuner small /><button type="button" className="btn" onClick={() => setTune(false)}>Back to playing</button></Dialog>
  </div>
}

import { useMemo, useRef, useState } from 'react'
import { exerciseById, lessonById, pieceById } from '../content/all'
import { FIRST } from '../content/first'
import { JAMS } from '../content/jams'
import { earById } from '../lib/ear'
import type { Item } from '../lib/planner'
import { mark, uid, update, useStore } from '../store'
import { ChangeTrainer } from './ChangeTrainer'
import { EarTrainer } from './EarTrainer'
import { FretQuiz, type QuizId } from './FretQuiz'
import { DemoView } from './Guides'
import { JamPlayer } from './JamPlayer'
import { Rate, type Run, saveRun } from './Rate'
import { TabPlayer } from './TabPlayer'
import { Tuner } from './Tuner'
import { A, Field, Range, Seg } from './ui'

/** An exercise anywhere in the app: purpose, steps, player or guide, completion criteria, then your own rating. */
export const ExerciseView = ({ id, bpm, big, onDone }: { id: string; bpm?: number; big?: boolean; onDone?: () => void }) => {
  const e = exerciseById.get(id)!, run = useRef<Run | null>(null), t0 = useMemo(() => performance.now(), [id]) // eslint-disable-line
  const lesson = [...lessonById.values()].find((l) => l.ex.includes(id)), fix = lesson?.mistakes.find((m) => m.ex !== id)?.ex
  if (e.chords) return <div className="stack"><p className="dim">{e.why}</p><ol className="steps">{e.steps.map((s) => <li key={s}><span>{s}</span></li>)}</ol><ChangeTrainer names={e.chords} onLogged={onDone} /></div>
  return <div className="stack">
    <p className="dim" style={{ maxWidth: '42rem' }}>{e.why}</p>
    <ol className="steps">{e.steps.map((s) => <li key={s}><span>{s}</span></li>)}</ol>
    {e.tab && <TabPlayer p={{ ...e, tab: e.tab }} startBpm={bpm} big={big} onRun={(r) => { run.current = r }} />}
    <p><strong>Done when:</strong> {e.done}</p>
    {e.hard && <p className="small dim">Usual sticking point: {e.hard}.</p>}{e.vary && <p className="small dim">Variation: {e.vary}</p>}
    <Rate key={id} kind={id === '0-tune' ? 'setup' : 'exercise'} ref_={id} bpm={e.tab ? e.bpm : undefined} fix={fix} run={() => run.current ?? { sec: Math.min(900, (performance.now() - t0) / 1000), src: 'self' }} onDone={onDone} />
  </div>
}
export const PieceView = ({ id, bpm, big, onDone }: { id: string; bpm?: number; big?: boolean; onDone?: () => void }) => {
  const p = pieceById.get(id)!, run = useRef<Run | null>(null), t0 = useMemo(() => performance.now(), [id]) // eslint-disable-line
  return <div className="stack"><p className="dim">{p.about}</p><TabPlayer p={p} startBpm={bpm} big={big} onRun={(r) => { run.current = r }} /><p className="small dim">Watch for: {p.hard}</p>
    <Rate key={id} kind="piece" ref_={id} bpm={p.bpm} fix={[...lessonById.values()].find((l) => l.piece === id)?.ex[0]} run={() => run.current ?? { sec: Math.min(900, (performance.now() - t0) / 1000), src: 'self' }} onDone={(r) => { if (r >= 3) update((d) => ({ stages: { ...d.stages, [id]: r >= 5 ? 'tempo' : r >= 4 ? 'slow' : d.stages[id] ?? 'learning' } })); onDone?.() }} /></div>
}

export const Reflect = ({ session, practised, onDone }: { session?: string; practised: string; onDone?: () => void }) => {
  const [v, set] = useState({ improved: '', difficult: '', enjoyed: '', next: '', notes: '', questions: '', goals: '' }), [comfort, setComfort] = useState(4), [motivation, setMotivation] = useState(4), [saved, setSaved] = useState(false)
  const box = (k: keyof typeof v, label: string, ph = '') => <Field label={label}><textarea rows={2} style={{ minHeight: '3.6rem' }} value={v[k]} placeholder={ph} onChange={(e) => set({ ...v, [k]: e.target.value })} /></Field>
  if (saved) return <p className="note fade">Saved to your journal. It will be on the home page next time.</p>
  return <form className="stack" onSubmit={(e) => { e.preventDefault(); update((d) => ({ journal: [...d.journal, { id: uid(), t: Date.now(), session, practised, ...v, comfort, motivation }], sore: comfort <= 2 ? Date.now() : d.sore })); setSaved(true); onDone?.() }}>
    <p className="small dim">Practised: {practised || 'nothing recorded yet'}</p>
    <div className="half">{box('improved', 'What improved?', 'Even something small')}{box('next', 'What next time?')}</div>
    <div className="half"><Range label="How do your hands feel?" value={comfort} min={1} max={5} show={['', 'painful', 'sore', 'tired', 'fine', 'easy'][comfort]} onChange={setComfort} /><Range label="Motivation" value={motivation} min={1} max={5} show={['', 'low', 'meh', 'okay', 'good', 'high'][motivation]} onChange={setMotivation} /></div>
    {comfort <= 2 && <p className="alert">{comfort === 1 ? 'Pain, numbness or tingling is a reason to stop, not push on. If it lasts, ask a medical professional.' : 'Rest is useful.'} The next two days of sessions will be easy on your hands.</p>}
    <details><summary>Write more</summary><div className="half">{box('difficult', 'What felt difficult?')}{box('enjoyed', 'What did you enjoy?')}{box('questions', 'Questions')}{box('goals', 'Goals')}{box('notes', 'Anything else')}</div></details>
    <button className="btn main" style={{ width: 'fit-content' }}>Save to journal</button>
  </form>
}

/** One step of a session. Lessons, sessions and single exercises all render through here. */
export const Activity = ({ item, practised, session }: { item: Item; practised: string; session: string }) => {
  const [quiz, setQuiz] = useState<QuizId>('find'), jam = useMemo(() => JAMS.find((j) => j.id === item.ref), [item.ref])
  const jamRun = useRef<Run | null>(null), style = useStore((s) => s.profile.guitar)
  switch (item.kind) {
    case 'first': { const f = FIRST.find((x) => x.id === item.ref)!; return <div className="stack-l"><ol className="steps" style={{ fontSize: '1.08rem' }}>{f.steps.map((s) => <li key={s}><span>{s}</span></li>)}</ol>{f.tuner && <Tuner small />}{f.ex && <TabPlayer p={{ ...exerciseById.get(f.ex)!, tab: exerciseById.get(f.ex)!.tab! }} onRun={(r) => saveRun('exercise', f.ex!, r)} big />}{f.piece && <PieceView id={f.piece} big />}{f.demo && <details open={!f.ex}><summary>Show me</summary><DemoView d={f.demo} /></details>}{f.id === 'f-reflect' && <Reflect session={session} practised={practised} />}</div> }
    case 'tune': return <div className="stack-l"><Tuner small /><p className="note">Before you start: feet flat, shoulders down, neck held up without your fretting hand.{/tremolo|float/i.test(style) ? ' With your tremolo, go round the strings twice.' : ''}</p></div>
    case 'exercise': return exerciseById.has(item.ref) ? <ExerciseView id={item.ref} bpm={item.bpm} big /> : null
    case 'piece': return pieceById.has(item.ref) ? <PieceView id={item.ref} bpm={item.bpm} big /> : null
    case 'changes': return <ChangeTrainer names={item.ref.split('>')} />
    case 'ear': return <div className="stack"><p className="dim">{earById.get(item.ref)!.about}</p><EarTrainer id={item.ref} /></div>
    case 'fretboard': return <FretQuiz start={quiz} key={quiz} onRound={() => setQuiz('find')} />
    case 'jam': return jam ? <div className="stack"><JamPlayer jam={jam} onRun={(r) => { jamRun.current = r; saveRun('jam', jam.id, r) }} /><Improvised /></div> : null
    case 'free': return <div className="stack"><p className="dim">No instructions. Noodle, replay an old riff, chase a sound. If something nice appears, record it.</p><div className="row"><A className="btn" href="/journal?tab=recordings">Record</A><A className="btn" href="/jam">Backing tracks</A></div></div>
    case 'break': return <div className="stack"><ul className="stack-s"><li>Put the guitar down.</li><li>Let both arms hang and shake them loosely.</li><li>Open and close your hands slowly, without stretching hard.</li><li>Look at something far away.</li></ul><p className="small dim">If anything hurts, tingles or is numb, that is the end of today’s session.</p></div>
    case 'reflect': return <Reflect session={session} practised={practised} />
    case 'lesson': return null
  }
}
const Improvised = () => { const [v, set] = useState(''); return <div className="stack-s"><h3>Did you improvise?</h3><Seg label="Did you improvise?" value={v} onChange={(x) => { set(x); if (x === 'yes') mark('improvise') }} options={[['yes', 'Yes, made something up'], ['no', 'Just listened or strummed']] as const} /></div> }

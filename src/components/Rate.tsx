import { useState } from 'react'
import { lessonById, exerciseById, pieceById } from '../content/all'
import { adviseTempo } from '../lib/skills'
import { runsOf } from '../lib/planner'
import { addLog, get, mark, update, useStore, type Kind, type Log } from '../store'
import { A } from './ui'

export const RATINGS = ['I am struggling', 'I can do it slowly', 'Occasional mistakes', 'I can do it consistently', 'Comfortable, even in music'] as const
export interface Run { sec: number; bpm?: number; unit?: string; acc?: number; devMs?: number; n?: number; src: Log['src'] }

/** Saves one attempt. Milestones are only marked from what actually happened. */
export const saveRun = (kind: Kind, ref: string, run: Run, rating?: number) => {
  addLog({ kind, ref, ...run, rating })
  markRun(ref, run, rating)
}
export const markRun = (ref: string, run: Partial<Run>, rating?: number) => {
  const ok = (rating ?? 0) >= 4 || (run.acc ?? 0) >= 0.85, skills = exerciseById.get(ref)?.skills ?? pieceById.get(ref)?.skills ?? []
  if (run.src === 'mic' && (run.acc ?? 0) > 0) mark('clean-note')
  if (ok && pieceById.get(ref)?.kind === 'riff') mark('riff')
  if (ok && skills.includes('chords')) mark('chord')
  if (ok && skills.includes('barre')) mark('barre')
  if (ok && pieceById.get(ref)?.kind === 'song') mark('performance')
}

/** Where a piece stands after you rate it. */
export const stageAfter = (id: string, r: number) => { if (r >= 3) update((d) => ({ stages: { ...d.stages, [id]: r >= 5 ? 'tempo' : r >= 4 ? 'slow' : d.stages[id] ?? 'learning' } })) }

export const Rate = ({ kind, ref_, run, bpm, onDone, fix }: { kind: Kind; ref_: string; run: () => Run; bpm?: [number, number]; onDone?: (rating: number) => void; fix?: string }) => {
  const [rated, setRated] = useState(0)
  const log = useStore((s) => s.log), liked = useStore((s) => s.liked.includes(ref_))
  const choose = (r: number) => {
    if (rated) update((d) => { const i = d.log.findLastIndex((l) => l.ref === ref_); return { log: d.log.map((l, k) => (k === i ? { ...l, rating: r } : l)) } })
    else saveRun(kind, ref_, run(), r)
    setRated(r); onDone?.(r)
  }
  const tip = rated && bpm ? adviseTempo(runsOf(log, ref_), bpm) : null
  const less = [...lessonById.values()].find((l) => l.ex.includes(ref_) || l.piece === ref_)
  return <section className="stack" aria-label="How did that go?">
    <h3>How did that go?</h3>
    <div className="chips" role="radiogroup" aria-label="Rate this attempt">{RATINGS.map((t, i) => <button key={t} type="button" role="radio" className="chip" aria-checked={rated === i + 1} onClick={() => choose(i + 1)}>{t}</button>)}</div>
    <div aria-live="polite">{rated > 0 && <div className="note fade"><h3>{rated <= 1 ? 'Make it smaller' : rated === 2 ? 'Good. Stay here' : rated === 3 ? 'Loop the spot that trips you' : rated === 4 ? 'Ready for a step' : 'Put it to use'}</h3>
      <p>{rated <= 1 ? 'Loop one bar at a slower tempo, or stop and do the corrective drill. It will come back in your next session.' : rated === 2 ? 'Slow and clean is the goal. Repeat it on another day before raising the tempo.' : rated === 3 ? 'Select only the bar where it happens and play it five times slowly.' : rated === 4 ? 'Take the small tempo step, or move on. A review is scheduled automatically.' : 'Play it in a piece or over a backing track, which is what makes it stick.'} {tip && <>Next time: <span className="mono">{tip.bpm}</span>. {tip.why}</>}</p>
      <div className="row" style={{ marginTop: '0.6rem' }}>
        {rated <= 2 && fix && exerciseById.has(fix) && fix !== ref_ && <A className="btn" href={`/practice/x/${fix}`}>Corrective drill: {exerciseById.get(fix)!.title}</A>}
        {rated >= 4 && less?.piece && less.piece !== ref_ && <A className="btn" href={`/repertoire/${less.piece}`}>Use it in {pieceById.get(less.piece)!.title}</A>}
        {rated >= 5 && <A className="btn" href="/jam">Play over a backing track</A>}
        <button type="button" className="btn quiet" aria-pressed={liked} onClick={() => update((d) => ({ liked: d.liked.includes(ref_) ? d.liked.filter((x) => x !== ref_) : [...d.liked, ref_] }))}>{liked ? '★ A favourite' : '☆ I enjoy this one'}</button>
      </div></div>}</div>
    {get().sore > Date.now() - 86400000 && <p className="small dim">You marked your hands as sore today, so keep it short.</p>}
  </section>
}

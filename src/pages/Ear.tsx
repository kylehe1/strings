import { useState } from 'react'
import { EarTrainer } from '../components/EarTrainer'
import { A, Head } from '../components/ui'
import { EAR, earById } from '../lib/ear'
import { update, useStore } from '../store'
import { Missing } from './Missing'

/** A short placement check: strong listeners start with everything unlocked and are pointed at the guitar-in-hand exercises. */
const CHECK = ['interval-up', 'quality', 'degree']
export default function EarPage({ id, check }: { id?: string; check?: boolean }) {
  const log = useStore((s) => s.log), [stage, setStage] = useState(0), [base] = useState(log.length)
  if (id && !earById.has(id)) return <Missing what="exercise" to="/ear" />
  if (check) {
    const res = log.slice(base).filter((l) => l.kind === 'ear'), avg = res.length ? res.reduce((a, l) => a + (l.acc ?? 0), 0) / res.length : 0
    const start = () => { update((d) => ({ ear: { ...d.ear, 'interval-up': 12, quality: 4, degree: 7 } })); setStage(1) }
    return <><Head title="Listening check" crumb={<A href="/ear">Ear training</A>}>Thirty quick questions: intervals, triads, scale degrees. It only sets where ear training starts. Your hands still get the full course.</Head>
      {!stage ? <button type="button" className="btn main big" onClick={start}>Start</button> : stage <= CHECK.length ? <div className="stack-l"><p className="mono dim">Part {stage} of 3: {earById.get(CHECK[stage - 1])!.name}</p><EarTrainer key={stage} id={CHECK[stage - 1]} onRound={() => setTimeout(() => setStage((s) => s + 1), 1800)} /></div>
        : <div className="note"><h3>{Math.round(avg * 100)}% overall</h3><p>{avg >= 0.8 ? 'Strong. Naming sounds is not what you need, so go straight to finding them on the neck.' : avg >= 0.55 ? 'A solid base. Mix naming with playing.' : 'Start narrow and widen as it gets easy.'}</p><div className="row" style={{ marginTop: '0.7rem' }}><A className="btn main" href={avg >= 0.8 ? '/ear/interval-play' : '/ear/interval-up'} onClick={() => update((d) => ({ ear: { ...d.ear, ...(avg >= 0.8 ? { 'interval-up': 12, 'interval-down': 12, 'interval-both': 12, quality: 4, sus: 4, degree: 12, 'interval-play': 12, melody: 4 } : avg >= 0.55 ? { 'interval-up': 8, quality: 3, degree: 5 } : { 'interval-up': 4, quality: 2, degree: 3 }) } }))}>Use this result</A><A className="btn" href="/ear">All exercises</A></div></div>}</>
  }
  if (id) { const e = earById.get(id)!; return <><Head title={e.name} crumb={<><A href="/ear">Ear training</A> · {e.group}</>}>{e.about}</Head><EarTrainer id={id} /></> }
  const groups = [...new Set(EAR.map((e) => e.group))].sort((a, b) => +(b === 'On the guitar') - +(a === 'On the guitar'))
  return <div className="stack-l"><Head title="Ear training">Connect what you hear to where your hand goes. With your background, “On the guitar” is probably where the gains are.</Head>
    <div><A className="btn" href="/ear?check=1">Not sure where to start? Two-minute listening check</A></div>
    {groups.map((g) => <section key={g} className="stack-s"><h2>{g}</h2><ul className="list">{EAR.filter((e) => e.group === g).map((e) => { const r = log.filter((l) => l.kind === 'ear' && l.ref === e.id), last = r.at(-1); return <li key={e.id}><A className="item" style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }} href={`/ear/${e.id}`}><span><strong>{e.name}</strong><span className="small dim">{e.about}</span></span><span className="mono small dim">{last ? `${Math.round((last.acc ?? 0) * 100)}% last` : ''}</span></A></li> })}</ul></section>)}</div>
}

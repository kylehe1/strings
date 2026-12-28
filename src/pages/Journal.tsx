import { useMemo, useState } from 'react'
import { Reflect } from '../components/Activity'
import { Recorder } from '../components/Recorder'
import { Field, Head, Seg, day, mins, toast } from '../components/ui'
import { titleOf } from '../content/all'
import { go } from '../router'
import { update, useStore, type Entry } from '../store'

const PARTS: [keyof Entry, string][] = [['improved', 'Improved'], ['difficult', 'Difficult'], ['enjoyed', 'Enjoyed'], ['next', 'Next time'], ['questions', 'Questions'], ['goals', 'Goals'], ['notes', 'Notes']]
export default function Journal({ tab = 'notes', about }: { tab?: string; about?: string }) {
  const j = useStore((s) => s.journal), log = useStore((s) => s.log), sessions = useStore((s) => s.sessions), [writing, setWriting] = useState(false), [q, setQ] = useState(''), [edit, setEdit] = useState('')
  const today = useMemo(() => { const t0 = new Date().setHours(0, 0, 0, 0); return [...new Set(log.filter((l) => l.t >= t0 && !l.skipped).map((l) => titleOf(l).replaceAll('>', ' to ')))].join(', ') }, [log])
  const list = j.filter((e) => !q || JSON.stringify(e).toLowerCase().includes(q.toLowerCase())).sort((a, b) => b.t - a.t)
  return <><Head title="Journal">What you noticed, and what you sounded like.</Head><div style={{ marginBottom: '1.6rem' }}><Seg label="View" value={tab === 'recordings' ? 'recordings' : 'notes'} onChange={(v) => go(v === 'notes' ? '/journal' : '/journal?tab=recordings', true)} options={[['notes', 'Notes'], ['recordings', 'Recordings']] as const} /></div>
    {tab === 'recordings' ? <Recorder about={about} /> : <div className="stack-l">
      {writing ? <Reflect practised={today} onDone={() => setWriting(false)} /> : <button type="button" className="btn main" style={{ width: 'fit-content' }} onClick={() => setWriting(true)}>Write about today</button>}
      {j.length > 4 && <Field label="Search"><input type="search" value={q} onChange={(e) => setQ(e.target.value)} /></Field>}
      {list.length ? <ul className="list">{list.map((e) => { const s = sessions.find((x) => x.id === e.session); return <li key={e.id} className="stack" style={{ padding: '1.2rem 0' }}><div className="row end"><h2>{day(e.t)}</h2><div className="row"><button type="button" className="btn quiet" onClick={() => setEdit(edit === e.id ? '' : e.id)}>{edit === e.id ? 'Done' : 'Edit'}</button><button type="button" className="btn quiet danger" onClick={() => { update((d) => ({ journal: d.journal.filter((x) => x.id !== e.id) })); toast('Entry deleted.', { label: 'Undo', run: () => update((d) => ({ journal: [...d.journal, e] })) }, 8000) }}>Delete</button></div></div>
        <p className="small dim">{s && `${s.title}, ${mins(s.sec)}. `}{e.practised}{e.practised && '. '}Hands {e.comfort}/5, motivation {e.motivation}/5.</p>
        {edit === e.id ? <div className="half">{PARTS.map(([k, t]) => <Field key={k} label={t}><textarea value={e[k] as string} onChange={(x) => update((d) => ({ journal: d.journal.map((y) => (y.id === e.id ? { ...y, [k]: x.target.value } : y)) }))} /></Field>)}</div> : <dl className="stack-s">{PARTS.filter(([k]) => e[k]).map(([k, t]) => <div key={k}><dt className="small dim">{t}</dt><dd style={{ whiteSpace: 'pre-wrap', maxWidth: '42rem' }}>{e[k] as string}</dd></div>)}</dl>}</li> })}</ul> : <p className="dim">{q ? 'Nothing matches.' : 'No entries yet. Sessions end with a short reflection, and it lands here with the details filled in.'}</p>}</div>}</>
}

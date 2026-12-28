import { useState } from 'react'
import { DemoView } from '../components/Guides'
import { A, Field, Head } from '../components/ui'
import { exerciseById, lessonById } from '../content/all'
import { GUIDES } from '../content/clinic'
import { Missing } from './Missing'

const STOP = new Set('my i the a is are when and to keep cannot can not it feel feels sound sounds do does with of in on am'.split(' '))
/** Ranks guides by how many meaningful words of a plain-language description they contain. */
export const search = (q: string) => {
  const w = q.toLowerCase().split(/[^a-z]+/).filter((x) => x.length > 1 && !STOP.has(x)).map((x) => x.replace(/(ing|ed|es|s)$/, ''))
  if (!w.length) return GUIDES
  return GUIDES.map((g) => { const t = `${g.title} ${g.words}`.toLowerCase(), b = `${g.causes} ${g.test} ${g.fix}`.toLowerCase(); return { g, n: w.reduce((a, x) => a + (t.includes(x) ? 3 : b.includes(x) ? 1 : 0), 0) } }).filter((x) => x.n >= Math.min(3, w.length)).sort((a, b) => b.n - a.n).map((x) => x.g)
}
export default function Clinic({ id }: { id?: string }) {
  const [q, setQ] = useState(''), g = id ? GUIDES.find((x) => x.id === id) : undefined
  if (id && !g) return <Missing what="guide" to="/clinic" />
  if (g) return <><Head title={g.title} crumb={<><A href="/clinic">Technique clinic</A> · {g.group}</>} /><div className="cols"><div className="stack-l"><section className="stack"><h2>Find out which it is</h2><ol className="steps">{g.test.map((t) => <li key={t}><span>{t}</span></li>)}</ol></section>{g.demo && <DemoView d={g.demo} />}<section className="stack"><h2>What to change</h2><ol className="steps">{g.fix.map((t) => <li key={t}><span>{t}</span></li>)}</ol></section>{g.stop && <p className="alert" role="note">{g.stop}</p>}</div>
    <aside className="stack-l"><section className="stack-s"><h3>Likely causes, most common first</h3><ul className="stack-s dim">{g.causes.map((c) => <li key={c}>{c}</li>)}</ul></section>{g.setup && <section className="stack-s note"><h3>It may be the guitar</h3><p>{g.setup}</p></section>}<section className="stack-s"><h3>Drills</h3>{g.ex.map((e) => exerciseById.has(e) && <A key={e} href={`/practice/x/${e}`}>{exerciseById.get(e)!.title}</A>)}</section><section className="stack-s"><h3>Lessons</h3>{g.lessons.map((e) => lessonById.has(e) && <A key={e} href={`/learn/${e}`}>{lessonById.get(e)!.title}</A>)}</section></aside></div></>
  const list = search(q), groups = q ? ['Best matches'] : [...new Set(GUIDES.map((x) => x.group))]
  return <div className="stack-l"><Head title="Technique clinic">Say what is wrong in your own words. This gives general guidance and cannot see you play, so it is no substitute for a teacher, a technician or a doctor.</Head><div style={{ maxWidth: '34rem' }}><Field label="What is happening?"><input type="search" value={q} autoFocus onChange={(e) => setQ(e.target.value)} placeholder="chords buzz when I change fast" /></Field></div>
    {groups.map((h) => <section key={h} className="stack-s"><h2>{h}</h2><ul className="list">{list.filter((x) => q || x.group === h).map((x) => <li key={x.id}><A className="item" style={{ gridTemplateColumns: 'minmax(0,1fr)' }} href={`/clinic/${x.id}`}><span><strong>{x.title}</strong><span className="small dim">Often: {x.causes[0].toLowerCase()}</span></span></A></li>)}</ul>{!list.length && <p className="dim">No match. Try the main word, such as “buzz”, “barre” or “tired”.</p>}</section>)}</div>
}

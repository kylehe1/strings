import { ArrowDown, ArrowUp, Play, Plus, Shuffle, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { ExerciseView } from '../components/Activity'
import { A, Field, Head, LEVELS, Range, Select, toast } from '../components/ui'
import { EXERCISES, PIECES, SKILLS, exerciseById, type SkillId } from '../content/all'
import { JAMS } from '../content/jams'
import { EAR } from '../lib/ear'
import { TEMPLATES, alternatives, makePlan, phaseNow, runsOf, type Item, type Plan } from '../lib/planner'
import { adviseTempo } from '../lib/skills'
import { uid, update, useStore } from '../store'
import { Missing } from './Missing'
import { begin } from './Session'

export default function Practice({ query }: { query: URLSearchParams }) {
  const d = useStore(), [minutes, setMinutes] = useState(+(query.get('m') ?? 0) || d.profile.minutes), [tpl, setTpl] = useState(''), [seed, setSeed] = useState(+(query.get('s') ?? 0) || d.sessions.length)
  const made = useMemo(() => makePlan(d, minutes, seed, tpl || undefined), [minutes, seed, tpl]) // eslint-disable-line
  const [items, setItems] = useState<{ from: Plan; list: Item[] } | null>(null), [skill, setSkill] = useState<SkillId | ''>(''), [phase, setPhase] = useState(-1), [q, setQ] = useState(''), [name, setName] = useState('')
  const list = items?.from === made ? items.list : made.items, set = (l: Item[]) => setItems({ from: made, list: l }), plan: Plan = { ...made, items: list, minutes: list.reduce((a, i) => a + i.min, 0) }
  const change = (i: number, p: Partial<Item>) => set(list.map((x, k) => (k === i ? { ...x, ...p } : x)))
  const swap = (i: number, by: number) => { const l = [...list], t = l[i + by]; if (!t) return; l[i + by] = l[i]; l[i] = t; set(l) }
  const add = (kind: Item['kind'], ref: string, title: string, skills: SkillId[], bpm?: number) => { set([...list, { id: uid(), kind, ref, title, min: 5, why: 'You added this.', skills, bpm }]); toast(`Added ${title} to the session.`) }
  const found = EXERCISES.filter((e) => (!skill || e.skills.includes(skill)) && (phase < 0 || e.phase === phase) && (!q || (e.title + e.why).toLowerCase().includes(q.toLowerCase())))
  return <div className="stack-l">
    <Head title="Practice">Shape today’s session, or go straight to a single exercise.</Head>
    <section className="stack"><div className="half"><Range label="Time" value={minutes} min={5} max={120} step={5} show={`${minutes} min`} onChange={setMinutes} /><Select label="Kind of session" value={tpl} onChange={setTpl} options={[['', 'Choose for me'], ...TEMPLATES.map((t) => [t.id, `${t.name}: ${t.about}`] as [string, string])]} /></div>
      <p className="dim">{plan.objective}</p>
      <ul className="list">{list.map((i, k) => { const alt = alternatives(i, phaseNow(d)); return <li key={i.id} className="item" style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}><span><strong>{i.title}</strong><span className="small dim">{i.why}</span></span>
        <span className="row" style={{ gap: '0.25rem' }}><input type="number" className="mono" min={1} max={60} value={i.min} aria-label={`Minutes for ${i.title}`} style={{ width: '4.6rem' }} onChange={(e) => { const v = Math.round(+e.target.value); if (v >= 1 && v <= 60) change(k, { min: v }) }} />
          {alt.length > 0 && <select aria-label={`Replace ${i.title}`} value="" style={{ width: '7rem' }} onChange={(e) => { const a = alt.find((x) => x.ref === e.target.value); if (a) { const x = exerciseById.get(a.ref) ?? PIECES.find((p) => p.id === a.ref); change(k, { ...a, why: 'You chose this.', skills: x?.skills ?? i.skills, bpm: x ? ('tab' in x && x.tab ? adviseTempo(runsOf(d.log, a.ref), x.bpm).bpm : undefined) : i.bpm }) } }}><option value="">Replace</option>{alt.map((a) => <option key={a.ref} value={a.ref}>{a.title}</option>)}</select>}
          <button type="button" className="btn icon quiet" aria-label={`Move ${i.title} earlier`} onClick={() => swap(k, -1)} disabled={!k}><ArrowUp /></button><button type="button" className="btn icon quiet" aria-label={`Move ${i.title} later`} onClick={() => swap(k, 1)} disabled={k === list.length - 1}><ArrowDown /></button><button type="button" className="btn icon quiet" aria-label={`Remove ${i.title}`} onClick={() => set(list.filter((_, x) => x !== k))}><X /></button></span></li> })}</ul>
      <div className="row"><button type="button" className="btn main big" disabled={!list.length} onClick={() => begin(plan)}><Play />Start {plan.minutes} min</button><button type="button" className="btn" onClick={() => setSeed(seed + 1)}><Shuffle />Regenerate</button>
        <Select label="Add" value="" onChange={(v) => { const [k, r] = v.split('|'); if (k === 'jam') { const j = JAMS.find((x) => x.id === r)!; add('jam', r, `Jam: ${j.title}`, ['improv'], j.bpm) } else if (k === 'ear') add('ear', r, `Ear: ${EAR.find((x) => x.id === r)!.name}`, ['ear']); else if (k === 'fretboard') add('fretboard', 'find', 'Find the note', ['fretboard']); else if (k === 'break') add('break', 'break', 'Rest', []); else if (k === 'free') add('free', 'free', 'Free play', ['improv']) }} options={[['', 'Something else…'], ['fretboard|find', 'Fretboard quiz'], ['break|', 'A break'], ['free|', 'Free play'], ...EAR.map((e) => [`ear|${e.id}`, `Ear: ${e.name}`] as [string, string]), ...JAMS.map((j) => [`jam|${j.id}`, `Jam: ${j.title}`] as [string, string])]} /></div>
      <form className="row" onSubmit={(e) => { e.preventDefault(); if (!name.trim()) return; update((x) => ({ routines: [...x.routines, { id: uid(), name: name.trim(), items: list }] })); setName(''); toast('Routine saved.') }}><input aria-label="Routine name" placeholder="Name this routine to keep it" value={name} style={{ maxWidth: '18rem' }} onChange={(e) => setName(e.target.value)} /><button className="btn" disabled={!name.trim()}>Save routine</button></form>
    </section>
    {d.routines.length > 0 && <section className="stack"><h2>Your routines</h2><ul className="list">{d.routines.map((r) => <li key={r.id} className="item" style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}><span><strong>{r.name}</strong><span className="small dim">{r.items.map((i) => i.title).join(', ')}</span></span><span className="row"><button type="button" className="btn" onClick={() => begin({ id: uid(), template: 'own', title: r.name, objective: '', minutes: r.items.reduce((a, i) => a + i.min, 0), items: r.items })}><Play />Start</button><button type="button" className="btn icon quiet" aria-label={`Delete ${r.name}`} onClick={() => { const old = d.routines; update(() => ({ routines: old.filter((x) => x.id !== r.id) })); toast(`Deleted ${r.name}.`, { label: 'Undo', run: () => update(() => ({ routines: old })) }) }}><X /></button></span></li>)}</ul></section>}
    <section className="stack"><h2>All exercises</h2><div className="half"><Field label="Search"><input type="search" value={q} onChange={(e) => setQ(e.target.value)} /></Field><Select label="Skill" value={skill} onChange={setSkill} options={[['', 'Every skill'], ...(Object.entries(SKILLS) as [SkillId, string][])]} /><Select label="Phase" value={phase} onChange={setPhase} options={[[-1, 'Every phase'], ...[...new Set(EXERCISES.map((e) => e.phase))].map((n) => [n, `Phase ${n}`] as [number, string])]} /></div>
      <p className="small dim" aria-live="polite">{found.length} exercises</p>
      <ul className="list">{found.map((e) => { const r = runsOf(d.log, e.id).filter((l) => !l.skipped); return <li key={e.id} className="item" style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}><A href={`/practice/x/${e.id}`} style={{ textDecoration: 'none' }}><strong>{e.title}</strong><span className="small dim">{LEVELS[e.level]} · {e.skills.map((s) => SKILLS[s].toLowerCase()).join(', ')}{r.length > 0 && ` · done ${r.length}×`}</span></A><button type="button" className="btn icon quiet" aria-label={`Add ${e.title} to the session`} onClick={() => e.chords ? add('changes', e.chords.join('>'), e.title, e.skills) : add('exercise', e.id, e.title, e.skills, e.tab ? adviseTempo(r, e.bpm).bpm : undefined)}><Plus /></button></li> })}</ul>{!found.length && <p className="dim">Nothing matches. Clear a filter.</p>}</section>
  </div>
}
export function ExercisePage({ id }: { id: string }) {
  const e = exerciseById.get(id), log = useStore((s) => s.log)
  if (!e) return <Missing what="exercise" to="/practice" />
  const a = adviseTempo(runsOf(log, id), e.bpm)
  return <><Head title={e.title} crumb={<A href="/practice">Practice</A>}><p className="small">{LEVELS[e.level]} · about {e.minutes} min · {e.skills.map((s) => SKILLS[s]).join(', ')}{e.tab && ` · start at ${a.bpm} BPM. ${a.why}`}</p></Head><ExerciseView id={id} bpm={e.tab ? a.bpm : undefined} /></>
}

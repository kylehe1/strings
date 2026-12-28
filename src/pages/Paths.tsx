import { A, Head } from '../components/ui'
import { PATHS } from '../content/paths'
import { currentLesson } from '../lib/planner'
import { update, useStore } from '../store'

export default function Paths() {
  const genres = useStore((s) => s.profile.genres), lessons = useStore((s) => s.lessons), tasks = useStore((s) => s.tasks), at = currentLesson({ lessons })?.phase.n ?? 9
  const fit = (g: string[]) => g.some((x) => genres.includes(x)), list = [...PATHS].sort((a, b) => +fit(b.genres) - +fit(a.genres))
  return <><Head title="Specialised paths" crumb={<A href="/learn">The course</A>}>Side roads into a style. They lean on the core course and never replace it. Paths that match your interests come first.</Head>
    <ul className="list">{list.map((p) => { const n = p.steps.filter((_, i) => tasks[`path:${p.id}:${i}`]).length; return <li key={p.id}><details><summary style={{ padding: '0.8rem 0' }}><span className="grow">{p.title}</span><span className="small dim" style={{ fontWeight: 500 }}>{n ? `${n} of ${p.steps.length}` : at < p.from ? `best after Phase ${p.from - 1}` : fit(p.genres) ? <span className="amber">For you</span> : ''}</span></summary>
      <div className="stack" style={{ padding: '0 0 1.6rem 1.5rem' }}><p style={{ maxWidth: '42rem' }}>{p.about}</p><ul className="stack-s">{p.steps.map((s, i) => { const k = `path:${p.id}:${i}`; return <li key={k} className="check" style={{ cursor: 'default' }}><input type="checkbox" id={k} checked={!!tasks[k]} onChange={(e) => update((d) => { const t = { ...d.tasks }; if (e.target.checked) t[k] = Date.now(); else delete t[k]; return { tasks: t } })} /><span><label htmlFor={k}>{s.do}</label> <A href={s.href} className="amber" style={{ whiteSpace: 'nowrap' }}>{s.link}</A></span></li> })}</ul><p className="note"><strong>Project.</strong> {p.project}</p></div></details></li> })}</ul></>
}

import { useState } from 'react'
import { JamPlayer } from '../components/JamPlayer'
import { saveRun } from '../components/Rate'
import { A, Head, Seg, toast } from '../components/ui'
import { JAMS } from '../content/jams'
import { STYLES } from '../lib/band'
import { mark } from '../store'
import { Missing } from './Missing'

export default function JamPage({ id }: { id?: string }) {
  const [style, setStyle] = useState(''), jam = id ? JAMS.find((j) => j.id === id) : undefined
  if (id && !jam) return <Missing what="track" to="/jam" />
  if (jam) return <><Head title={jam.title} crumb={<A href="/jam">Jam room</A>}>{jam.tip}</Head><JamPlayer jam={jam} onRun={(r) => { saveRun('jam', jam.id, r); if (r.sec > 30) toast('Saved to your practice time. Did you improvise?', { label: 'Yes', run: () => mark('improvise') }, 9000) }} /></>
  const styles = [...new Set(JAMS.map((j) => j.style))]
  return <div className="stack-l"><Head title="Jam room">A small band, generated in your browser. Change the key, tempo, chords and mix of any track.</Head><Seg label="Style" value={style} onChange={setStyle} options={[['', 'All'] as [string, string], ...styles.map((s) => [s, STYLES[s].name] as [string, string])]} />
    <ul className="list">{JAMS.filter((j) => !style || j.style === style).map((j) => <li key={j.id}><A className="item" style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }} href={`/jam/${j.id}`}><span><strong>{j.title}</strong><span className="small dim">{STYLES[j.style].name} in {j.key} {j.mode} · <span className="mono">{j.bars.length > 44 ? `${j.bars.slice(0, 42)}…` : j.bars}</span></span></span><span className="mono small dim">{j.bpm} · {j.meter.join('/')}</span></A></li>)}</ul></div>
}

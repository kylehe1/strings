import { Check, Play, Square } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { now, silence, strum, wake } from '../lib/audio'
import { drum } from '../lib/audio'
import { chord, chordMidi } from '../lib/chords'
import { hardChanges } from '../lib/planner'
import { Transport } from '../lib/transport'
import { addLog, mark, useStore } from '../store'
import { ChordBox } from './ChordBox'
import { Range, Seg, Tempo, day, fail, mmss, plural, useFrame, useKeys } from './ui'

const group = {}
export const ChangeTrainer = ({ names, onLogged }: { names: string[]; onLogged?: () => void }) => {
  const log = useStore((s) => s.log), clickSound = useStore((s) => s.settings.clickSound)
  const [mode, setMode] = useState<'minute' | 'tempo'>('minute')
  const [bpm, setBpm] = useState(60), [beats, setBeats] = useState(4), [hearIt, setHear] = useState(false)
  const [on, setOn] = useState(false), [beat, setBeat] = useState(-1), [n, setN] = useState(0), [left, setLeft] = useState(60), [done, setDone] = useState(false), [clean, setClean] = useState(0)
  const tr = useRef<Transport | null>(null), end = useRef(0), began = useRef(0), live = useRef({ beats, hearIt }); live.current = { beats, hearIt }
  const ref = names.join('>'), past = log.filter((l) => l.ref === ref && l.perMin !== undefined), pb = Math.max(0, ...past.map((l) => l.perMin!))
  const chords = names.map(chord), step = mode === 'tempo' ? Math.max(0, Math.floor(beat / beats)) : n
  const cur = chords[step % chords.length], next = chords[(step + 1) % chords.length], until = beat < 0 ? beats : beats - (((beat % beats) + beats) % beats)

  const stop = (finished = false) => {
    tr.current?.stop(); tr.current = null; silence(group); setOn(false); setBeat(-1)
    if (finished || now() - began.current > 8) setDone(true)
  }
  const start = async () => {
    try { await wake() } catch (e) { fail(e); return }
    setDone(false); setN(0); setClean(0); setLeft(60); setOn(true)
    began.current = now() + 3; end.current = now() + 63
    if (mode === 'tempo') {
      began.current = now()
      tr.current = new Transport(bpm, (a, b, time) => { for (let x = Math.ceil(a - 1e-6); x < b - 1e-6; x++) { const k = ((x % live.current.beats) + live.current.beats) % live.current.beats; drum(`${clickSound}${k ? '' : 'Hi'}` as 'click', time(x), 0.7, 'click', group); if (!k && x >= 0 && live.current.hearIt) strum(chordMidi(chords[Math.floor(x / live.current.beats) % chords.length]), time(x), 1.6, { group }) } })
      tr.current.start(-4)
    } else { [0, 1, 2].forEach((i) => drum('click', now() + 0.05 + i, 0.8, 'click', group)); drum('clickHi', now() + 3.05, 1, 'click', group) }
  }
  useEffect(() => () => { tr.current?.stop(); silence(group) }, [])
  useFrame(() => { if (mode === 'tempo') setBeat(Math.floor((tr.current?.beat() ?? 0) + 1e-3)); else { const l = end.current - now(); setLeft(Math.ceil(l)); if (l <= 0) { drum('clickHi', now(), 1, 'click', group); setTimeout(() => stop(true)) } } }, on)
  const count = () => { if (on && mode === 'minute' && left <= 60) setN((x) => x + 1) }
  useKeys({ ' ': () => (on ? (mode === 'minute' ? count() : stop()) : void start()), Enter: count })
  const save = () => {
    const changes = mode === 'minute' ? n : Math.max(0, Math.floor(((now() - began.current) * bpm) / 60 / beats) - 1), perMin = mode === 'minute' ? n : Math.round(bpm / beats)
    addLog({ kind: 'changes', ref, sec: mode === 'minute' ? 60 : Math.min(600, now() - began.current), perMin, n: changes, acc: clean / 100, bpm: mode === 'tempo' ? bpm : undefined, src: 'self' })
    if (clean >= 75 && perMin >= 15) mark('change'); if (clean >= 75) mark('chord')
    setDone(false); onLogged?.()
  }
  const slow = hardChanges(log).filter((h) => h.pair !== ref).slice(0, 3)
  return <div className="stack">
    <div className="ctl"><Seg label="Trainer mode" value={mode} onChange={(m) => { stop(); setDone(false); setMode(m) }} options={[['minute', 'One-minute count'], ['tempo', 'In time']] as const} />{mode === 'tempo' && <><Tempo value={bpm} onChange={(v) => { setBpm(v); tr.current?.setBpm(v) }} /><Seg label="Beats per chord" value={beats} onChange={setBeats} options={[[8, '8 beats'], [4, '4'], [2, '2'], [1, '1']] as const} /></>}</div>
    <div className="row" style={{ justifyContent: 'center', gap: 'clamp(1rem, 6vw, 4rem)' }} aria-live="off">
      <figure style={{ textAlign: 'center' }}><figcaption className="small dim">Now</figcaption><strong style={{ fontSize: '2rem' }}>{cur.name}</strong><ChordBox v={cur} w={190} /></figure>
      <div className="stack" style={{ textAlign: 'center', minWidth: '6rem' }}><span className="readout" style={{ fontSize: '3.4rem' }}>{mode === 'minute' ? (on ? (left > 60 ? left - 60 : mmss(left)) : '1:00') : on ? (beat < 0 ? -beat : until) : beats}</span><span className="small dim">{mode === 'minute' ? (on && left > 60 ? 'get ready' : `${n} changes`) : 'beats to change'}</span></div>
      <figure style={{ textAlign: 'center', opacity: 0.62 }}><figcaption className="small dim">Next</figcaption><strong style={{ fontSize: '1.4rem' }}>{next.name}</strong><ChordBox v={next} w={132} /></figure>
    </div>
    <div className="ctl" style={{ justifyContent: 'center' }}>{!on ? <button type="button" className="btn main big" onClick={() => void start()}><Play />Start</button> : <>{mode === 'minute' && <button type="button" className="btn main big" onClick={count} disabled={left > 60}><Check />Count a change</button>}<button type="button" className="btn big" onClick={() => stop()}><Square />Stop</button></>}
      {mode === 'tempo' && <label className="check"><input type="checkbox" checked={hearIt} onChange={(e) => setHear(e.target.checked)} />Hear the chords</label>}</div>
    <p className="small dim" style={{ textAlign: 'center' }}>{mode === 'minute' ? 'Strum once per chord and count each change with Space or the button. Slow and clean beats fast and muted.' : 'Strum on beat 1 and let the chord ring. Move on the last beat, not after it.'}</p>
    {done && <div className="note fade stack"><h3>{mode === 'minute' ? `${plural(n, 'change')} in a minute${n > pb && past.length ? '. Your best yet' : ''}` : 'How clean was that?'}</h3><Range label="How many rang clearly? Your own judgement; chords are not measured." value={clean} min={0} max={100} step={5} show={`${clean}%`} onChange={setClean} /><button type="button" className="btn main" style={{ width: 'fit-content' }} onClick={save}>Save result</button></div>}
    {past.length > 0 && <p className="small dim">Best: <span className="mono">{pb}</span> a minute. Recent: {past.slice(-4).reverse().map((l) => `${l.perMin} (${Math.round((l.acc ?? 0) * 100)}% clean, ${day(l.t)})`).join(' · ')}</p>}
    {slow.length > 0 && <p className="small dim">Work on next: {slow.map((h) => `${h.pair.replaceAll('>', ' to ')} (${h.perMin})`).join(', ')}.</p>}
  </div>
}

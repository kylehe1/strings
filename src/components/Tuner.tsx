import { Mic, MicOff } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { note, wake } from '../lib/audio'
import { type Heard, listen, micError, setMicOptions } from '../lib/mic'
import { STRINGS, freq, midiAt, midiName, octave, pcName } from '../lib/theory'
import { mark, setSettings, useStore } from '../store'
import { Range, Seg, Term, fail } from './ui'

const zone = (c: number) => (c < -20 ? ['Well flat', 'Tighten', 'bad'] : c < -5 ? ['Slightly flat', 'Tighten a touch', 'amber'] : c <= 5 ? ['In tune', 'Leave it', 'good'] : c <= 20 ? ['Slightly sharp', 'Loosen a touch', 'amber'] : ['Well sharp', 'Loosen, then come back up', 'bad'])

export const Tuner = ({ small }: { small?: boolean }) => {
  const s = useStore((x) => x.settings)
  const [mode, setMode] = useState<'guitar' | 'chromatic'>('guitar')
  const [string, setString] = useState(0)
  const [on, setOn] = useState(false)
  const [err, setErr] = useState('')
  const [h, setH] = useState<Heard | null>(null)
  const [ok, setOk] = useState<number[]>([])
  const [quiet, setQuiet] = useState(false)
  const stop = useRef<(() => void) | null>(null), needle = useRef<SVGGElement>(null), last = useRef(0), steady = useRef({ s: 0, n: 0 }), shown = useRef(0), closed = useRef(false)
  const pick = useRef({ mode, string }); pick.current = { mode, string }

  const targetFor = (midi: number) => {
    const { mode: m, string: str } = pick.current
    if (m === 'chromatic') return { s: 0, midi: Math.round(midi) }
    const near = str || STRINGS.reduce((a, b) => (Math.abs(midiAt(b, 0) - midi) < Math.abs(midiAt(a, 0) - midi) ? b : a))
    return { s: near, midi: midiAt(near, 0) }
  }
  const off = () => { stop.current?.(); stop.current = null; setOn(false); setH(null) }
  const start = async () => {
    setErr(''); setQuiet(false); last.current = performance.now(); closed.current = false
    try {
      const leave = await listen((x) => {
        const t = performance.now()
        if (x.midi !== null) {
          last.current = t; setQuiet(false)
          const g = targetFor(x.midi), c = Math.max(-50, Math.min(50, (x.midi - g.midi) * 100))
          shown.current += (c - shown.current) * 0.3
          needle.current?.setAttribute('transform', `translate(${shown.current * 5.6} 0)`)
          if (g.s && Math.abs((x.midi - g.midi) * 100) <= 5) { const k = steady.current; if (k.s === g.s) k.n++; else steady.current = { s: g.s, n: 1 }; if (steady.current.n === 18) setOk((o) => (o.includes(g.s) ? o : [...o, g.s])) } else steady.current.n = 0
          setH(x)
        } else {
          if (t - last.current > 6000) setQuiet(true)
          // Hold the last reading briefly so it can be read from across the room.
          setH((p) => (p?.midi != null && t - last.current < 1800 ? { ...p, rms: x.rms } : x))
        }
      }, { deviceId: s.input || undefined, gate: s.gate, headphones: false, a4: s.a4, minHz: 60 })
      if (closed.current) leave(); else { stop.current = leave; setOn(true) }
    } catch (e) { setErr(micError(e)) }
  }
  useEffect(() => () => { closed.current = true; stop.current?.() }, [])
  useEffect(() => { if (ok.length === 6) mark('tuned') }, [ok])
  const tone = (n: number) => { void wake().then((c) => note({ midi: midiAt(n, 0), when: c.currentTime + 0.02, dur: 3 })).catch(fail) }
  const g = h?.midi != null ? targetFor(h.midi) : null, cents = g && h?.midi != null ? Math.round((h.midi - g.midi) * 100) : 0
  const z = zone(cents), far = Math.abs(cents) > 50

  return <div className="tuner">
    <div className="row"><button type="button" className={`btn big ${on ? '' : 'main'}`} onClick={() => (on ? off() : void start())}>{on ? <MicOff /> : <Mic />}{on ? 'Stop listening' : 'Start tuner'}</button>
      <Seg label="Tuner mode" value={mode} onChange={setMode} options={[['guitar', 'Guitar'], ['chromatic', 'Chromatic']] as const} /></div>
    {err && <p className="alert" role="alert">{err} You can still tune by ear with the string buttons below.</p>}
    <div className="readout" style={small ? { fontSize: '4.5rem' } : undefined} aria-live="off">{g ? <>{pcName(g.midi)}<span style={{ fontSize: '0.4em' }} className="dim">{octave(g.midi)}</span></> : <span className="faint">–</span>}</div>
    <div className="meter"><svg viewBox="-300 0 600 74" width="100%" role="img" aria-label={g ? `${cents} cents, ${z[0]}` : 'Tuning meter, waiting for a note'}>
      <rect x="-28" y="6" width="56" height="44" rx="4" fill={g && z[2] === 'good' && !far ? '#2f5a45' : '#242423'} />
      {Array.from({ length: 21 }, (_, i) => (i - 10) * 5).map((c) => <line key={c} x1={c * 5.6} x2={c * 5.6} y1={c % 25 ? 22 : 12} y2="48" stroke={c ? '#5a5750' : '#f4f1ea'} strokeWidth={c ? 1.5 : 2.5} />)}
      <text x="-292" y="70" fontSize="15" fill="#aaa69c">♭ flat</text><text x="292" y="70" fontSize="15" fill="#aaa69c" textAnchor="end">sharp ♯</text>
      <g ref={needle} opacity={g ? 1 : 0.25}><path d="M-9 0h18l-9 12z" fill="#f5a442" /><line y1="4" y2="54" stroke="#f5a442" strokeWidth="4" /></g>
    </svg></div>
    <p aria-live="polite" style={{ minHeight: '1.8em', fontSize: '1.15rem' }}>{g ? far ? <strong>{cents > 0 ? 'Much too high' : 'Much too low'} for string {g.s}. {cents > 0 ? 'Loosen' : 'Tighten slowly'}.</strong> : <><strong className={z[2]}>{z[0]}</strong> <span className="dim">{z[1]}</span></> : <span className="dim">{on ? 'Pluck one string and let it ring.' : 'Press start, or tap a string to hear it.'}</span>}</p>
    <p className="mono small dim">{h?.midi != null ? <>{freq(h.midi, s.a4).toFixed(1)} Hz · {cents > 0 ? '+' : ''}{cents} <Term k="cents" /></> : ' '}</p>
    <div className="level" role="meter" aria-label="Signal strength" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(Math.min(1, (h?.rms ?? 0) * 6) * 100)}><i style={{ transform: `scaleX(${Math.min(1, (h?.rms ?? 0) * 6)})` }} /></div>
    <div className="strings">{[6, 5, 4, 3, 2, 1].map((n) => <button key={n} type="button" className={ok.includes(n) ? 'ok' : ''} aria-pressed={string === n} aria-label={`String ${n}, ${midiName(midiAt(n, 0))}${ok.includes(n) ? ', tuned' : ''}: hear it and tune to it`} onClick={() => { setMode('guitar'); setString(string === n && on ? 0 : n); tone(n) }}><span className="mono" style={{ fontSize: '1.2rem', fontWeight: 650 }}>{pcName(midiAt(n, 0))}{ok.includes(n) ? ' ✓' : ''}</span><span className="small dim">{n}</span></button>)}</div>
    <p className="small dim">{string ? `Locked to string ${string}. Tap it again while listening to go back to automatic.` : 'Automatic string choice. Tap a string to hear its pitch and lock onto it.'}</p>
    {quiet && <div className="alert info" style={{ textAlign: 'left' }}><strong>No clear note yet.</strong> Turn the guitar’s volume up, move the microphone nearer the amp, pluck one string at a time, or lower the noise threshold below. If the level bar never moves, choose another input in Settings.</div>}
    {!small && <div className="half" style={{ width: '100%', maxWidth: '40rem', textAlign: 'left' }}>
      <Range label="A4 reference" value={s.a4} min={430} max={450} show={`${s.a4} Hz`} onChange={(a4) => { setSettings({ a4 }); setMicOptions({ a4 }) }} />
      <Range label="Noise threshold" value={Math.round(s.gate * 1000)} min={1} max={40} onChange={(v) => { setSettings({ gate: v / 1000 }); setMicOptions({ gate: v / 1000 }) }} />
    </div>}
    <p className="small faint">Sound is analysed on this device and never uploaded.</p>
  </div>
}

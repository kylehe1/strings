import { Mic, Square } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Fretboard } from '../components/Fretboard'
import { Metronome } from '../components/Metronome'
import { Tuner } from '../components/Tuner'
import { A, Head, Range, Select, fail, useFrame } from '../components/ui'
import { drum, now, outputDelay, play, wake } from '../lib/audio'
import { type Heard, listen, micError } from '../lib/mic'
import { vibrato } from '../lib/pitch'
import { freq, midiAt, midiName, places } from '../lib/theory'
import { addLog, mark, setSettings, useStore } from '../store'
import { Missing } from './Missing'

const useMic = (f: (h: Heard) => void) => {
  const s = useStore((x) => x.settings), [on, setOn] = useState(false), [err, setErr] = useState(''), stop = useRef<(() => void) | null>(null), ref = useRef(f); ref.current = f
  const off = () => { stop.current?.(); stop.current = null; setOn(false) }
  const start = async () => { setErr(''); try { stop.current = await listen((h) => ref.current(h), { deviceId: s.input || undefined, gate: s.gate, headphones: s.headphones, a4: s.a4 }); setOn(true) } catch (e) { setErr(micError(e)) } }
  useEffect(() => () => { stop.current?.() }, [])
  return { on, err, start, off, button: <><button type="button" className={`btn big ${on ? '' : 'main'}`} onClick={() => (on ? off() : void start())}>{on ? <Square /> : <Mic />}{on ? 'Stop' : 'Listen'}</button>{err && <p className="alert" role="alert">{err}</p>}</> }
}
type Trace = { t: number; midi: number }[]
/** Scrolling pitch line drawn straight to canvas so it keeps up with the microphone. */
const Graph = ({ trace, lines, centre, span, on }: { trace: React.RefObject<Trace>; lines: { midi: number; label: string; strong?: boolean }[]; centre: number; span: number; on: boolean }) => {
  const c = useRef<HTMLCanvasElement>(null)
  const draw = () => {
    const el = c.current
    if (!el) return
    const w = el.clientWidth, h = el.clientHeight, r = devicePixelRatio || 1
    if (el.width !== w * r) { el.width = w * r; el.height = h * r }
    const g = el.getContext('2d')!, y = (m: number) => h / 2 - ((m - centre) / span) * h, t1 = now(), x = (t: number) => w - 70 - ((t1 - t) / 5) * (w - 70)
    g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h); g.font = '12px "JetBrains Mono Variable", monospace'
    for (const l of lines) { g.strokeStyle = l.strong ? '#6fcf9f' : '#5a5750'; g.lineWidth = l.strong ? 2 : 1; g.setLineDash(l.strong ? [] : [4, 5]); g.beginPath(); g.moveTo(0, y(l.midi)); g.lineTo(w, y(l.midi)); g.stroke(); g.fillStyle = '#aaa69c'; g.fillText(l.label, w - 64, y(l.midi) - 5) }
    g.setLineDash([]); g.strokeStyle = '#f5a442'; g.lineWidth = 3; g.lineJoin = 'round'; g.beginPath()
    let last = -9
    for (const p of trace.current) { if (p.t < t1 - 5) continue; if (p.t - last > 0.12) g.moveTo(x(p.t), y(p.midi)); else g.lineTo(x(p.t), y(p.midi)); last = p.t }
    g.stroke()
  }
  useFrame(draw, on); useEffect(draw)
  return <canvas ref={c} className="panel" style={{ width: '100%', height: '17rem', padding: 0 }} role="img" aria-label="Your pitch over the last five seconds" />
}

const Bend = () => {
  const [s, setS] = useState(2), [f, setF] = useState(8), [size, setSize] = useState(2), [kind, setKind] = useState<'up' | 'pre'>('up'), a4 = useStore((x) => x.settings.a4)
  const trace = useRef<Trace>([]), [res, setRes] = useState<{ peak: number; start: number; hold: number; back: boolean }[]>([]), cur = useRef<Trace>([]), base = midiAt(s, f), target = base + size
  const m = useMic((h) => {
    const settle = () => {
      const c = cur.current; cur.current = []
      const v = c.slice(3); if (v.length < 14) return
      const top = [...v].map((p) => p.midi).sort((a, b) => b - a).slice(2, 8), peak = top.reduce((a, b) => a + b, 0) / top.length
      if (peak < base + 0.35 || peak > target + 1.5) return
      const near = v.filter((p) => Math.abs(p.midi - target) < 0.2)
      const r = { peak: Math.round((peak - target) * 100), start: Math.round((v[0].midi - base) * 100), hold: near.length > 1 ? near.at(-1)!.t - near[0].t : 0, back: v.at(-1)!.midi < base + 0.35 }
      setRes((x) => [r, ...x].slice(0, 8))
      if (Math.abs(r.peak) <= 15 && size === 2) mark('bend')
    }
    if (h.onset) settle()
    if (h.raw !== null && Math.abs(h.raw - base) < 5) { trace.current.push({ t: h.t, midi: h.raw }); cur.current.push({ t: h.t, midi: h.raw }); if (trace.current.length > 600) trace.current.splice(0, 200) } else if (cur.current.length && h.t - cur.current.at(-1)!.t > 0.25) settle()
  })
  const save = () => { const good = res.filter((r) => Math.abs(r.peak) <= 20).length; addLog({ kind: 'exercise', ref: '7-bend-target', sec: res.length * 5, acc: good / res.length, n: res.length, src: 'mic' }); setRes([]) }
  return <div className="stack"><div className="half"><Select label="String" value={s} onChange={setS} options={[[1, '1 (E)'], [2, '2 (B)'], [3, '3 (G)']]} /><Range label="Fret" value={f} min={3} max={15} onChange={setF} /><Select label="How far" value={size} onChange={setSize} options={[[1, 'Half step (one fret)'], [2, 'Whole step (two frets)'], [3, 'Step and a half']]} /><Select label="Kind" value={kind} onChange={setKind} options={[['up', 'Bend up, hold, release'], ['pre', 'Pre-bend: bend first, then pick']]} /></div>
    <div className="row"><button type="button" className="btn" onClick={() => void play(target, { dur: 2 }).catch(fail)}>Hear the target ({midiName(target)})</button><button type="button" className="btn" onClick={() => void play(base, { bend: size, bendKind: kind, dur: 2.4 }).catch(fail)}>Hear it bent</button>{m.button}</div>
    <Graph trace={trace} on={m.on} centre={base + size / 2} span={size + 2.4} lines={[{ midi: base, label: midiName(base) }, { midi: target, label: midiName(target), strong: true }]} />
    <p className="dim small">Play fret {f + size} on the same string first and memorise it. Then fret {f} and bend until it matches. Green is the target at {freq(target, a4).toFixed(1)} Hz.</p>
    {res.length > 0 && <><ul className="list" aria-live="polite">{res.map((r, i) => <li key={res.length - i} className="row end small" style={{ padding: '0.5rem 0' }}><strong className={Math.abs(r.peak) <= 15 ? 'good' : ''}>{Math.abs(r.peak) <= 15 ? 'On target' : r.peak < 0 ? `${-r.peak} cents short` : `${r.peak} cents over`}</strong><span className="dim">held {r.hold.toFixed(1)} s{r.back ? ', released to the start' : ''}{kind === 'up' && Math.abs(r.start) > 25 ? `, started ${Math.abs(r.start)} cents ${r.start > 0 ? 'high' : 'low'}` : ''}</span></li>)}</ul><button type="button" className="btn" style={{ width: 'fit-content' }} onClick={save}>Save these {res.length}</button></>}
    <p className="small faint">The graph shows pitch only. It cannot see which fingers support the bend.</p></div>
}
const Vibrato = () => {
  const trace = useRef<Trace>([]), [v, setV] = useState<ReturnType<typeof vibrato>>(null), [centre, setCentre] = useState(64), tick = useRef(0)
  const m = useMic((h) => {
    if (h.onset) trace.current = trace.current.slice(-1)
    if (h.raw !== null) { trace.current.push({ t: h.t, midi: h.raw }); if (trace.current.length > 400) trace.current.splice(0, 100) }
    if (h.t - tick.current > 0.3) { tick.current = h.t; const w = trace.current.filter((p) => p.t > h.t - 2 && p.t < h.t + 1); if (w.length > 20) { const r = vibrato(w); if (r) { setV(r); setCentre(Math.round(r.centre)) } else setCentre(Math.round(w.at(-1)!.midi)) } }
  })
  return <div className="stack"><div className="row">{m.button}</div><Graph trace={trace} on={m.on} centre={centre} span={2.2} lines={[{ midi: centre, label: midiName(centre), strong: true }, { midi: centre + 0.5, label: '+50 cents' }, { midi: centre - 0.5, label: '−50 cents' }]} />
    {v ? <dl className="half" aria-live="off">{[['Width', `${v.widthCents} cents`, v.widthCents < 15 ? 'Subtle, close to a shimmer.' : v.widthCents < 50 ? 'Moderate and vocal.' : 'Wide, a blues-rock sound.'], ['Speed', `${v.rate.toFixed(1)} per second`, v.rate < 4 ? 'Slow and heavy.' : v.rate < 6.5 ? 'Near a singer’s natural speed.' : 'Fast and intense.'], ['Steadiness', `${Math.round(v.steadiness * 100)}%`, v.steadiness > 0.8 ? 'Even pulses.' : 'Uneven. Slow down and count the pulses.']].map(([a, b, c]) => <div key={a}><dt className="small dim">{a}</dt><dd className="readout" style={{ fontSize: '1.7rem' }}>{b}</dd><dd className="small dim">{c}</dd></div>)}</dl> : <p className="dim">Hold a note and add vibrato for two seconds.</p>}
    <p className="note">Guitar vibrato is a chain of tiny bends, so it mostly rises above the note and returns, where violin vibrato rocks around it. There is no correct shape here. Aim for one you chose on purpose and can repeat.</p></div>
}
const Free = () => {
  const [h, setH] = useState<Heard | null>(null), hold = useRef(0), m = useMic((x) => { if (x.midi !== null) { hold.current = x.t; setH(x) } else if (x.t - hold.current > 1.2) setH(null) }), n = h?.midi != null ? Math.round(h.midi) : null
  return <div className="stack"><div className="row">{m.button}</div><div className="tuner"><div className="readout">{n !== null ? midiName(n) : '–'}</div><p className="mono dim">{n !== null && h?.midi != null ? `${freq(h.midi).toFixed(1)} Hz · ${Math.round((h.midi - n) * 100)} cents · ${Math.round(h.confidence * 100)}% confident` : 'Play any single note'}</p></div>
    <Fretboard to={15} marks={n !== null ? places((x) => x === n, 0, 15).map((p) => ({ s: p.s, f: p.f, role: 'live' as const, label: midiName(p.midi).replace(/\d/, '') })) : []} label="Every place the detected pitch exists" /><p className="small dim">The same pitch lives in several places, so all of them light up. A microphone cannot tell which one you used. Chords confuse it: play one string at a time.</p></div>
}
const Latency = () => {
  const s = useStore((x) => x.settings), [st, setSt] = useState(''), [n, setN] = useState(0), hits = useRef<number[]>([]), start = useRef(0)
  const m = useMic((h) => { if (!h.onset || !start.current) return; const b = (h.t - start.current) / 0.75, near = Math.round(b); if (near < 4 || near > 15) return; const off = (b - near) * 750; if (Math.abs(off) < 330) { hits.current.push(off); setN(hits.current.length) } })
  const run = async () => { try { const c = await wake(); hits.current = []; setN(0); setSt('Four clicks to get ready, then pluck a muted string exactly with the next twelve.'); if (!m.on) await m.start(); const t = c.currentTime + 0.4; start.current = t; for (let i = 0; i < 16; i++) drum(i % 4 ? 'click' : 'clickHi', t + i * 0.75, 0.8, 'click'); setTimeout(() => { const a = [...hits.current].sort((x, y) => x - y); m.off(); start.current = 0; if (a.length < 6) { setSt(`Only ${a.length} plucks were clear. Use headphones so the click is not picked up, then try again.`); return } const med = Math.round(a[a.length >> 1]), spread = Math.round(a[Math.floor(a.length * 0.8)] - a[Math.floor(a.length * 0.2)]); if (spread > 90) { setSt(`Your plucks were spread over ${spread} ms, too wide to trust. Try again.`); return } setSettings({ latencyMs: med }); setSt(`Saved: ${med} ms. Timing feedback now allows for it.`) }, (0.4 + 16 * 0.75) * 1000) } catch (e) { fail(e) } }
  return <div className="stack"><p>Speakers, wireless headphones and microphones all add delay. This measures yours, so “slightly late” means you and not your equipment.</p><p className="small dim">Current: <span className="mono">{s.latencyMs} ms</span>. Browser output delay: <span className="mono">{Math.round(outputDelay() * 1000)} ms</span>. Bluetooth is often above 150 ms and can drift, so use a cable for timing work.</p><div className="row"><button type="button" className="btn main big" onClick={() => void run()}>Calibrate (15 seconds)</button>{n > 0 && <span className="mono">{n} heard</span>}</div>{st && <p aria-live="polite" className="note">{st}</p>}{m.err && <p className="alert" role="alert">{m.err}</p>}<Range label="Or set it by hand" value={s.latencyMs} min={-50} max={400} show={`${s.latencyMs} ms`} onChange={(latencyMs) => setSettings({ latencyMs })} /></div>
}
const TOOLS = [['tuner', 'Tuner'], ['metronome', 'Metronome'], ['bend', 'Bends'], ['vibrato', 'Vibrato'], ['listen', 'Note detector'], ['latency', 'Latency']] as const
export default function Tools({ id = 'tuner' }: { id?: string }) {
  if (!TOOLS.some(([k]) => k === id)) return <Missing what="tool" to="/tools" />
  return <div className="stack-l"><Head title={TOOLS.find(([k]) => k === id)![1]} /><nav className="seg" aria-label="Tools" style={{ justifySelf: 'start', marginTop: '-1.5rem' }}>{TOOLS.map(([k, t]) => <A key={k} href={k === 'tuner' ? '/tools' : `/tools/${k}`} className="btn quiet" style={k === id ? { color: 'var(--text)', background: 'var(--raised)' } : undefined} aria-current={k === id ? 'page' : undefined}>{t}</A>)}</nav>
    {id === 'tuner' ? <Tuner /> : id === 'metronome' ? <Metronome /> : id === 'bend' ? <Bend /> : id === 'vibrato' ? <Vibrato /> : id === 'listen' ? <Free /> : <Latency />}</div>
}

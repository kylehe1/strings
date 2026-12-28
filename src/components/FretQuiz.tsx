import { Mic } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { play } from '../lib/audio'
import { listen, micError } from '../lib/mic'
import { INTERVALS, STRINGS, midiAt, midiName, mod, pcName, places } from '../lib/theory'
import { addLog, answer, get, pickCard, useStore } from '../store'
import { Fretboard, type Mark } from './Fretboard'
import { Range, Select, Seg, useKeys } from './ui'

export const QUIZZES = [['find', 'Find the note'], ['name', 'Name the note'], ['all', 'Find every one'], ['octave', 'Find the octave'], ['same', 'Same pitch, new place'], ['interval', 'Name the interval'], ['shape', 'Spot the shape'], ['move', 'Move a melody'], ['play', 'Play it on your guitar']] as const
export type QuizId = (typeof QUIZZES)[number][0]
interface Q { ask: string; key?: string; marks: Mark[]; ok: (s: number, f: number) => boolean; need: number; options?: string[]; answer: string; seq?: number[]; show: Mark[]; range?: [number, number] }
const any = <X,>(a: X[]) => a[Math.floor(Math.random() * a.length)]
const plain = (m: number) => pcName(m)
const SHAPES: [string, [number, number][]][] = [['Octave, two strings over', [[0, 0], [2, 2]]], ['Fifth: a power chord', [[0, 0], [1, 2]]], ['Fourth, same fret', [[0, 0], [1, 0]]], ['Major third', [[0, 0], [1, -1]]], ['Minor third', [[0, 0], [0, 3]]]]

export const FretQuiz = ({ start = 'find', onRound }: { start?: QuizId; onRound?: () => void }) => {
  const settings = useStore((s) => s.settings)
  const [id, setId] = useState<QuizId>(start), [string, setString] = useState(0), [lo, setLo] = useState(0), [hi, setHi] = useState(5), [sharps, setSharps] = useState(false), [timed, setTimed] = useState(0)
  const [q, setQ] = useState<Q | null>(null), [found, setFound] = useState<Mark[]>([]), [state, setState] = useState<'ask' | 'right' | 'wrong'>('ask'), [n, setN] = useState(0), [right, setRight] = useState(0), [avg, setAvg] = useState(0), [left, setLeft] = useState(0), [err, setErr] = useState('')
  const t0 = useRef(0), began = useRef(0), times = useRef<number[]>([]), tally = useRef({ n: 0, right: 0 }), last = useRef<string>(undefined), leave = useRef<(() => void) | null>(null), cur = useRef({ q, state }), held = useRef(0), clock = useRef<ReturnType<typeof setInterval>>(undefined), auto = useRef<ReturnType<typeof setTimeout>>(undefined)
  cur.current = { q, state }
  const strings = string ? [string] : STRINGS

  const make = (): Q => {
    const spots = strings.flatMap((s) => Array.from({ length: hi - lo + 1 }, (_, i) => [s, lo + i] as const)).filter(([s, f]) => sharps || !plain(midiAt(s, f)).includes('♯'))
    const key = pickCard(spots.map(([s, f]) => `note:${s}:${f}`), get().cards, last.current); last.current = key
    const [, s, f] = key.split(':').map(Number), m = midiAt(s, f), at: Mark = { s, f, role: 'root', label: '?' }, solved: Mark = { s, f, role: 'good', label: plain(m) }
    const inside = (p: { s: number; f: number }) => !(p.s === s && p.f === f)
    switch (id) {
      case 'name': return { key, ask: 'What note is this?', marks: [at], ok: () => false, need: 0, options: Array.from({ length: 12 }, (_, i) => plain(i)).filter((x) => sharps || !x.includes('♯')), answer: plain(m), show: [solved] }
      case 'all': { const all = places((x) => mod(x - m, 12) === 0, lo, hi, strings); return { ask: `Find every ${plain(m)} between frets ${lo} and ${hi}. There ${all.length === 1 ? 'is 1' : `are ${all.length}`}.`, marks: [], ok: (a, b) => mod(midiAt(a, b) - m, 12) === 0, need: all.length, answer: plain(m), show: all.map((p) => ({ ...p, role: 'good', label: plain(m) })) } }
      case 'octave': { const all = places((x) => Math.abs(x - m) === 12, 0, 15).filter(inside); return { ask: `This is ${plain(m)}. Tap a ${plain(m)} one octave away.`, marks: [{ ...at, label: plain(m) }], ok: (a, b) => Math.abs(midiAt(a, b) - m) === 12, need: 1, answer: `${plain(m)}, an octave away`, show: all.map((p) => ({ ...p, role: 'good', label: plain(m) })), range: [0, 15] } }
      case 'same': { const all = places((x) => x === m, 0, 15).filter(inside); if (!all.length) return make(); return { ask: `Tap the same pitch, ${midiName(m)}, on another string.`, marks: [{ ...at, label: plain(m) }], ok: (a, b) => midiAt(a, b) === m && a !== s, need: 1, answer: 'the matching place', show: all.map((p) => ({ ...p, role: 'good', label: plain(m) })), range: [0, 15] } }
      case 'interval': { const pool = places((x) => x > m && x - m <= 12, Math.max(0, f - 3), f + 4).filter(inside), b = any(pool), k = b.midi - m; const opts = new Set([k]); while (opts.size < 4) opts.add(1 + Math.floor(Math.random() * 12)); return { ask: 'How far is it from the square to the circle?', marks: [{ ...at, label: 'R' }, { s: b.s, f: b.f, role: 'tone' }], ok: () => false, need: 0, options: [...opts].sort((x, y) => x - y).map((x) => INTERVALS[x]), answer: INTERVALS[k], show: [{ ...at, label: plain(m) }, { s: b.s, f: b.f, role: 'good', label: plain(b.midi) }], range: [Math.max(0, f - 3), Math.max(12, f + 4)] } }
      case 'shape': { const [name, pts] = any(SHAPES), rs = any([6, 5]), rf = 2 + Math.floor(Math.random() * 6), mk = (role: Mark['role']) => pts.map(([ds, df], i): Mark => ({ s: rs - ds, f: rf + df, role: i ? role : 'root', label: i ? '' : 'R' })); return { ask: 'What does this shape give you?', marks: mk('tone'), ok: () => false, need: 0, options: SHAPES.map((x) => x[0]), answer: name, show: mk('good'), range: [0, 12] } }
      case 'move': { const base = 5, notes = [[4, 0], [3, 0], [3, 2], [any([4, 2]), any([0, 2])]].map(([a, b]) => [a, base + b]), seq = notes.map(([a, b]) => midiAt(a, b)); return { ask: 'Tap this phrase in order, somewhere below fret 5.', marks: notes.map(([a, b], i): Mark => ({ s: a, f: b, role: 'tone', label: String(i + 1) })), ok: (_a, b) => b < 5, need: 4, seq, answer: seq.map((x) => midiName(x)).join(' '), show: seq.flatMap((x, i) => places((y) => y === x, 0, 4).slice(0, 1).map((p): Mark => ({ s: p.s, f: p.f, role: 'good', label: String(i + 1) }))), range: [0, 9] } }
      default: return { key, ask: id === 'play' ? `Play ${midiName(m)} on string ${s}.` : `Find ${plain(m)} on string ${s}.`, marks: [], ok: (a, b) => a === s && mod(midiAt(a, b) - m, 12) === 0, need: 1, answer: `${plain(m)}, ${f ? `fret ${f}` : 'open'}`, show: [solved] }
    }
  }
  const next = () => { clearTimeout(auto.current); if (!tally.current.n) began.current = performance.now(); setFound([]); setState('ask'); t0.current = performance.now(); held.current = 0; setQ(make()) }
  const finishRound = () => { const T = tally.current; if (T.n) { addLog({ kind: 'fretboard', ref: id, sec: (performance.now() - began.current) / 1000, acc: T.right / T.n, n: T.n, ms: Math.round(times.current.reduce((a, b) => a + b, 0) / times.current.length), src: 'quiz' }); onRound?.() } tally.current = { n: 0, right: 0 }; times.current = [] }
  const settle = (ok: boolean) => {
    if (cur.current.state !== 'ask' || !cur.current.q) return
    cur.current.state = ok ? 'right' : 'wrong'
    const ms = performance.now() - t0.current, T = tally.current
    times.current.push(ms); T.n++; if (ok) T.right++
    if (cur.current.q.key) answer(cur.current.q.key, ok)
    setN(T.n); setRight(T.right); setAvg(times.current.reduce((a, b) => a + b, 0) / times.current.length); setState(ok ? 'right' : 'wrong')
    if (!timed && T.n >= 12) finishRound()
    if (ok) auto.current = setTimeout(next, timed ? 250 : 800)
  }
  const tap = (s: number, f: number) => {
    if (!q || state !== 'ask' || q.options || id === 'play') return
    if (found.some((x) => x.s === s && x.f === f)) return
    const m = midiAt(s, f), good = q.seq ? q.ok(s, f) && m === q.seq[found.length] : q.ok(s, f)
    if (!good) { setFound([...found, { s, f, role: 'bad', label: plain(m) }]); settle(false); return }
    const now = [...found, { s, f, role: 'good' as const, label: q.seq ? String(found.length + 1) : plain(m) }]
    setFound(now); if (now.length >= q.need) settle(true)
  }
  const stop = () => { clearInterval(clock.current); clearTimeout(auto.current); leave.current?.(); leave.current = null; finishRound(); setQ(null); setLeft(0) }
  const begin = async () => {
    tally.current = { n: 0, right: 0 }; times.current = []; setN(0); setRight(0); setErr('')
    if (id === 'play') { try { leave.current = await listen((h) => { const { q: x, state: st } = cur.current; if (!x?.key || st !== 'ask' || h.midi === null) return; const [, s, f] = x.key.split(':').map(Number); if (Math.abs(h.midi - midiAt(s, f)) < 0.4) { if (++held.current > 6) settle(true) } else held.current = 0 }, { deviceId: settings.input || undefined, gate: settings.gate, headphones: settings.headphones, a4: settings.a4 }) } catch (e) { setErr(micError(e)); return } }
    if (timed) { const end = performance.now() + timed * 1000; setLeft(timed); clock.current = setInterval(() => { const l = Math.ceil((end - performance.now()) / 1000); setLeft(l); if (l <= 0) stop() }, 200) }
    next()
  }
  useEffect(() => () => { clearInterval(clock.current); clearTimeout(auto.current); leave.current?.() }, [])
  useKeys({ Enter: () => { if (q && state === 'wrong') next(); else if (!q) void begin() } })
  const marks = !q ? [] : state === 'ask' ? [...q.marks, ...found] : [...q.marks.filter((m) => !q.show.some((x) => x.s === m.s && x.f === m.f)), ...q.show, ...found.filter((x) => x.role === 'bad')]
  return <div className="stack">
    {!q && <><div className="chips">{QUIZZES.map(([k, t]) => <button key={k} type="button" className="chip" aria-pressed={id === k} onClick={() => setId(k)}>{t}</button>)}</div>
      <div className="half"><Select label="Strings" value={string} onChange={setString} options={[[0, 'All six'], ...STRINGS.map((s) => [s, `String ${s} only`] as [number, string])]} /><Range label="From fret" value={lo} min={0} max={12} onChange={(v) => { setLo(v); setHi(Math.max(hi, v + 3)) }} /><Range label="To fret" value={hi} min={3} max={15} onChange={(v) => { setHi(v); setLo(Math.min(lo, v - 3)) }} /></div>
      <div className="row"><Seg label="Timing" value={timed} onChange={setTimed} options={[[0, 'No clock'], [60, 'One minute'], [120, 'Two minutes']] as const} /><label className="check"><input type="checkbox" checked={sharps} onChange={(e) => setSharps(e.target.checked)} />Include sharps</label></div>
      {n > 0 && <div className="note"><h3>{right} of {n}</h3><p>Average answer: <span className="mono">{(avg / 1000).toFixed(1)} s</span>. Notes you missed will come back first.</p></div>}</>}
    {err && <p className="alert" role="alert">{err}</p>}
    {!q ? <button type="button" className="btn main big" style={{ width: 'fit-content' }} onClick={() => void begin()}>{id === 'play' && <Mic />}Start</button> : <>
      <div className="row end"><h2 aria-live="polite">{q.ask}</h2><span className="mono dim">{timed ? `${left} s · ` : ''}{right}/{n}</span></div>
      <Fretboard marks={marks} from={q.range ? q.range[0] : lo} to={q.range ? q.range[1] : Math.max(hi, lo + 5)} silent onPick={(s, f, m) => { void play(m, { dur: 0.8 }).catch(() => {}); tap(s, f) }} label="Quiz fretboard" />
      {q.options && <div className="chips">{q.options.map((o) => <button key={o} type="button" className="btn mono" disabled={state !== 'ask'} onClick={() => settle(o === q.answer)}>{o}</button>)}</div>}
      <div className="row" aria-live="polite">{state === 'right' && <strong className="good">✓ {q.answer}</strong>}{state === 'wrong' && <><strong className="bad">✗ {q.answer}</strong><button type="button" className="btn main" onClick={next}>Next</button></>}{state === 'ask' && id === 'play' && <><span className="small good">Listening. The microphone hears pitch, not which string you used.</span><button type="button" className="btn quiet" onClick={() => settle(false)}>Show me</button></>}<button type="button" className="btn quiet" onClick={stop}>Finish</button></div></>}
  </div>
}

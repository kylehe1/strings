import { Mic, Volume2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { now, outputDelay, silence, wake } from '../lib/audio'
import { type Question, earById, scoreTaps } from '../lib/ear'
import { type Heard, listen, micError } from '../lib/mic'
import { judge } from '../lib/pitch'
import { midiName, places } from '../lib/theory'
import { addLog, answer, get, pickCard, update, useStore } from '../store'
import { Fretboard, type Mark } from './Fretboard'
import { Range, fail, toast, useKeys } from './ui'

/** Ten questions a round. Missed items come back more often; six right in a row widens the choice. */
export const EarTrainer = ({ id, onRound }: { id: string; onRound?: () => void }) => {
  const T = earById.get(id)!, level = Math.min(T.max, Math.max(T.how === 'choose' && T.max > 1 && T.start > 1 ? 2 : 1, useStore((s) => s.ear[id]) ?? T.start))
  const settings = useStore((s) => s.settings)
  const [q, setQ] = useState<Question | null>(null), [given, setGiven] = useState<string | null>(null), [n, setN] = useState(0), [right, setRight] = useState(0), [step, setStep] = useState(0), [hint, setHint] = useState(''), [micOn, setMic] = useState(false), [tapAt, setTapAt] = useState(0), [round, setRound] = useState<{ right: number; n: number } | null>(null)
  const began = useRef(0), streak = useRef(0), stats = useRef({ right: 0, n: 0, ms: [] as number[], since: 0 }), taps = useRef<number[]>([]), leave = useRef<(() => void) | null>(null), cur = useRef({ q, step, given }), attack = useRef({ t: 0, done: true }), lastKey = useRef<string>(undefined), timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  cur.current = { q, step, given }
  const setLevel = (l: number) => update((d) => ({ ear: { ...d.ear, [id]: l } }))

  const sound = async (x: Question, withContext: boolean) => {
    try { const c = await wake(); silence(); let t = c.currentTime + 0.12; if (withContext && x.context) t = x.context(t) + 0.25; const end = x.play(t); if (x.taps) { taps.current = []; setTapAt(end); clearTimeout(timer.current); timer.current = setTimeout(() => finishTaps(x, end), (end - c.currentTime + (4 * 60) / x.bpm! + 0.5) * 1000) } } catch (e) { fail(e) }
  }
  const next = () => {
    const x = T.make(level, (keys) => { const k = pickCard(keys.map((k) => `ear:${id}:${k}`), get().cards, lastKey.current); lastKey.current = k; return k.slice(`ear:${id}:`.length) })
    if (!stats.current.n) stats.current.since = now() || 0
    setQ(x); setGiven(null); setStep(0); setHint(''); began.current = performance.now(); void sound(x, true)
  }
  const mark = (ok: boolean, text: string) => {
    if (!cur.current.q || cur.current.given !== null) return
    answer(`ear:${id}:${cur.current.q.key}`, ok)
    const s = stats.current; s.n++; if (ok) s.right++; s.ms.push(performance.now() - began.current)
    setGiven(text); setN(s.n); setRight(s.right)
    streak.current = ok ? streak.current + 1 : 0
    if (streak.current === 6 && level < T.max) { streak.current = 0; setLevel(level + 1); toast(T.how === 'choose' ? 'Six in a row: one more option added.' : 'Six in a row: a little harder now.') }
    if (s.n === 10) { addLog({ kind: 'ear', ref: id, sec: Math.max(20, now() - s.since), acc: s.right / 10, n: 10, ms: Math.round(s.ms.reduce((a, b) => a + b) / 10), src: 'quiz' }); setRound({ right: s.right, n: 10 }); stats.current = { right: 0, n: 0, ms: [], since: 0 }; onRound?.() }
  }
  const finishTaps = (x: Question, start: number) => {
    if (cur.current.q !== x || cur.current.given !== null) return
    const r = scoreTaps(x.taps!, taps.current.map((t) => ((t - start - outputDelay()) * x.bpm!) / 60), 0.28)
    const ok = r.acc >= 0.99; setHint(taps.current.length ? `${Math.round(r.acc * 100)}% matched, ${Math.abs(r.ms * (60 / x.bpm!)).toFixed(0)} ms ${r.ms < 0 ? 'early' : 'late'} on average.` : 'No taps heard.'); mark(ok, ok ? x.answer : 'Not quite')
  }
  const tap = () => { if (q?.taps && given === null && now() > tapAt - 0.3) taps.current.push(now()) }
  const hear = (midi: number, fromBoard = false) => {
    const { q: x, step: k, given: g } = cur.current
    if (!x?.targets || g !== null) return
    const v = judge(x.targets[k], midi)
    if (v.ok) { if (k + 1 >= x.targets.length) mark(true, x.answer); else { cur.current.step = k + 1; setStep(k + 1); setHint(`${midiName(x.targets[k])} is right. Next.`) } }
    else setHint(fromBoard && v.kind === 'octave' ? v.text : `${v.text}. Listen again if you need to.`)
  }
  const startMic = async () => {
    try {
      leave.current = await listen((h: Heard) => {
        if (h.onset) { attack.current = { t: h.t, done: false }; if (cur.current.q?.taps && cur.current.given === null) taps.current.push(h.t - settings.latencyMs / 1000) }
        const a = attack.current, bend = id === 'bend-match', x = cur.current.q
        if (h.midi === null || !x?.targets) return
        if (bend) { if (Math.abs(h.midi - x.targets[0]) < 0.25) { if (++bendHold.current > 14) { bendHold.current = 0; hear(h.midi) } } else bendHold.current = 0 }
        else if (!a.done && h.t - a.t > 0.1) { a.done = true; hear(h.midi) }
      }, { deviceId: settings.input || undefined, gate: settings.gate, headphones: false, a4: settings.a4 })
      setMic(true)
    } catch (e) { setHint(micError(e)) }
  }
  const bendHold = useRef(0)
  useEffect(() => { setQ(null); setRound(null); setN(0); setRight(0); stats.current = { right: 0, n: 0, ms: [], since: 0 }; streak.current = 0; return () => { clearTimeout(timer.current); leave.current?.(); leave.current = null; setMic(false); silence() } }, [id])
  useKeys({ ' ': () => (q?.taps && given === null ? tap() : q ? (given === null ? void sound(q, false) : next()) : next()), Enter: () => { if (!q || given !== null) next() }, ...Object.fromEntries((q?.options ?? []).map((o, i) => [String(i + 1), () => mark(o === q!.answer, o)])) })

  const ok = given !== null && given === q?.answer, shown: Mark[] = [...(q?.shown !== undefined ? places((m) => m === q.shown, 0, 12).slice(0, 3).map((p): Mark => ({ s: p.s, f: p.f, role: 'root', label: midiName(p.midi).replace(/\d/, ''), say: 'starting note' })) : []), ...(given !== null && q?.targets ? [...new Set(q.targets)].flatMap((t) => places((m) => m === t, 0, 12).slice(0, 2)).map((p): Mark => ({ s: p.s, f: p.f, role: ok ? 'good' : 'tone', label: midiName(p.midi).replace(/\d/, '') })) : [])]
  return <div className="stack">
    {round && !q && <div className="note"><h3>{round.right} of {round.n}</h3><p>{round.right >= 9 ? 'This is easy for you. Move to an exercise under “On the guitar” and connect it to your hands.' : round.right >= 6 ? 'Good range. What you missed will come up more often.' : 'Narrow the choice with the slider and rebuild.'}</p></div>}
    {!q ? <button type="button" className="btn main big" style={{ width: 'fit-content' }} onClick={() => { setRound(null); next() }}><Volume2 />{round ? 'Another ten' : 'Start: ten questions'}</button> : <>
      <div className="row end"><h2>{q.ask}</h2><span className="mono dim">{given === null ? (n % 10) + 1 : n || 10}/10 · {right} right</span></div>
      <div className="row"><button type="button" className="btn" onClick={() => void sound(q, false)}><Volume2 />{q.context ? 'Hear the note' : 'Hear it again'}</button>{q.context && <button type="button" className="btn" onClick={() => void sound(q, true)}>Hear the key too</button>}{T.how !== 'choose' && !micOn && <button type="button" className="btn" onClick={() => void startMic()}><Mic />Use my guitar</button>}{micOn && <span className="small good row"><Mic size={16} />Listening</span>}</div>
      {q.options && <div className="chips" role="group" aria-label="Answers">{q.options.map((o, i) => <button key={o} type="button" className="btn" disabled={given !== null && o !== given && o !== q.answer} style={given !== null && o === q.answer ? { borderColor: 'var(--green)', color: 'var(--green)' } : given === o ? { borderColor: 'var(--red)', color: 'var(--red)' } : undefined} onClick={() => mark(o === q.answer, o)}><span className="mono small faint">{i + 1}</span>{o}{given !== null && o === q.answer ? ' ✓' : given === o ? ' ✗' : ''}</button>)}</div>}
      {q.taps && given === null && <button type="button" className="btn big" style={{ minHeight: '7rem' }} onPointerDown={tap}>Tap here, or press Space</button>}
      {q.targets && <><p className="small dim">{micOn ? 'Play it on your guitar, or tap the board.' : 'Tap it on the board, or turn on the microphone.'}{q.targets.length > 1 && ` Note ${Math.min(step + 1, q.targets.length)} of ${q.targets.length}.`}</p><Fretboard marks={shown} to={12} onPick={(_s, _f, m) => hear(m, true)} label="Play your answer" /></>}
      <div aria-live="polite" className="stack-s">{hint && <p>{hint}</p>}{given !== null && <p className="fade"><strong className={ok ? 'good' : 'bad'}>{ok ? 'Right.' : `It was ${q.answer}.`}</strong> {q.explain}</p>}</div>
      <div className="row">{given !== null ? <button type="button" className="btn main" onClick={() => (round ? setQ(null) : next())}>{round ? 'See result' : 'Next'}</button> : T.how !== 'choose' && <button type="button" className="btn quiet" onClick={() => mark(false, 'skipped')}>Show me</button>}</div>
    </>}
    {T.max > T.start && <div style={{ maxWidth: '22rem' }}><Range label={T.how === 'choose' && T.start > 1 ? 'How many to choose from' : 'Difficulty'} value={level} min={T.how === 'choose' && T.start > 1 ? 2 : 1} max={T.max} onChange={(l) => { streak.current = 0; setLevel(l) }} /></div>}
  </div>
}

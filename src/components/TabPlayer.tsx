import { Ear, Mic, Pause, Play, Repeat, RotateCcw, SkipForward } from 'lucide-react'
import { type ReactNode, Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react'
import { drum, now, silence, wake, type Tone } from '../lib/audio'
import { FULL, parseBars, playBand } from '../lib/band'
import { type Heard, listen, micError } from '../lib/mic'
import { type Score, isChordal, parseTab, sounding } from '../lib/music'
import { describe, perform } from '../lib/perform'
import { judge } from '../lib/pitch'
import { midiName } from '../lib/theory'
import { Transport } from '../lib/transport'
import { setSettings, useStore } from '../store'
import { ChordKey, ChordView } from './ChordView'
import { Fretboard, type Mark } from './Fretboard'
import { CURSOR, TabView, layout } from './TabView'
import { Range, Seg, Tempo, Term, plural, useFrame, useKeys, useWidth } from './ui'
import type { Run } from './Rate'

const Staff = lazy(() => import('./Staff'))
export interface Playable { id: string; title: string; tab: string; meter?: [number, number]; pos?: number; bpm: [number, number]; tone?: Tone; band?: string; sections?: [string, number, number][]; kind?: string }
type Mode = 'listen' | 'tempo' | 'wait'
interface Note { ok: boolean; ms?: number; text: string }

/** `guided` is the line shown under the controls in a lesson. It also moves everything beyond play, tempo and loop into the options. */
export const TabPlayer = ({ p, startBpm, onRun, onTempo, big, bare, guided }: { p: Playable; startBpm?: number; onTempo?: (bpm: number) => void; guided?: ReactNode; onRun?: (r: Run, ended: boolean) => void; big?: boolean; bare?: boolean }) => {
  const score = useMemo(() => parseTab(p.tab, p.meter, p.pos), [p.tab, p.meter, p.pos])
  const chordal = useMemo(() => isChordal(score) && (p.kind !== 'riff' || p.tab.includes('@')), [score, p.kind, p.tab]) // a riff is learned from its frets, so it keeps the tab
  const { profile, settings } = useStore()
  const [bpm, setBpmState] = useState(startBpm ?? p.bpm[0])
  const [mode, setMode] = useState<Mode>('listen')
  const [on, setOn] = useState(false)
  const [active, setActive] = useState(-1)
  const [beat, setBeat] = useState<number | null>(null)
  const [loop, setLoop] = useState<[number, number] | null>(null)
  const [looping, setLooping] = useState(true)
  const [from, setFrom] = useState(0)
  const [guitar, setGuitar] = useState(true)
  const [click, setClick] = useState(true)
  const [band, setBand] = useState(false)
  const [countIn, setCountIn] = useState(true)
  const [reps, setReps] = useState(0)
  const [goal, setGoal] = useState(0)
  const [count, setCount] = useState(0)
  const [view, setView] = useState(profile.notation)
  const [micOn, setMicOn] = useState(false)
  const [err, setErr] = useState('')
  const [notes, setNotes] = useState<Record<number, Note>>({})
  const [say, setSay] = useState('')
  const [ref, width] = useWidth()
  const lay = useMemo(() => layout(score, width), [score, width])
  const cursor = useRef<SVGLineElement>(null), scroller = useRef<HTMLDivElement>(null)
  const group = useRef({}).current
  const tr = useRef<Transport | null>(null)
  const stopMic = useRef<(() => void) | null>(null)
  const waitAt = useRef(0), pending = useRef<{ t: number; done: boolean } | null>(null)
  const tally = useRef({ sec: 0, since: null as number | null, dev: [] as number[] })
  const best = useRef<Run | null>(null)
  const live = useRef({ guitar, click, band, mode, loop, looping, from, micOn, goal, bpm })
  live.current = { guitar, click, band, mode, loop, looping, from, micOn, goal, bpm }
  const slots = useMemo(() => (p.band ? { style: p.band.split(': ')[0], bars: parseBars(p.band.split(': ')[1], score.barLen) } : null), [p.band, score])
  const pulse = score.meter[1] === 8 && score.meter[0] % 3 === 0 ? 1.5 : 4 / score.meter[1]

  const range = (): [number, number] => {
    const l = live.current
    return l.loop ? [l.loop[0] * score.barLen, (l.loop[1] + 1) * score.barLen] : [l.looping ? 0 : l.from * score.barLen, score.beats]
  }
  const span = useRef<[number, number]>([0, score.beats])
  const unit = `${({ 1: 'quarter', 2: 'eighth', 3: 'triplet', 4: 'sixteenth' } as Record<number, string>)[Math.round(1 / Math.min(...score.events.filter((e) => e.notes.length).map((e) => Math.min(1, e.dur))))] ?? 'mixed'} notes`

  const finish = (completed: boolean, ended = true) => {
    const T = tally.current
    if (T.since !== null) { T.sec += now() - T.since; T.since = ended ? null : now() } // the audio clock starts at 0
    const graded = Object.values(notesRef.current)
    const kept = best.current
    const run: Run = ended && live.current.mode === 'tempo' && graded.length < 4 && kept?.acc !== undefined
      ? { ...kept, sec: T.sec } // stopping early in a pass must not erase the last full one
      : graded.length >= 4 && live.current.mode !== 'listen'
      ? { sec: T.sec, bpm: live.current.mode === 'tempo' ? live.current.bpm : undefined, unit, acc: graded.filter((n) => n.ok).length / graded.length, n: graded.length, devMs: T.dev.length > 2 ? Math.round(T.dev.reduce((a, b) => a + Math.abs(b), 0) / T.dev.length) : undefined, src: 'mic' }
      : { sec: T.sec, bpm: live.current.bpm, unit, src: 'self' }
    best.current = run
    if (completed || T.sec > 0) onRun?.(run, ended)
  }
  const notesRef = useRef(notes)
  const grade = (i: number, n: Note) => { notesRef.current = { ...notesRef.current, [i]: n }; setNotes(notesRef.current); setSay(n.text) }

  const stop = (completed = false) => {
    tr.current?.stop(); tr.current = null
    silence(group); stopMic.current?.(); stopMic.current = null
    setMicOn(false); setOn(false); setActive(-1); setBeat(null)
    if (cursor.current) cursor.current.style.opacity = '0'
    finish(completed)
  }
  useEffect(() => () => { tr.current?.stop(); silence(group); stopMic.current?.() }, [group])
  useEffect(() => { stopIfOn.current(); setLoop(null); setFrom(0); setNotes({}); notesRef.current = {}; setBpmState(startBpm ?? p.bpm[0]) }, [p.id, startBpm]) // eslint-disable-line
  const stopIfOn = useRef(() => {})
  stopIfOn.current = () => { if (on) stop() }

  const playable = (i: number) => { const e = score.events[i]; return !!e && e.notes.length > 0 && !e.tie }
  const nextPlayable = (i: number) => { while (i < score.events.length && !playable(i)) i++; return i }
  const expects = (i: number) => { const e = score.events[i], n = e.notes[0]; return e.notes.length === 1 && !n.dead ? sounding(n, e) + (e.bendKind === 'pre' ? (e.bend ?? 0) : 0) : null }

  const begin = async () => {
    setErr('')
    try { await wake() } catch (e) { setErr((e as Error).message); return }
    setNotes({}); notesRef.current = {}; setSay(''); setCount(0)
    tally.current = { sec: 0, since: now(), dev: [] }; best.current = null
    span.current = range()
    if (mode !== 'listen') {
      try { stopMic.current = await listen(hear, { deviceId: settings.input || undefined, gate: settings.gate, headphones: settings.headphones, a4: settings.a4 }); setMicOn(true) }
      catch (e) { setErr(micError(e)); if (mode === 'wait') setSay('Use “Next note” to move on by hand.') }
    }
    setOn(true); onTempo?.(live.current.bpm)
    if (mode === 'wait') { waitAt.current = nextPlayable(score.events.findIndex((e) => e.start >= span.current[0] - 1e-6)); setActive(waitAt.current); return }
    const [a, b] = span.current, len = b - a
    const t = new Transport(live.current.bpm, (lo, hi, time) => {
      const L = live.current, sec = 60 / t.bpm
      for (let x = Math.ceil(lo / pulse - 1e-6) * pulse; x < hi - 1e-6; x += pulse) {
        const inBar = ((a + x) % score.barLen + score.barLen) % score.barLen
        if (x < 0 || (L.click && (L.looping || x < len))) drum(`${settings.clickSound}${inBar < 1e-6 ? 'Hi' : ''}` as 'click', time(x), 0.7, 'click', group)
      }
      const last = L.goal && L.looping ? L.goal : L.looping ? Infinity : 1
      for (let k = Math.max(0, Math.floor(lo / len)); k <= Math.floor(hi / len) && k < last; k++) {
        if (L.guitar && (L.mode === 'listen' || settings.headphones)) score.events.forEach((e, i) => { const at = k * len + e.start - a; if (e.start >= a - 1e-6 && e.start < b - 1e-6 && at >= lo - 1e-9 && at < hi - 1e-9) perform(score, i, time(at), sec, p.tone ?? 'clean', group) })
      }
      if (L.band && slots) { const s0 = Math.max(0, lo), s1 = Math.min(hi, last * len); for (let k = Math.floor(s0 / len); k * len < s1; k++) { const f = Math.max(s0, k * len), g = Math.min(s1, (k + 1) * len); if (g > f) playBand(slots.style, slots.bars, score.meter, f - k * len + a, g - k * len + a, (x) => time(x - a + k * len), FULL, group) } }
    })
    tr.current = t
    t.start(countIn ? -score.barLen : 0)
  }
  const toggle = () => (on ? stop() : void begin())
  const restart = () => { if (on) stop(); void begin() }
  const setBpm = (v: number) => { setBpmState(v); tr.current?.setBpm(v); if (on) onTempo?.(v) }

  const lastActive = useRef(-1)
  useFrame(() => {
    const t = tr.current
    if (!t) return
    const [a, b] = span.current, len = b - a, abs = t.beat(), L = live.current
    const last = L.goal && L.looping ? L.goal : L.looping ? Infinity : 1
    if (abs >= last * len) { stop(true); return }
    const k = Math.max(0, Math.floor(abs / len)), pos = abs < 0 ? a : a + (abs - k * len)
    if (k !== reps) setReps(k)
    setBeat(Math.floor(abs / pulse + 1e-6))
    const { x, y } = lay.x(pos)
    if (cursor.current) { cursor.current.setAttribute('transform', `translate(${x} ${y})`); cursor.current.style.opacity = abs < 0 ? '0.35' : '1' }
    const i = abs < 0 ? -1 : score.events.findLastIndex((e) => e.start <= pos + 1e-6)
    if (i !== lastActive.current) { lastActive.current = i; setActive(i) }
    const box = scroller.current
    if (box && lay.width > box.clientWidth) box.scrollLeft = x - box.clientWidth / 3
  }, on && mode !== 'wait')
  useEffect(() => { if (on && reps > 0) { setCount(reps); if (mode === 'tempo') { finish(false, false); notesRef.current = {}; tally.current.dev = []; setNotes({}) } } }, [reps]) // eslint-disable-line

  const advance = () => {
    const [, b] = span.current, n = nextPlayable(waitAt.current + 1)
    if (n >= score.events.length || score.events[n].start >= b - 1e-6) {
      if (live.current.looping) { setCount((c) => c + 1); waitAt.current = nextPlayable(score.events.findIndex((e) => e.start >= span.current[0] - 1e-6)); setActive(waitAt.current) } else { stop(true); return }
    } else { waitAt.current = n; setActive(n) }
    pending.current = null
  }
  const hear = (h: Heard) => {
    const L = live.current
    if (h.onset) pending.current = { t: h.t, done: false }
    if (h.masked) { if (L.mode === 'wait') setSay('Listening again once the example stops.'); return }
    if (L.mode === 'wait') {
      const i = waitAt.current, e = score.events[i], want = e && expects(i)
      if (!e) return
      if (want === null) { if (h.onset) { grade(i, { ok: true, text: 'Heard a strum. Chords are not checked note by note; judge the ring yourself.' }); delete notesRef.current[i]; advance() } return }
      const slurred = !!e.tech
      if (h.midi === null || (!slurred && (!pending.current || pending.current.done || h.t - pending.current.t < 0.07))) return
      const v = judge(want, h.midi)
      if (v.ok) { if (!(i in notesRef.current)) grade(i, { ok: true, text: v.text }); else setSay(v.text); if (pending.current) pending.current.done = true; advance() }
      else if (pending.current && !pending.current.done && h.t - pending.current.t > 0.14) { pending.current.done = true; if (!slurred) grade(i, { ok: false, text: `${v.text}. Expected ${midiName(want)}, heard ${midiName(Math.round(h.midi))}.` }) }
      return
    }
    const t = tr.current
    if (!t || h.midi === null) return
    const [a, b] = span.current, len = b - a, lat = settings.latencyMs / 1000
    const at = (time: number) => t.beatAtTime(time - lat)
    const p0 = pending.current
    if (p0 && !p0.done && h.t - p0.t > 0.07) {
      const abs = at(p0.t)
      if (abs < -0.4) return
      const pos = a + (((abs % len) + len) % len)
      let hit = -1, gap = 9
      score.events.forEach((e, i) => { if (e.start < a - 1e-6 || e.start >= b - 1e-6 || expects(i) === null || e.tie || e.tech) return; const d = Math.min(Math.abs(e.start - pos), Math.abs(e.start + len - pos)); if (d < gap) { gap = d; hit = i } })
      if (hit >= 0 && gap < 0.45) {
        let off = pos - score.events[hit].start
        if (off > len / 2) off -= len
        const ms = Math.round((off * 60000) / L.bpm), v = judge(expects(hit)!, h.midi)
        if (v.ok || h.t - p0.t > 0.13) {
          p0.done = true
          tally.current.dev.push(ms)
          grade(hit, { ok: v.ok, ms, text: v.ok ? (Math.abs(ms) < 45 ? 'Correct note, on time' : `Correct pitch, ${Math.abs(ms) > 110 ? '' : 'slightly '}${ms < 0 ? 'early' : 'late'}`) : v.text })
        }
      }
    }
    // Hammer-ons, pull-offs and slides have no pick attack, so they are checked by pitch alone.
    const pos = a + (((at(h.t - 0.05) % len) + len) % len), i = score.events.findLastIndex((e) => e.start <= pos)
    if (i >= 0 && score.events[i].tech && !(i in notesRef.current) && expects(i) !== null && judge(expects(i)!, h.midi).ok) grade(i, { ok: true, text: 'Slur came through' })
  }

  const chooseBar = (bar: number, extend: boolean) => {
    if (extend && loop) setLoop([Math.min(loop[0], bar), Math.max(loop[1], bar)])
    else if (loop && loop[0] === bar && loop[1] === bar) setLoop(null)
    else { setLoop([bar, bar]); setFrom(bar) }
    if (on) setTimeout(restart)
  }
  useKeys({ ' ': toggle, ArrowUp: () => setBpm(Math.min(300, bpm + 2)), ArrowDown: () => setBpm(Math.max(30, bpm - 2)), r: restart, l: () => setLooping(!looping), m: () => setClick(!click) }, !bare)

  const current = active >= 0 ? score.events[active] : undefined
  const ahead = score.events[nextPlayable(Math.max(0, active + 1))] as Score['events'][number] | undefined
  const board: Mark[] = [
    ...((active < 0 ? score.events[nextPlayable(0)] : current)?.notes ?? []).filter((n) => !n.dead).map((n): Mark => ({ s: n.s, f: n.f, label: String(n.finger ?? (n.f ? '' : '0')), role: 'root', say: 'play now' })),
    ...(active >= 0 && ahead ? ahead.notes : []).filter((n) => !n.dead && !current?.notes.some((c) => c.s === n.s && c.f === n.f)).map((n): Mark => ({ s: n.s, f: n.f, label: String(n.finger ?? ''), role: 'next', say: 'next' })),
  ]
  const frets = score.events.flatMap((e) => e.notes.filter((n) => !n.dead).map((n) => n.f)), pressed = frets.filter(Boolean)
  const lo = frets.includes(0) || Math.min(...pressed, 99) <= 3 ? 0 : Math.min(...pressed) - 1, hi = Math.max(lo + (width < 560 ? 5 : 9), Math.max(...frets, 0) + 1)
  const flats = /♭/.test(p.band ?? '') || /: (Cm|Gm|F)\b/.test(p.band ?? '')
  const graded = Object.values(notes), results = useMemo(() => Object.fromEntries(Object.entries(notes).map(([k, n]) => [k, n.ok])), [notes])

  const howTo = <Seg label="How to practise" value={mode} onChange={(m) => { if (on) stop(); setMode(m) }} options={[['listen', 'Listen'], ['wait', 'Wait for me'], ['tempo', 'Follow the tempo']] as const} />
  const span0 = loop ? [loop[0] * score.barLen, (loop[1] + 1) * score.barLen] : [0, score.beats], from0 = on ? span.current : span0, long = from0[1] - from0[0]
  const heard = beat === null || beat < 0 ? null : from0[0] + ((beat * pulse) % long)
  const controls = <div className="ctl">
    <button type="button" className="btn main big" onClick={toggle}>{on ? <Pause /> : <Play />}{on ? 'Stop' : mode === 'listen' ? (guided ? 'Play along' : 'Play') : 'Start'}</button>
    <button type="button" className="btn icon big" aria-label="Restart" onClick={restart}><RotateCcw /></button>
    <Tempo value={bpm} onChange={setBpm} unit={pulse === 1.5 ? 'BPM (♩)' : 'BPM'} />
    <button type="button" className="btn" aria-pressed={looping} onClick={() => setLooping(!looping)}><Repeat />Loop</button>
    {!bare && !chordal && !guided && howTo}
  </div>
  const board_ = <><Fretboard marks={board} from={lo} to={hi} compact={!big} label="Notes to play now, with the next one dashed" />
    <div className="row small dim"><span>Numbers on the board are fingers. Square: play now. Dashed: next.</span>{!chordal && looping && count > 0 && <span className="mono">{plural(count, 'round')}</span>}</div></>
  const written = <>
    {view !== 'tab' && <Suspense fallback={<p className="dim small">Drawing notation…</p>}><Staff score={score} width={width} flats={flats} active={active} /></Suspense>}
    {view !== 'staff' && <div className="tab panel" ref={scroller} style={{ padding: 0 }}>
      <div style={{ position: 'relative', width: lay.width }}><TabView score={score} lay={lay} active={active} results={results} loop={loop} onBar={bare ? undefined : chooseBar} fingers label={p.title} />
        <svg width={lay.width} height={lay.height} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }} aria-hidden="true"><line ref={cursor} className="cur" y1={CURSOR.top} y2={CURSOR.top + CURSOR.height} /></svg></div>
    </div>}
  </>

  return <div className={`stack${big ? ' big' : ''}`} ref={ref}>
    {chordal && <ChordView score={score} active={active} pos={heard} lead={beat !== null && beat < 0 ? -beat : 0} pulse={pulse} loop={loop} onBar={bare ? undefined : chooseBar} />}
    {controls}
    {guided}
    {chordal && <ChordKey score={score} />}
    {err && <p className="alert" role="alert">{err}</p>}
    {mode !== 'listen' && <div className="row" aria-live="polite">
      {micOn ? <span className="row small good"><Mic size={16} />Listening</span> : on ? <span className="small dim">Microphone off</span> : <span className="small dim">{mode === 'wait' ? 'The tab stands still until it hears the right note.' : 'Plays the click and checks each single note for pitch and timing.'} {settings.headphones ? '' : 'The example guitar stays silent so it is not mistaken for you.'}</span>}
      <strong>{say}</strong>
      {on && mode === 'wait' && <><button type="button" className="btn" onClick={advance}><SkipForward />Next note</button><button type="button" className="btn quiet" onClick={() => { const s = score.events[active]; if (s) perform(score, active, now() + 0.02, 60 / bpm, p.tone ?? 'clean', group) }}><Ear />Hear it</button></>}
      {graded.length > 0 && <span className="mono small dim">{graded.filter((n) => n.ok).length}/{graded.length} right</span>}
    </div>}
    <p className="vh" aria-live="off">{current ? describe(current) : ''}</p>
    {chordal ? <details><summary>Show tab and fretboard</summary><div className="stack">{written}{board_}</div></details> : <>{written}{board_}</>}
    {!bare && <details><summary>Loop, sound and view options</summary><div className="stack">
      {(chordal || guided) && howTo}
      <div className="row">{p.sections?.map(([n, a, b]) => <button key={n} type="button" className="chip" aria-pressed={!!loop && loop[0] === a - 1 && loop[1] === b - 1} onClick={() => { const same = loop && loop[0] === a - 1 && loop[1] === b - 1; setLoop(same ? null : [a - 1, b - 1]); if (on) setTimeout(restart) }}>{n} ({a}–{b})</button>)}{loop && <button type="button" className="chip" onClick={() => setLoop(null)}>Whole piece</button>}</div>
      <p className="small dim">Tap a bar{chordal && ' name'} to loop it. Hold Shift and tap another to extend.</p>
      <div className="row">
        <label className="check"><input type="checkbox" checked={guitar} onChange={(e) => setGuitar(e.target.checked)} />Example guitar</label>
        <label className="check"><input type="checkbox" checked={click} onChange={(e) => setClick(e.target.checked)} />Metronome click</label>
        {slots && <label className="check"><input type="checkbox" checked={band} onChange={(e) => setBand(e.target.checked)} />Backing band</label>}
        <label className="check"><input type="checkbox" checked={countIn} onChange={(e) => setCountIn(e.target.checked)} />Count-in</label>
      </div>
      <div className="half"><Range label="Guitar volume" value={settings.guitar} min={0} max={1} step={0.05} show={`${Math.round(settings.guitar * 100)}%`} onChange={(guitar) => setSettings({ guitar })} /><Range label="Click volume" value={settings.click} min={0} max={1} step={0.05} show={`${Math.round(settings.click * 100)}%`} onChange={(click) => setSettings({ click })} />{slots && <Range label="Band volume" value={settings.backing} min={0} max={1} step={0.05} show={`${Math.round(settings.backing * 100)}%`} onChange={(backing) => setSettings({ backing })} />}
        <Range label="Stop after" value={goal} min={0} max={20} show={goal ? plural(goal, 'round') : 'no limit'} onChange={setGoal} /></div>
      <div className="row"><button type="button" className="chip" onClick={() => setBpm(Math.max(30, Math.round(p.bpm[0] * 0.6)))}>Very slow</button><button type="button" className="chip" onClick={() => setBpm(p.bpm[0])}>Starting tempo</button><button type="button" className="chip" onClick={() => setBpm(p.bpm[1])}>Target ({p.bpm[1]})</button></div>
      <Seg label="Notation" value={view} onChange={setView} options={[['tab', 'Tab'], ['staff', 'Staff'], ['both', 'Both']] as const} />
      <p className="small dim"><Term k="TAB">Tab</Term> key: ⊓ down, V up, <b>h</b> hammer-on, <b>p</b> pull-off, slanted line slide, curved arrow bend (full = two frets, ½ = one), ~ vibrato, × muted, ‹12› harmonic, (5) held over, <Term k="P.M.">P.M.</Term> palm mute, dot under a note: stop it short.</p>
      <p className="small dim">Keys: Space play, ↑↓ tempo, R restart, L loop, M click.</p>
    </div></details>}
  </div>
}

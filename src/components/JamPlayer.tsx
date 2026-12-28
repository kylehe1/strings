import { Pause, Play } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { type Jam, PROGRESSIONS } from '../content/jams'
import { drum, now, silence, wake } from '../lib/audio'
import { FULL, type Mix, PARTS, STYLES, parseBars, playBand } from '../lib/band'
import { chord, degreeOf } from '../lib/chords'
import { QUALITIES, SCALES, diatonic, mod, pcOf, places, prettyDegree, rootFor, scaleById, spell, spellAll } from '../lib/theory'
import { Transport } from '../lib/transport'
import { setSettings, useStore } from '../store'
import type { Run } from './Rate'
import { Fretboard, type Mark } from './Fretboard'
import { Field, Range, Select, Tempo, fail, plural, useFrame, useKeys } from './ui'

const PROMPTS = ['Use only two notes for the next eight bars.', 'Play for two bars, then stay silent for two.', 'Start every phrase after beat 1.', 'Repeat your last idea with a different rhythm.', 'Land on the third of each new chord.', 'One note, eight different ways.', 'Sing it first, then play it.', 'End each phrase on the root.', 'Stay on one string.', 'Play as quietly as you can, then grow.', 'Slide into your first note.', 'Leave out the note you use most.']
const group = {}
export const JamPlayer = ({ jam, onRun }: { jam: Jam; onRun?: (r: Run) => void }) => {
  const backing = useStore((s) => s.settings.backing)
  const [bars, setBars] = useState(jam.bars), [bpm, setBpm] = useState(jam.bpm), [style, setStyle] = useState(jam.style), [meter, setMeter] = useState(jam.meter.join('/')), [key, setKey] = useState(jam.key), [mode, setMode] = useState(jam.mode), [scale, setScale] = useState(jam.scale)
  const [mix, setMix] = useState<Mix>(FULL), [on, setOn] = useState(false), [at, setAt] = useState({ slot: 0, bar: 0, beat: -1, round: 0 }), [guide, setGuide] = useState<'chord' | 'scale' | 'none'>('chord'), [prompts, setPrompts] = useState(true), [pi, setPi] = useState(0), [rounds, setRounds] = useState(0), [count, setCount] = useState(true)
  const m = meter.split('/').map(Number) as [number, number], barLen = (m[0] * 4) / m[1]
  const parsed = useMemo(() => { try { const s = parseBars(bars, barLen); return s.length ? { slots: s, err: '' } : { slots: null, err: 'Add at least one chord.' } } catch (e) { return { slots: null, err: (e as Error).message } } }, [bars, barLen])
  const slots = parsed.slots ?? parseBars(jam.bars, barLen), total = slots.at(-1)!.start + slots.at(-1)!.dur
  const live = useRef({ slots, style, m, mix, rounds, total }); live.current = { slots, style, m, mix, rounds, total }
  const tr = useRef<Transport | null>(null), since = useRef(0)
  const stop = () => { if (!tr.current) return; tr.current.stop(); tr.current = null; silence(group); setOn(false); const sec = now() - since.current; if (sec > 5) onRun?.({ sec, bpm, src: 'self' }) }
  const begin = async () => {
    try { await wake() } catch (e) { fail(e); return }
    since.current = now()
    tr.current = new Transport(bpm, (a, b, time) => {
      const L = live.current, bl = (L.m[0] * 4) / L.m[1], end = L.rounds ? L.rounds * L.total : Infinity
      for (let x = Math.ceil(a - 1e-6); x < Math.min(0, b); x++) drum(mod(x, bl) < 1e-6 ? 'clickHi' : 'click', time(x), 0.8, 'click', group)
      const s0 = Math.max(0, a), s1 = Math.min(b, end); if (s1 > s0) playBand(L.style, L.slots, L.m, s0, s1, time, L.mix, group)
    })
    tr.current.start(count ? -barLen : 0); setOn(true)
  }
  useEffect(() => () => { tr.current?.stop(); tr.current = null; silence(group) }, [])
  useEffect(() => { stop(); setBars(jam.bars); setBpm(jam.bpm); setStyle(jam.style); setMeter(jam.meter.join('/')); setKey(jam.key); setMode(jam.mode); setScale(jam.scale) }, [jam]) // eslint-disable-line
  useFrame(() => {
    const b = tr.current?.beat() ?? 0
    if (rounds && b >= rounds * total) { stop(); return }
    const p = mod(Math.max(0, b), total), slot = slots.findIndex((s) => p >= s.start && p < s.start + s.dur), n = { slot: Math.max(0, slot), bar: b < 0 ? -1 : Math.floor(p / barLen), beat: b < 0 ? Math.floor(b) : Math.floor(mod(p, barLen) * (m[1] / 4)), round: Math.max(0, Math.floor(b / total)) }
    if (n.slot !== at.slot || n.bar !== at.bar || n.beat !== at.beat || n.round !== at.round) { if (n.round !== at.round && n.round % 2 === 0) setPi((x) => x + 1); setAt(n) }
  }, on)
  const tempo = (v: number) => { setBpm(v); tr.current?.setBpm(v) }
  useKeys({ ' ': () => (on ? stop() : void begin()), ArrowUp: () => tempo(Math.min(220, bpm + 2)), ArrowDown: () => tempo(Math.max(40, bpm - 2)) })
  const cur = chord(slots[Math.min(at.slot, slots.length - 1)].chord), next = slots[(at.slot + 1) % slots.length].chord, f = QUALITIES[cur.quality].formula, sc = scaleById(scale), pcs = spellAll(key, sc.formula).map(pcOf)
  const third = f.find((d) => /3/.test(d))
  const marks: Mark[] = guide === 'none' ? [] : places((x) => (guide === 'scale' && pcs.includes(x % 12)) || !!degreeOf(x, cur.root, f), 0, 12).map((p) => { const d = degreeOf(p.midi, cur.root, f); return { s: p.s, f: p.f, role: d === '1' ? 'root' : d ? 'tone' : 'dim', label: d ? prettyDegree(d) : spell(key, degreeOf(p.midi, key, sc.formula)!) } })
  const rekey = (k: string, mo: Jam['mode']) => { const shift = pcOf(k) - pcOf(key); setKey(k); if (mo === mode) setBars(slotsText(bars, shift)); else { setMode(mo); setBars(PROGRESSIONS[0][1](diatonic(k, mo).map((c) => c.name))) } }
  return <div className="stack-l">
    <section className="stack">
      <div className="ctl"><button type="button" className="btn main big" onClick={() => (on ? stop() : void begin())} disabled={!parsed.slots}>{on ? <Pause /> : <Play />}{on ? 'Stop' : 'Start the band'}</button><Tempo value={bpm} min={40} max={220} onChange={tempo} /><Range label="Band volume" value={backing} min={0} max={1} step={0.05} show={`${Math.round(backing * 100)}%`} onChange={(b) => setSettings({ backing: b })} /></div>
      <div className="row" style={{ gap: '2rem', alignItems: 'flex-end' }} aria-live="off"><div><span className="small dim">Now</span><div className="readout" style={{ fontSize: 'clamp(3rem,10vw,5.4rem)' }}>{cur.name}</div></div><div className="dim"><span className="small">Next</span><div className="readout" style={{ fontSize: '2rem' }}>{next}</div></div><div className="beats" style={{ gap: '0.3rem' }}>{Array.from({ length: m[0] }, (_, i) => <span key={i} style={{ width: '1.6rem', height: '1.6rem', fontSize: '0.75rem' }} className={on && at.bar >= 0 && at.beat === i ? 'now' : ''}>{i + 1}</span>)}</div><span className="mono small dim">{on ? (at.bar < 0 ? 'count-in' : `bar ${at.bar + 1} of ${Math.round(total / barLen)} · round ${at.round + 1}`) : ''}</span></div>
      <div className="neck scroll" style={{ minHeight: '4.4rem' }} aria-label="Progression">{slots.map((s, i) => <div key={i} style={{ flex: s.dur, minWidth: '3.2rem' }} className={on && at.bar >= 0 && i === at.slot ? 'here' : ''}><b>{s.chord}</b></div>)}</div>
      {prompts && <p className="note"><strong>Try this:</strong> {PROMPTS[pi % PROMPTS.length]} <button type="button" className="term" onClick={() => setPi(pi + 1)}>another</button></p>}
      {guide !== 'none' && <><Fretboard marks={marks} to={12} label="Notes for the current chord" /><p className="small dim">Squares: root of {cur.name}. Light circles: chord tones ({spellAll(cur.root, f).join(' ')}).{guide === 'scale' && ` Dark circles: the rest of ${key} ${sc.name.toLowerCase()}.`} Strong target now: <strong>{spell(cur.root, third ?? f[1] ?? '1')}</strong>{third ? ', the third' : ', the fifth'}.</p></>}
      <div className="row"><Select label="Fretboard guide" value={guide} onChange={setGuide} options={[['chord', 'Chord tones'], ['scale', 'Scale and chord tones'], ['none', 'Hidden: play by ear']]} /><Select label="Suggested scale" value={scale} onChange={setScale} options={SCALES.map((s) => [s.id, `${key} ${s.name.toLowerCase()}`])} /><label className="check"><input type="checkbox" checked={prompts} onChange={(e) => setPrompts(e.target.checked)} />Prompts</label></div>
    </section>
    <details><summary>Change the band</summary><div className="stack">
      <div className="half">
        <Select label="Key" value={key} onChange={(k) => rekey(k, mode)} options={Array.from({ length: 12 }, (_, i) => rootFor(i, scaleById(mode === 'major' ? 'major' : 'minor').formula)).map((k) => [k, k])} />
        <Select label="Major or minor" value={mode} onChange={(x) => rekey(key, x)} options={[['major', 'Major'], ['minor', 'Minor']]} />
        <Select label="Style" value={style} onChange={setStyle} options={Object.entries(STYLES).map(([k, s]) => [k, `${s.name} · ${s.feel}`])} />
        <Select label="Time signature" value={meter} onChange={(x) => { stop(); setMeter(x) }} options={[['4/4', '4/4'], ['3/4', '3/4'], ['6/8', '6/8']]} />
        <Select label="Common progressions" value="" onChange={(i) => { if (i !== '') setBars(PROGRESSIONS[+i][1](diatonic(key, mode).map((c) => c.name))) }} options={[['', 'Choose…'], ...PROGRESSIONS.map((p, i) => [String(i), p[0]] as [string, string])]} />
        <Range label="Stop after" value={rounds} min={0} max={12} show={rounds ? plural(rounds, 'round') : 'keep going'} onChange={setRounds} />
      </div>
      <Field label="Chords: one bar between each |. Two chords share a bar."><input value={bars} spellCheck={false} className="mono" onChange={(e) => setBars(e.target.value)} aria-invalid={!!parsed.err} /></Field>{parsed.err && <p className="small bad" role="alert">{parsed.err}. Try names like Am, G, F♯m, D7, Cmaj7 or E5.</p>}
      <div className="half">{PARTS.map((p) => <Range key={p} label={`${p[0].toUpperCase()}${p.slice(1)}`} value={mix[p]} min={0} max={1} step={0.05} show={mix[p] ? `${Math.round(mix[p] * 100)}%` : 'muted'} onChange={(v) => setMix({ ...mix, [p]: v })} />)}</div>
      <label className="check"><input type="checkbox" checked={count} onChange={(e) => setCount(e.target.checked)} />One bar count-in</label>
    </div></details>
  </div>
}
/** Moves written chords by semitones, respelling each root. */
export const slotsText = (bars: string, shift: number) => bars.split('|').map((b) => b.trim().split(/\s+/).map((n) => { try { const c = chord(n); return rootFor(mod(pcOf(c.root) + shift, 12), QUALITIES[c.quality].formula) + QUALITIES[c.quality].suffix } catch { return n } }).join(' ')).join(' | ')

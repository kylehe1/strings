import { play } from '../lib/audio'
import { type Voicing, chordMidi } from '../lib/chords'
import { type Ev, type Score, heldShapes } from '../lib/music'
import { ChordBox } from './ChordBox'
import { fail } from './ui'

const near = (a: number, b: number) => Math.abs(a - b) < 1e-3
/** '6–5–4' when a stroke catches only part of the held shape. */
const part = (e: Ev, v?: Voicing) => (e.notes.length && !e.notes[0].dead && v && e.notes.length < v.frets.filter((f) => f !== null).length ? e.notes.map((n) => n.s).sort((a, b) => b - a) : undefined)

interface Props { score: Score; active: number; /** Beat being heard, from the start of the score. Null when stopped. */ pos: number | null; lead: number; pulse: number; loop: [number, number] | null; onBar?: (bar: number, extend: boolean) => void }
/** Chord work: the shape in your hand, the one after it, and what the strumming hand does. */
export const ChordView = ({ score, active, pos, lead, pulse, loop, onBar }: Props) => {
  const held = heldShapes(score), L = score.barLen, inLoop = (e: Ev) => !loop || (e.start >= loop[0] * L - 1e-6 && e.start < (loop[1] + 1) * L - 1e-6)
  const span = score.events.flatMap((e, i) => (inLoop(e) ? [i] : [])), at = active >= 0 ? active : span[0], cur = held[at], e = score.events[at]
  const k = span.indexOf(at), nextAt = [...span.slice(k + 1), ...span.slice(0, k)].find((i) => held[i]?.id !== cur?.id), next = nextAt === undefined ? undefined : held[nextAt]
  const shapes = span.map((i) => held[i]).filter((v, i, a): v is Voicing => !!v && a.findIndex((x) => x?.id === v.id) === i)
  const until = nextAt === undefined ? Infinity : score.events[nextAt].start - (pos ?? 0) + (nextAt < at ? (loop ? loop[1] + 1 - loop[0] : score.bars) * L : 0)
  const soon = pos !== null && until <= pulse + 1e-3, bar = Math.floor(e.start / L + 1e-6), hits = score.events.flatMap((x, i) => (Math.floor(x.start / L + 1e-6) === bar ? [{ x, i }] : [])), struck = part(e, cur)
  const names = Array.from({ length: score.bars }, (_, b) => [...new Set(score.events.flatMap((x, i) => (Math.floor(x.start / L + 1e-6) === b && held[i] ? [held[i]!.name] : [])))].join(' '))
  // Two shapes keep their places, so your eyes learn where each one lives. More than two scroll through now and next.
  const pair = shapes.length <= 2, boxes = pair ? shapes : [cur!, next!]
  const count = (x: Ev) => { const b = (x.start - bar * L) / pulse, f = b - Math.floor(b + 1e-3); return near(f, 0) || f < 1e-3 ? String(Math.floor(b + 1e-3) + 1) : near(f, 0.5) ? '&' : near(f, 0.25) ? 'e' : near(f, 0.75) ? 'a' : '·' }
  return <div className="stack chords">
    {boxes.length > 0 && <div className={`shapes ${boxes.length === 1 ? 'one' : pair ? 'pair' : 'flow'}`}>{boxes.map((v, i) => {
      const now = pair ? v.id === cur?.id : !i
      return <button key={pair ? v.id : i} type="button" className={now ? 'now' : soon ? 'soon' : ''} aria-label={`Hear ${v.name}`} onClick={() => void play(chordMidi(v)).catch(fail)}>
        <span className="tag">{boxes.length === 1 ? 'Hold' : now ? 'Now' : soon ? 'Get ready' : 'Next'}</span><strong>{v.name}</strong><ChordBox v={v} struck={now ? struck : undefined} /></button>
    })}</div>}
    {score.bars > 1 && shapes.length > 1 && <div className="bars" role="group" aria-label="Bars. Tap one to loop it.">{names.map((n, b) => { const on = b === bar && (active >= 0 || !!loop), sel = !!loop && b >= loop[0] && b <= loop[1]; return onBar ? <button key={b} type="button" className={on ? 'on' : ''} aria-pressed={sel} aria-label={`Bar ${b + 1}, ${n}`} onClick={(x) => onBar(b, x.shiftKey)}>{n || '–'}</button> : <span key={b} className={on ? 'on' : ''}>{n || '–'}</span> })}</div>}
    <div className="strum" role="img" aria-label={`Bar ${bar + 1}: ${hits.map(({ x }) => `${count(x)} ${!x.notes.length ? 'rest' : `${x.notes[0].dead ? 'muted ' : ''}${x.pick === 'u' ? 'up' : 'down'}`}`).join(', ')}`}>
      {hits.map(({ x, i }) => { const p = part(x, held[i]); return <span key={i} className={`${i === active ? 'on' : ''} ${x.accent ? 'acc' : ''}`} style={{ flexGrow: x.dur }}>
        <b>{!x.notes.length ? '–' : x.tie ? '⌒' : x.pick === 'u' ? '↑' : '↓'}</b><i>{x.notes[0]?.dead ? 'mute' : p && hits.length <= 8 ? (x.shape ? p.join('·') : 'open') : x.accent ? 'strong' : ''}</i><small>{count(x)}</small></span> })}
    </div>
    <div className="pulse-row" aria-hidden="true">{Array.from({ length: Math.round(L / pulse) }, (_, b) => <i key={b} className={pos !== null && Math.floor((pos - bar * L) / pulse + 1e-3) === b ? 'on' : ''} />)}<span>{lead ? `Count-in ${lead}` : pos !== null && soon ? `${next?.name} is next` : ''}</span></div>
  </div>
}
export const ChordKey = ({ score }: { score: Score }) => {
  const held = heldShapes(score)
  return held.some(Boolean) && <p className="small dim">Numbers are fingers: 1 index, 2 middle, 3 ring, 4 pinky. O rings open, X stays silent.{score.events.some((e, i) => part(e, held[i])) && ' Amber strings are the ones to strike.'} Tap a chord to hear it.</p>
}

import { Play } from 'lucide-react'
import { type ReactNode, useEffect, useState } from 'react'
import type { Demo } from '../content/types'
import { now, note, play, strum, wake } from '../lib/audio'
import { chord, chordMidi, degreeOf } from '../lib/chords'
import { STANDARD, midiAt, midiName, pcOf, places, prettyDegree, scaleById, spell, spellAll } from '../lib/theory'
import { useStore } from '../store'
import { ChordBox, chordMistakes, placement } from './ChordBox'
import { Fretboard } from './Fretboard'
import { Metronome } from './Metronome'
import { TabPlayer } from './TabPlayer'
import { Tuner } from './Tuner'
import { A, Range, Seg, fail } from './ui'

type Part = { id: string; name: string; x: number; y: number; what: string; use: string; avoid: string }
const PARTS: Part[] = [
  { id: 'head', name: 'Headstock', x: 52, y: 96, what: 'The end of the neck, where the strings are wound.', use: 'Turn the machines here to tune.', avoid: 'Do not lean the guitar on it; knocks here put it out of tune or worse.' },
  { id: 'machines', name: 'Tuning machines', x: 74, y: 62, what: 'Geared pegs that tighten or loosen each string.', use: 'Small, slow turns while the note rings. Finish by tuning upward.', avoid: 'Never crank several turns without checking the pitch: strings snap.' },
  { id: 'nut', name: 'Nut', x: 118, y: 96, what: 'The slotted strip at the end of the fretboard. It sets string spacing and one end of the vibrating length.', use: 'Look here to trace a string to its machine.', avoid: 'If strings ping while tuning, the slot is sticking. Do not file it yourself.' },
  { id: 'neck', name: 'Neck', x: 232, y: 138, what: 'The long wooden part your fretting hand moves along. A metal truss rod inside keeps it straight.', use: 'Let the thumb rest lightly on the back.', avoid: 'Do not adjust the truss rod as a beginner.' },
  { id: 'board', name: 'Fretboard', x: 196, y: 84, what: 'The front face of the neck, where fingers press the strings.', use: 'Wipe it dry after playing.', avoid: 'Avoid household cleaners.' },
  { id: 'frets', name: 'Frets', x: 262, y: 84, what: 'Metal wires. Each is one semitone. The wire, not your finger, sets the pitch.', use: 'Press just behind the wire, on the nut side.', avoid: 'Do not press on top of the wire: it chokes the note.' },
  { id: 'dots', name: 'Fret markers', x: 300, y: 96, what: 'Dots at 3, 5, 7, 9, a double at 12, then the pattern repeats.', use: 'Read the small dots on the edge facing you.', avoid: 'Avoid tipping the guitar up to see the front.' },
  { id: 'strings', name: 'Strings', x: 366, y: 84, what: 'Six steel strings. 6 is thick and low, 1 is thin and high.', use: 'Wipe them down after playing and change them when they sound dull.', avoid: 'Trim new string ends: they are sharp.' },
  { id: 'body', name: 'Body', x: 480, y: 160, what: 'A mostly solid slab that holds the hardware and balances the guitar.', use: 'Rest your picking forearm on its upper edge.', avoid: 'Belt buckles scratch the back.' },
  { id: 'neckpu', name: 'Neck pickup', x: 458, y: 96, what: 'Magnets and coils that turn string movement into a signal. Near the neck the sound is rounder.', use: 'Try it for clean chords and warm melodies.', avoid: 'Keep loose metal and strong magnets away.' },
  { id: 'bridgepu', name: 'Bridge pickup', x: 540, y: 96, what: 'The same device closer to the bridge, where the sound is brighter and tighter.', use: 'Try it for riffs with gain.', avoid: 'If it is piercing, lower treble before giving up on it.' },
  { id: 'bridge', name: 'Bridge', x: 584, y: 72, what: 'Anchors the strings to the body and passes them over the saddles.', use: 'Rest the side of your palm here for palm muting.', avoid: 'Do not press down hard: on a tremolo it bends the pitch.' },
  { id: 'saddles', name: 'Saddles', x: 584, y: 112, what: 'Small adjustable supports, usually one per string. They set height and exact string length.', use: 'Note if one string buzzes everywhere: height may be the cause.', avoid: 'Leave the screws alone until you or a technician are doing a setup.' },
  { id: 'trem', name: 'Tremolo arm (some guitars)', x: 612, y: 140, what: 'A lever that slackens the strings for dips and shimmer.', use: 'Press gently, let it return by itself.', avoid: 'On a floating bridge, change strings one at a time.' },
  { id: 'selector', name: 'Pickup selector', x: 520, y: 150, what: 'A switch that chooses which pickups you hear.', use: 'Flick through every position when setting a sound.', avoid: 'Check it first if the sound suddenly changes: it is easy to knock.' },
  { id: 'volume', name: 'Volume knob', x: 560, y: 158, what: 'Sets how much signal leaves the guitar. With gain, it also cleans up the sound.', use: 'Start at full. Roll back for a cleaner tone.', avoid: 'If there is no sound, check this before anything else.' },
  { id: 'tone', name: 'Tone knob', x: 592, y: 164, what: 'Rolls off high frequencies.', use: 'Start at full and turn down if it is harsh.', avoid: 'A forgotten low setting makes everything dull.' },
  { id: 'jack', name: 'Output jack', x: 640, y: 158, what: 'Where the cable goes in.', use: 'Loop the cable through the strap so a tug does not pull it out.', avoid: 'Do not keep playing with a loose jack: tighten the nut before wires twist.' },
  { id: 'strap', name: 'Strap buttons', x: 676, y: 96, what: 'Two pegs that hold the strap, one at each end of the body.', use: 'Tug the strap before you trust it.', avoid: 'Worn strap holes slip. Replace the strap or add locks.' },
]
const Anatomy = () => {
  const [id, setId] = useState('head'), left = useStore((s) => s.profile.hand === 'left')
  const [type, setType] = useState<'s' | 'h'>('s')
  const p = PARTS.find((x) => x.id === id)!, fx = (x: number) => (left ? 720 - x : x)
  const pu = (x: number, w: number) => <rect x={x - w / 2} y="68" width={w} height="56" rx="6" fill="#141414" stroke="#77736b" />
  return <div className="stack">
    <Seg label="Guitar style" value={type} onChange={setType} options={[['s', 'Three single-coils, tremolo'], ['h', 'Two humbuckers, fixed bridge']] as const} />
    <div className="scroll"><svg viewBox="0 0 720 200" width="100%" style={{ minWidth: 560 }} role="group" aria-label="Electric guitar. Choose a part to read about it.">
      <g transform={left ? 'translate(720 0) scale(-1 1)' : undefined}>
        <path d="M20 78l76-10 22 12v32l-22 12-66 6q-16-26-10-52z" fill="#5b4432" stroke="#8b6a4d" />
        {[0, 1, 2, 3, 4, 5].map((i) => <g key={i}><circle cx={38 + i * 12} cy={86 + i * 2.6} r="3" fill="#cfc8b8" /><rect x={33 + i * 12} y={64 - i * 1.3} width="8" height="10" rx="3" fill="#cfc8b8" /></g>)}
        <path d={type === 's' ? 'M418 52q-22-34 16-36 40 4 62 22 60 10 104-16 66-16 76 44 6 40-8 82-24 46-88 26-46-24-92-4-40 20-66 4-22-20-2-42z' : 'M418 46q-4-28 40-28 46 4 60 28 40 6 72-22 70-14 90 42 8 50-14 92-34 40-92 16-50-22-88-4-52 20-72-14-6-22 4-44z'} fill={type === 's' ? '#7e3b2d' : '#8a5a22'} stroke="#c08a5a" />
        <rect x="116" y="78" width="330" height="36" fill="#2b211a" stroke="#5b4432" /><rect x="114" y="77" width="5" height="38" fill="#f4f1ea" />
        {Array.from({ length: 21 }, (_, i) => 119 + 440 * (1 - 2 ** (-(i + 1) / 12))).map((x, i) => <line key={i} x1={x} x2={x} y1="78" y2="114" stroke="#b5ad9b" strokeWidth="1.5" />)}
        {[3, 5, 7, 9, 15, 17, 19].map((f) => <circle key={f} cx={119 + 440 * (1 - 2 ** (-(f - 0.5) / 12))} cy="96" r="3" fill="#cfc8b8" />)}
        {[87, 105].map((y) => <circle key={y} cx={119 + 440 * (1 - 2 ** (-11.5 / 12))} cy={y} r="3" fill="#cfc8b8" />)}
        {type === 's' ? <>{pu(458, 14)}{pu(499, 14)}{pu(540, 14)}</> : <>{pu(462, 30)}{pu(538, 30)}</>}
        <rect x="572" y="70" width="24" height="52" rx="3" fill="#cfc8b8" />{[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x="577" y={76 + i * 7.2} width="14" height="5" fill="#77736b" />)}
        {type === 's' && <path d="M596 118q30 20 4 46" fill="none" stroke="#e9e4d8" strokeWidth="4" strokeLinecap="round" />}
        <rect x="512" y="146" width="16" height="6" rx="2" fill="#141414" /><path d="M520 149l5-9" stroke="#f4f1ea" strokeWidth="3" />
        <circle cx="560" cy="156" r="9" fill="#141414" stroke="#cfc8b8" /><circle cx="592" cy="162" r="9" fill="#141414" stroke="#cfc8b8" /><circle cx="640" cy="156" r="6" fill="#cfc8b8" /><circle cx="640" cy="156" r="3" fill="#141414" /><circle cx="678" cy="96" r="4" fill="#cfc8b8" />
        {[0, 1, 2, 3, 4, 5].map((i) => <line key={i} x1={38 + (5 - i) * 12} x2="584" y1={82 + i * 5.6} y2={78.5 + i * 7.2} stroke="#e9e4d8" strokeWidth={0.6 + (5 - i) * 0.22} />)}
      </g>
      {PARTS.filter((x) => type === 's' || x.id !== 'trem').map((x, i) => <g key={x.id} role="button" tabIndex={0} aria-label={x.name} aria-pressed={x.id === id} style={{ cursor: 'pointer' }} onClick={() => setId(x.id)} onMouseEnter={() => setId(x.id)} onFocus={() => setId(x.id)}>
        <circle cx={fx(x.x)} cy={x.y} r="15" fill="transparent" /><circle cx={fx(x.x)} cy={x.y} r="9" fill={x.id === id ? '#f5a442' : '#121212'} stroke="#f5a442" strokeWidth="1.6" /><text x={fx(x.x)} y={x.y + 3.5} textAnchor="middle" fontSize="9.5" fontWeight="700" fill={x.id === id ? '#121212' : '#f5a442'} fontFamily="var(--mono)">{i + 1}</text></g>)}
    </svg></div>
    <div className="chips">{PARTS.filter((x) => type === 's' || x.id !== 'trem').map((x, i) => <button key={x.id} type="button" className="chip" aria-pressed={x.id === id} onClick={() => setId(x.id)}><span className="mono small">{i + 1}</span>&nbsp;{x.name}</button>)}</div>
    <div className="note" aria-live="polite"><h3>{p.name}</h3><p>{p.what}</p><p><strong>You: </strong>{p.use}</p><p><strong>Avoid: </strong>{p.avoid}</p></div>
  </div>
}

const AMP = { gain: ['How hard the signal is pushed. More gives grit, sustain and noise.', 2.5], bass: ['Low end. Too much is boomy, too little is thin.', 5], middle: ['The body of the note, and what keeps you audible with others.', 5], treble: ['Brightness and pick attack. Too much is harsh.', 5], reverb: ['A sense of room. Keep it low for technical work.', 1.5], volume: ['How loud it all is. The first thing to turn down and the last to turn up.', 2] } as const
const Amp = () => {
  const [v, set] = useState<Record<string, number>>(Object.fromEntries(Object.entries(AMP).map(([k, x]) => [k, x[1]])))
  const advice = v.volume > 6 ? 'Start lower. You should be able to talk over it.' : v.gain > 6 ? 'High gain: great for riffs, but chords blur and every stray string is loud. Turn it down for technique work.' : v.gain > 4 ? 'On the edge of breakup: soft notes are clean, hard ones growl.' : v.treble > 7 && v.bass < 4 ? 'Thin and sharp. Bring treble back towards the middle.' : v.bass > 7 && v.treble < 4 ? 'Boomy and dull. Trade some bass for treble.' : v.middle < 2.5 ? 'Scooped mids sound big alone and vanish with a band.' : 'A good clean starting point.'
  return <div className="stack"><div className="panel" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(6.5rem, 1fr))', gap: '1rem' }}>
    {Object.entries(AMP).map(([k, [text]]) => <label key={k} className="stack-s" style={{ justifyItems: 'center', textAlign: 'center' }} title={text}>
      <svg viewBox="-30 -30 60 60" width="66" aria-hidden="true">{Array.from({ length: 11 }, (_, i) => <line key={i} x1="0" x2="0" y1="-27" y2="-23" stroke="#aaa69c" strokeWidth="1.5" transform={`rotate(${-140 + i * 28})`} />)}<circle r="19" fill="#0d0d0d" stroke="#5a5750" strokeWidth="1.5" /><line x1="0" x2="0" y1="-7" y2="-17" stroke="#f5a442" strokeWidth="3" transform={`rotate(${-140 + v[k] * 28})`} /></svg>
      <span className="small" style={{ textTransform: 'capitalize', fontWeight: 600 }}>{k} <span className="mono dim">{v[k]}</span></span>
      <input type="range" min="0" max="10" step="0.5" value={v[k]} aria-label={k} onChange={(e) => set({ ...v, [k]: +e.target.value })} /><span className="small dim">{text}</span></label>)}
  </div><p className="note" aria-live="polite">{advice} <span className="dim">These numbers are a starting point. Every amp responds differently, so trust your ears.</span></p></div>
}

const Tones = () => {
  const run = (f: (t: number) => void) => () => void wake().then((c) => f(c.currentTime + 0.05)).catch(fail)
  const em = chordMidi(chord('Em')), n = (midi: number, when: number, o: Partial<Parameters<typeof note>[0]> = {}) => note({ midi, when, dur: 1.6, ...o })
  const list: [string, string, (t: number) => void][] = [
    ['Clean chord', 'Every note is separate', (t) => strum(em, t, 2.4)], ['Overdriven chord', 'The same notes blur together', (t) => strum(em, t, 2.4, { tone: 'drive' })], ['Overdriven power chord', 'Two notes stay clear', (t) => strum([40, 47, 52], t, 2.4, { tone: 'drive' })],
    ['Soft, medium, strong', 'The attack changes, not only the volume', (t) => [0.3, 0.6, 1].forEach((vel, i) => n(55, t + i * 0.8, { vel, dur: 0.7 }))], ['Sustained note', 'It fades by itself', (t) => n(52, t, { dur: 4 })], ['Stopped note', 'You end it', (t) => n(52, t, { dur: 0.25 })],
    ['Palm muted', 'Short and thick', (t) => [0, 1, 2, 3].forEach((i) => n(40, t + i * 0.25, { touch: 'palm', dur: 0.24, tone: 'drive' }))], ['Dead notes', 'Rhythm without pitch', (t) => [0, 1, 2, 3].forEach((i) => n(50, t + i * 0.2, { touch: 'dead', dur: 0.1 }))], ['Arpeggio', 'A chord, one string at a time', (t) => em.forEach((m, i) => n(m, t + i * 0.2, { dur: 3 - i * 0.2 }))],
    ['Slide', 'Pitch travels in steps under one finger', (t) => { n(50, t, { dur: 0.45 }); n(52, t + 0.5, { slideFrom: 50, soft: true, dur: 1.6 }) }], ['Bend', 'A whole tone, by pushing the string', (t) => n(62, t, { bend: 2, bendKind: 'up', dur: 2 })], ['Vibrato', 'Small repeated bends', (t) => n(64, t, { vib: true, dur: 2.4 })],
  ]
  return <div className="stack-s"><p className="small dim">Synthesised examples made in your browser. They show the difference between techniques; your own guitar will sound richer.</p><div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(15rem, 1fr))', gap: '0.5rem' }}>{list.map(([t, d, f]) => <button key={t} type="button" className="btn" style={{ justifyContent: 'flex-start', height: 'auto', padding: '0.6rem 0.9rem', textAlign: 'left', whiteSpace: 'normal' }} onClick={run(f)}><Play /><span>{t}<span className="small dim" style={{ display: 'block', fontWeight: 400 }}>{d}</span></span></button>)}</div></div>
}

const Fig = ({ title, children, view = '0 0 220 170' }: { title: string; children: ReactNode; view?: string }) => <figure className="panel"><svg viewBox={view} width="100%" role="img" aria-label={title} fill="none" stroke="#e9e4d8" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">{children}</svg><figcaption className="small dim">{title}</figcaption></figure>
const T = ({ x, y, children, c = '#aaa69c', a = 'start' }: { x: number; y: number; children: ReactNode; c?: string; a?: 'start' | 'middle' | 'end' }) => <text x={x} y={y} fontSize="10.5" fill={c} stroke="none" textAnchor={a}>{children}</text>
const Posture = () => <div className="half">
  <Fig title="From the front: headstock a little higher than the body, shoulders level, forearm resting on the guitar."><circle cx="110" cy="26" r="15" /><path d="M110 41v52M70 58q40-14 80 0M88 93h44M88 93l-14 44v24M132 93l16 44v24" /><path d="M76 96q18-16 42 0 10 20-12 26-34 6-30-26z" fill="#7e3b2d" stroke="#c08a5a" /><path d="M116 100l78-30" stroke="#b59a68" strokeWidth="8" /><path d="M70 58l-10 30 32 12" stroke="#f5a442" /><path d="M150 58l24 26-10-6" stroke="#f5a442" /><path d="M56 48h108" stroke="#6fcf9f" strokeWidth="1" strokeDasharray="4 4" /><T x={4} y={46} c="#6fcf9f">level</T><T x={196} y={62}>up</T><T x={4} y={104}>forearm rests</T></Fig>
  <Fig title="From the side: the guitar leans back only slightly. Sit tall enough to see the side dots, not the front."><circle cx="96" cy="26" r="15" /><path d="M94 42q-8 30-2 60h52v52M92 102l-22 0" /><path d="M108 58l12 56" stroke="#c08a5a" strokeWidth="9" /><path d="M98 54q26 10 22 34" stroke="#f5a442" /><path d="M120 34l16 34" stroke="#6fcf9f" strokeWidth="1" strokeDasharray="4 4" /><T x={138} y={62} c="#6fcf9f">side dots</T><T x={132} y={96}>small gap</T><path d="M60 102v52M40 154h130" stroke="#5a5750" /></Fig>
  <Fig title="From above: the neck points slightly forward, so the fretting wrist can stay close to straight."><circle cx="80" cy="60" r="15" /><path d="M44 62q36 24 74 0" /><path d="M58 96h60" stroke="#c08a5a" strokeWidth="18" /><path d="M116 96l84-26" stroke="#b59a68" strokeWidth="6" /><path d="M116 96h84" stroke="#6fcf9f" strokeWidth="1" strokeDasharray="4 4" /><path d="M118 64q42 4 50 24l-2-10" stroke="#f5a442" /><T x={154} y={114} c="#6fcf9f">slightly forward</T></Fig>
</div>
const Thumb = () => <div className="half">
  <Fig title="Reach: thumb low behind the neck, knuckles arched, space under the palm. Good for wide shapes."><path d="M60 60h100q-6 46-50 46t-50-46z" fill="#5b4432" stroke="#8b6a4d" />{[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={68 + i * 17} cy="53" r="2.5" fill="#e9e4d8" stroke="none" />)}<path d="M108 108l-2 26q30 20 66-6 26-30 10-70-8-20-34-22l-14 14" stroke="#f5a442" /><T x={62} y={150}>thumb behind</T><T x={136} y={30} a="middle">tips land upright</T></Fig>
  <Fig title="Leverage: thumb over the top edge, hand turned. Good for bends, vibrato and muting string 6."><path d="M60 70h100q-6 46-50 46t-50-46z" fill="#5b4432" stroke="#8b6a4d" />{[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={68 + i * 17} cy="63" r="2.5" fill="#e9e4d8" stroke="none" />)}<path d="M66 56l-14-6-6 30q20 60 78 60 56-8 50-66-6-24-40-22l-22 8" stroke="#f5a442" /><T x={14} y={38}>thumb touches 6</T><T x={150} y={156}>palm closer</T></Fig>
</div>
const Pick = () => <div className="half">
  <Fig title="Grip: the pick lies on the side of the curled index finger. The thumb rests flat on top, showing about 5 mm."><path d="M30 60h70q20 2 22 18-2 14-18 14H80" /><path d="M36 108q50 10 74-12 18-12 26-6 4 10-12 20-34 26-88 20" stroke="#f5a442" /><path d="M118 84l44 8-34 20z" fill="#f5a442" stroke="#ffb45a" /><T x={164} y={96}>5 mm</T><T x={36} y={50}>index, curled</T><T x={36} y={148}>thumb, flat</T></Fig>
  <Fig title="Depth and angle: only the last 1–2 mm crosses the string, with the leading edge tilted a few degrees."><path d="M20 110h180" stroke="#b59a68" strokeWidth="5" /><path d="M20 74h180" stroke="#c9c5bb" strokeWidth="2" /><g transform="rotate(12 110 60)"><path d="M88 30h44l-22 50z" fill="#f5a442" stroke="#ffb45a" /></g><path d="M150 40v44l-6-8M150 84l6-8" strokeWidth="2" /><T x={160} y={64}>down ⊓</T><path d="M54 84V40l-6 8M54 40l6 8" strokeWidth="2" /><T x={8} y={64}>up V</T><T x={110} y={140} a="middle">small path, wrist only</T></Fig>
</div>

/** Where on the fret space, and how hard. A model for exploring, not a measurement. */
const Press = () => {
  const [at, setAt] = useState(40), [force, setForce] = useState(45)
  const need = 28 + (100 - at) * 0.55, state = at > 96 ? 'choke' : force < need * 0.45 ? 'thud' : force < need ? 'buzz' : force > need + 30 ? 'sharp' : 'clear'
  const words = { choke: 'On top of the wire: the finger chokes the note. Move back a little.', thud: 'Muted thud: touching, not pressing.', buzz: 'Buzz: the string rattles on the wire. Move closer before you press harder.', clear: 'Clear, with the least effort that works from here.', sharp: 'Clear, but you are pressing harder than needed. The note goes sharp and the hand tires.' }
  const x = 70 + at * 1.9
  return <div className="stack"><div className="panel"><svg viewBox="0 0 340 120" width="100%" style={{ maxWidth: '40rem', margin: '0 auto' }} role="img" aria-label={words[state]}><rect x="20" y="86" width="300" height="24" fill="#2b211a" /><rect x="66" y="74" width="7" height="14" rx="3" fill="#b5ad9b" /><rect x="262" y="74" width="7" height="14" rx="3" fill="#b5ad9b" /><path d={`M20 62L70 ${66 + force * 0.04}L${x} ${66 + Math.min(20, force * 0.24)}L265 ${state === 'buzz' || state === 'thud' ? 70 : 73}L330 58`} fill="none" stroke="#e9e4d8" strokeWidth="2.5" /><path d={`M${x - 13} 0v${52 + Math.min(20, force * 0.24)}a13 13 0 0 0 26 0V0`} fill="#d9a783" stroke="#8a5f44" /><text x="265" y="102" fontSize="10" fill="#aaa69c" textAnchor="middle">wire</text></svg></div>
    <div className="half"><Range label="Finger position (left is far from the wire)" value={at} min={0} max={100} show={at > 90 ? 'on the wire' : at > 65 ? 'just behind' : at > 30 ? 'middle' : 'too far'} onChange={setAt} /><Range label="Pressure" value={force} min={0} max={100} show={`${force}%`} onChange={setForce} /></div>
    <p className={`note ${state === 'clear' ? 'good' : ''}`} aria-live="polite">{words[state]}</p><button type="button" className="btn" style={{ width: 'fit-content' }} onClick={() => void play(60, state === 'thud' || state === 'choke' ? { touch: 'dead', dur: 0.2 } : state === 'buzz' ? { touch: 'palm', dur: 0.6, vel: 0.5 } : { dur: 2, ...(state === 'sharp' && { midi: 60, bend: 0.25, bendKind: 'pre' as const, dur: 5 }) }).catch(fail)}><Play />Hear roughly how that sounds</button></div>
}
const Tuning = () => {
  const v = [['E5', 76], ['A4', 69], ['D4', 62], ['G3', 55]] as const
  const Row = ({ name, notes, gaps }: { name: string; notes: (readonly [string, number])[]; gaps: string[] }) => <div className="stack-s"><h3>{name}</h3><div className="row" style={{ gap: '0.25rem' }}>{notes.map(([n, m], i) => <span key={n + i} className="row" style={{ gap: '0.25rem' }}><button type="button" className="btn mono" onClick={() => void play(m).catch(fail)}>{n}</button>{gaps[i] && <span className={`small ${gaps[i] === 'M3' ? 'amber' : 'dim'}`}>{gaps[i]}</span>}</span>)}</div></div>
  return <div className="stack"><Row name="Violin: perfect fifths" notes={[...v].reverse()} gaps={['P5', 'P5', 'P5']} /><Row name="Guitar: perfect fourths, with one major third" notes={[...STANDARD].reverse().map((m) => [midiName(m), m] as const)} gaps={['P4', 'P4', 'P4', 'M3', 'P4']} /><p className="small dim">P5 is seven semitones, P4 is five, M3 is four. Tap to hear them.</p></div>
}
const ChordsDemo = ({ names }: { names: string[] }) => {
  const [i, setI] = useState(0), v = chord(names[Math.min(i, names.length - 1)])
  return <div className="stack">{names.length > 1 && <Seg label="Chord" value={i} onChange={setI} options={names.map((n, k) => [k, n] as const)} />}
    <div className="half"><div className="stack" style={{ justifyItems: 'center' }}><ChordBox v={v} w={210} /><div className="row"><button type="button" className="btn" onClick={() => void play(chordMidi(v)).catch(fail)}><Play />Strum</button><button type="button" className="btn" onClick={() => void play(chordMidi(v), { arp: true }).catch(fail)}>One string at a time</button></div></div>
      <div className="stack-s"><h3>{v.name} · {v.label}</h3><ul className="stack-s small">{placement(v).map((p) => <li key={p}>{p}</li>)}</ul><p className="small dim">Check: pick each string from low to high. {chordMistakes(v)[0]}</p><p className="small dim">Square = root. Numbers are fingers: 1 index to 4 little. The letters are the notes you hear.</p></div></div></div>
}
const ScaleDemo = ({ d }: { d: Extract<Demo, { kind: 'scale' }> }) => {
  const s = scaleById(d.scale), pcs = spellAll(d.root, s.formula).map(pcOf)
  const marks = places((m) => pcs.includes(m % 12), d.from, d.to).map((p) => { const deg = degreeOf(p.midi, d.root, s.formula)!; return { s: p.s, f: p.f, label: d.degrees ? prettyDegree(deg) : spell(d.root, deg), role: deg === '1' ? 'root' as const : 'tone' as const } })
  return <div className="stack-s"><Fretboard marks={marks} from={d.from} to={d.to} label={`${d.root} ${s.name}`} /><p className="small dim">{d.root} {s.name.toLowerCase()}: {spellAll(d.root, s.formula).join(' ')}. Squares are the root. Tap any note.</p></div>
}
const BendDemo = () => <div className="stack"><Fig view="0 0 340 120" title="Bends push the string across the fretboard. Two or three fingers push together and the wrist turns; the fingers stay firm."><path d="M20 30h300M20 90h300" stroke="#77736b" strokeWidth="1.5" /><path d="M20 70L170 34L320 70" stroke="#f5a442" /><path d="M20 70h300" stroke="#c9c5bb" strokeDasharray="4 5" strokeWidth="1.5" /><circle cx="170" cy="34" r="11" fill="#d9a783" stroke="none" /><circle cx="142" cy="41" r="9" fill="#d9a783" stroke="none" opacity=".75" /><circle cx="116" cy="47" r="8" fill="#d9a783" stroke="none" opacity=".5" /><T x={184} y={30}>ring finger plays</T><T x={34} y={58}>1 and 2 support</T></Fig><div className="row"><button type="button" className="btn" onClick={() => void wake().then(() => { const t = now() + 0.05; note({ midi: 64, when: t, dur: 1 }); note({ midi: 62, when: t + 1.2, dur: 2, bend: 2, bendKind: 'up' }) }).catch(fail)}><Play />Target, then bend to it</button><A className="btn" href="/tools/bend">Open the bend trainer</A></div></div>
const TriadDemo = () => {
  const [q, setQ] = useState<'maj' | 'min' | 'sus4' | 'sus2'>('maj'), mid = { maj: 64, min: 63, sus4: 65, sus2: 62 }[q], names = { maj: 'E', min: 'E♭', sus4: 'F', sus2: 'D' }[q]
  useEffect(() => { if (mid !== 64) void play([48, 55, 60, mid]).catch(() => {}) }, [mid])
  return <div className="stack-s"><Seg label="Middle note" value={q} onChange={(v) => { setQ(v); if (v === 'maj') void play([48, 55, 60, 64]).catch(() => {}) }} options={[['sus2', 'C D G · sus2'], ['min', 'C E♭ G · minor'], ['maj', 'C E G · major'], ['sus4', 'C F G · sus4']] as const} /><p className="small dim" aria-live="polite">C and G stay. Only the middle note moves: now {names}.</p></div>
}

export const DemoView = ({ d }: { d: Demo }) => {
  switch (d.kind) {
    case 'anatomy': return <Anatomy />
    case 'amp': return <Amp />
    case 'tones': return <Tones />
    case 'posture': return <Posture />
    case 'thumb': return <Thumb />
    case 'pick': return <Pick />
    case 'press': return <Press />
    case 'tuning': return <Tuning />
    case 'tuner': return <div className="panel"><Tuner small /></div>
    case 'metronome': return <div className="panel"><Metronome small /></div>
    case 'chords': return <ChordsDemo names={d.names} />
    case 'scale': return <ScaleDemo d={d} />
    case 'notes': { const strings = d.strings ?? [1, 2, 3, 4, 5, 6]; const pcs = d.pcs?.map(pcOf); return <Fretboard from={d.from} to={d.to} strings={strings} marks={places((m) => !pcs || pcs.includes(m % 12), d.from, d.to, strings).filter((p) => pcs || strings.length < 6 || !midiName(midiAt(p.s, p.f)).includes('♯')).map((p) => ({ s: p.s, f: p.f, label: midiName(p.midi).replace(/\d/, ''), role: pcs?.[0] === p.midi % 12 ? 'root' : 'tone' }))} /> }
    case 'tab': return <div className="stack-s"><TabPlayer p={{ id: d.caption, title: d.caption, tab: d.tab, pos: d.pos, meter: d.meter, bpm: [d.bpm, d.bpm], tone: d.tone }} bare /><p className="small dim">{d.caption}</p></div>
    case 'bend': return <BendDemo />
    case 'vibrato': return <div className="row"><button type="button" className="btn" onClick={() => void play(64, { dur: 2.6 }).catch(fail)}><Play />Plain note</button><button type="button" className="btn" onClick={() => void play(64, { dur: 2.6, vib: true }).catch(fail)}><Play />With vibrato</button><A className="btn" href="/tools/vibrato">See your own vibrato</A></div>
    case 'triad': return <TriadDemo />
    case 'circle': return <A className="btn" href="/theory#circle">Open the interactive circle of fifths</A>
    case 'recorder': return <A className="btn main" href="/journal?tab=recordings">Open the recorder</A>
    case 'planner': return <A className="btn main" href="/practice">Open the session builder</A>
  }
}

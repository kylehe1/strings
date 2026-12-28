import { useState } from 'react'
import { Field, Range, Seg, Select, useKeys } from '../components/ui'
import { firstPlan } from '../content/first'
import { blank, setProfile, useStore, type Profile } from '../store'
import { begin } from './Session'
import { go } from '../router'

export const GENRES = ['Classic rock', 'Alternative rock', 'Indie', 'Blues', 'Blues rock', 'Hard rock', 'Metal rhythm', 'Pop punk', 'Pop', 'Funk', 'Clean atmospheric', 'Ballad', 'Acoustic-style']
export const Chips = ({ value, options, onChange, label }: { value: string[]; options: readonly string[]; onChange: (v: string[]) => void; label: string }) => <div className="chips" role="group" aria-label={label}>{options.map((g) => <button key={g} type="button" className="chip" aria-pressed={value.includes(g)} onClick={() => onChange(value.includes(g) ? value.filter((x) => x !== g) : [...value, g])}>{g}</button>)}</div>
const KNOW = ['Intervals by ear', 'Major and minor keys', 'Chord construction', 'Roman numerals', 'Reading staff notation'] as const

export default function Onboarding() {
  const saved = useStore((s) => s.profile), [p, set] = useState<Profile>(saved.onboarded ? saved : blank().profile), [step, setStep] = useState(0), put = (x: Partial<Profile>) => set((o) => ({ ...o, ...x }))
  const finish = (first: boolean) => { setProfile({ ...p, onboarded: true }); if (first) begin(firstPlan()); else go('/', true) }
  useKeys({ Enter: () => { if (step < 3) setStep(step + 1) } })
  const pages = [
    <div className="stack" key="0"><p className="mono amber">Strings</p><h1>Fifteen years of violin. Day one of guitar.</h1><p className="dim" style={{ fontSize: '1.1rem' }}>Your ear, rhythm and practice habits come with you. Your hands start fresh, so that is where the time goes. Four short screens, all optional, then your first session.</p>
      <Field label="What should I call you? (optional)"><input value={p.name} maxLength={40} autoComplete="given-name" onChange={(e) => put({ name: e.target.value })} /></Field>
      <div className="field"><span className="legend">Which hand holds the pick?</span><Seg label="Playing hand" value={p.hand} onChange={(hand) => put({ hand })} options={[['right', 'Right'], ['left', 'Left']] as const} /></div></div>,
    <div className="stack" key="1"><h1>Your guitar</h1><Select label="Type" value={p.guitar} onChange={(guitar) => put({ guitar })} options={[['', 'Not sure'], ['Double-cut, single-coils, tremolo', 'Double-cut with three single-coils and a tremolo'], ['Single-cut, single-coils, fixed bridge', 'Single-cut with single-coils, fixed bridge'], ['Humbuckers, fixed bridge', 'Humbuckers, fixed bridge'], ['Locking or floating tremolo', 'Floating or locking tremolo'], ['Semi-hollow or hollow', 'Semi-hollow or hollow body']]} />
      <div className="field"><span className="legend">Frets, if you know</span><Seg label="Number of frets" value={p.frets} onChange={(frets) => put({ frets })} options={[[21, '21'], [22, '22 or not sure'], [24, '24']] as const} /></div>
      <Select label="How will you hear it?" value={p.amp} onChange={(amp) => put({ amp })} options={[['', 'Not sure yet'], ['Amplifier', 'Amplifier'], ['Headphone amp', 'Headphone amp'], ['Audio interface and software', 'Audio interface and software'], ['Unplugged', 'Unplugged for now']]} />
      <label className="check"><input type="checkbox" checked={p.mic} onChange={(e) => put({ mic: e.target.checked })} /><span>I would like microphone feedback<span className="small dim" style={{ display: 'block' }}>Your browser will ask when you first use it. Sound stays on this device. Everything works without it.</span></span></label></div>,
    <div className="stack" key="2"><h1>What do you want to play?</h1><Chips label="Styles" value={p.genres} options={GENRES} onChange={(genres) => put({ genres })} /><Field label="Guitarists or bands you love"><input value={p.inspire} onChange={(e) => put({ inspire: e.target.value })} /></Field><Field label="The thing you most want to be able to play"><input value={p.dream} onChange={(e) => put({ dream: e.target.value })} /></Field></div>,
    <div className="stack" key="3"><h1>How you practise</h1><Range label="Usual session" value={p.minutes} min={5} max={90} step={5} show={`${p.minutes} min`} onChange={(minutes) => put({ minutes })} /><Range label="Days a week" value={p.days} min={1} max={7} onChange={(days) => put({ days })} />
      <Seg label="Structure" value={p.style} onChange={(style) => put({ style })} options={[['structured', 'Tell me what to do'], ['flexible', 'Leave me some room']] as const} /><Seg label="Notation" value={p.notation} onChange={(notation) => put({ notation })} options={[['tab', 'Tab'], ['staff', 'Staff'], ['both', 'Both']] as const} />
      <label className="check"><input type="checkbox" checked={p.theory} onChange={(e) => put({ theory: e.target.checked })} />Show optional theory notes</label>
      <div className="field"><span className="legend">Already comfortable with (hides nothing physical)</span><Chips label="Known topics" value={p.knows} options={KNOW} onChange={(knows) => put({ knows })} /></div></div>,
  ]
  return <main className="onb"><div className="bar-meter" role="progressbar" aria-label="Setup" aria-valuenow={step + 1} aria-valuemax={4}><i style={{ width: `${(step + 1) * 25}%` }} /></div><div key={step} className="fade">{pages[step]}</div>
    <div className="row end">{step ? <button type="button" className="btn" onClick={() => setStep(step - 1)}>Back</button> : <button type="button" className="btn quiet" onClick={() => finish(false)}>Skip setup</button>}{step < 3 ? <button type="button" className="btn main big" onClick={() => setStep(step + 1)}>{step ? 'Next' : 'Begin'}</button> : <div className="row"><button type="button" className="btn quiet" onClick={() => finish(false)}>Look around first</button><button type="button" className="btn main big" onClick={() => finish(true)}>Start my first session</button></div>}</div>
    {step === 3 && <p className="small dim">Want to test your ear first? <button type="button" className="term" onClick={() => { finish(false); go('/ear?check=1') }}>Take the two-minute listening check</button>. It only affects ear training.</p>}</main>
}

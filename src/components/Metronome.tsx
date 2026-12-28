import { Maximize, Pause, Play } from 'lucide-react'
import { useRef } from 'react'
import { setSettings, useStore } from '../store'
import { type Accent, SIGS, metro, tap, useMetro } from './metro'
import { Range, Seg, Select, Tempo, useKeys } from './ui'

export const Metronome = ({ small }: { small?: boolean }) => {
  const m = useMetro(), s = useStore((x) => x.settings), box = useRef<HTMLDivElement>(null)
  useKeys({ ' ': metro.toggle, ArrowUp: () => metro.bpm(m.bpm + 1), ArrowDown: () => metro.bpm(m.bpm - 1), t: tap, g: metro.good }, !small)
  return <div className="stack" ref={box} style={{ background: 'var(--bg)', alignContent: 'center' }}>
    <div className="tuner">
      <div className="readout" aria-live="polite">{m.bpm}</div>
      <p className="small dim">beats per minute · one beat is a {SIGS[m.sig].unit}</p>
      <div className="beats" role="group" aria-label="Beats. Tap to change accent.">{m.beats.map((a, i) => <button key={i} type="button" className={`${a === 2 ? 'acc' : a === 0 ? 'off' : ''} ${m.on && m.beat === i && !m.silent ? 'now' : ''}`} aria-label={`Beat ${i + 1}: ${a === 2 ? 'accented' : a ? 'normal' : 'silent'}`} onClick={() => metro.set({ beats: m.beats.map((x, k) => (k === i ? (((x + 2) % 3) as Accent) : x)) })}>{i + 1}</button>)}</div>
      <p className="small dim" style={{ minHeight: '1.5em' }}>{m.on ? (m.bar < 0 ? 'Count-in' : m.silent ? 'Silent bar. Keep counting.' : `Bar ${m.bar + 1}`) : 'Tap a beat: accent, normal, silent.'}</p>
      <div className="ctl" style={{ justifyContent: 'center' }}><button type="button" className="btn main big" onClick={metro.toggle}>{m.on ? <Pause /> : <Play />}{m.on ? 'Stop' : 'Start'}</button><Tempo value={m.bpm} step={1} onChange={metro.bpm} /><button type="button" className="btn big" onPointerDown={tap} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap() } }}>Tap tempo</button>{!small && <button type="button" className="btn icon big" aria-label="Full screen" onClick={() => void (document.fullscreenElement ? document.exitFullscreen() : box.current?.requestFullscreen?.())}><Maximize /></button>}</div>
      {m.error && <p className="alert" role="alert">{m.error}</p>}
      <div style={{ width: '100%', maxWidth: '34rem' }}><input type="range" min="30" max="300" value={m.bpm} aria-label="Tempo" onChange={(e) => metro.bpm(+e.target.value)} /></div>
    </div>
    <div className="stack" style={{ justifyItems: 'center' }}>
      <Seg label="Time signature" value={m.sig} onChange={(v) => metro.sig(v)} options={Object.keys(SIGS).map((k) => [k, k === 'custom' ? 'Custom' : k] as const)} />
      {m.sig === 'custom' && <Range label="Beats in a bar" value={m.beats.length} min={1} max={16} onChange={(v) => metro.sig('custom', v)} />}
      {!small && <Seg label="Subdivision" value={m.sub} onChange={(sub) => metro.set({ sub })} options={[[1, 'Beat only'], [2, 'In two'], [3, 'Triplets'], [4, 'In four']] as const} />}
    </div>
    {!small && <>
      <div className="half">
        <Range label="Swing (in two or four)" value={m.swing} min={50} max={75} show={m.swing === 50 ? 'straight' : `${m.swing}%${m.swing === 67 ? ' triplet' : ''}`} onChange={(swing) => metro.set({ swing })} />
        <Range label="Click volume" value={s.click} min={0} max={1} step={0.05} show={`${Math.round(s.click * 100)}%`} onChange={(click) => setSettings({ click })} />
      </div>
      <div className="row"><Seg label="Click sound" value={s.clickSound} onChange={(clickSound) => setSettings({ clickSound })} options={[['click', 'Click'], ['wood', 'Woodblock'], ['soft', 'Soft']] as const} /><label className="check"><input type="checkbox" checked={m.countIn} onChange={(e) => metro.set({ countIn: e.target.checked })} />One bar count-in</label></div>
      <hr className="rule" />
      <div className="half">
        <section className="stack"><h2>Change tempo as you go</h2>
          <Select label="When" value={m.ramp} onChange={(ramp) => metro.set({ ramp, good: 0 })} options={[['off', 'Stay at one tempo'], ['bars', 'Every few bars'], ['reps', 'After good repetitions'], ['ladder', 'Ladder: two up, one back']]} />
          {m.ramp !== 'off' && <><Range label={m.ramp === 'reps' ? 'Good repetitions' : 'Bars per step'} value={m.every} min={1} max={16} onChange={(every) => metro.set({ every })} /><Range label="Step" value={m.by} min={1} max={20} show={`${m.by} BPM`} onChange={(by) => metro.set({ by })} /><Range label="Target (set it lower to slow down)" value={m.target} min={30} max={300} show={`${m.target} BPM`} onChange={(target) => metro.set({ target })} /></>}
          {m.ramp === 'reps' && <button type="button" className="btn" onClick={metro.good}>That one was clean ({m.good}/{m.every})</button>}
        </section>
        <section className="stack"><h2>Test your own pulse</h2>
          <Range label="Silent bars" value={m.rest} min={0} max={8} show={m.rest ? `${m.play} on, ${m.rest} silent` : 'none'} onChange={(rest) => metro.set({ rest })} />
          {m.rest > 0 && <Range label="Audible bars" value={m.play} min={1} max={8} onChange={(play) => metro.set({ play })} />}
          <Range label="Randomly drop clicks" value={m.drop} min={0} max={80} step={5} show={m.drop ? `${m.drop}%` : 'none'} onChange={(drop) => metro.set({ drop })} />
          <Range label="Polyrhythm: extra even pulses per bar" value={m.poly} min={0} max={9} show={m.poly ? `${m.poly} against ${m.beats.length}` : 'off'} onChange={(poly) => metro.set({ poly })} />
          <p className="small dim">To click only on 2 and 4, tap beats 1 and 3 until they are dashed.</p>
        </section>
      </div>
      <p className="small dim">Keys: Space start or stop, ↑↓ tempo, T tap, G good repetition.</p>
    </>}
  </div>
}

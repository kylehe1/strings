import { useEffect, useRef, useState } from 'react'
import { type Score, sounding } from '../lib/music'
import { midiName } from '../lib/theory'

/** Standard notation from the same events. Guitar is written an octave above where it sounds. */
export default function Staff({ score, width, flats, active }: { score: Score; width: number; flats: boolean; active: number }) {
  const box = useRef<HTMLDivElement>(null), els = useRef<(SVGElement | undefined)[]>([])
  const [error, setError] = useState('')
  useEffect(() => {
    let live = true
    void (async () => {
      const V = await import('vexflow/bravura')
      await document.fonts.ready
      const el = box.current
      if (!live || !el) return
      el.replaceChildren(); els.current = []
      const per = Math.max(1, Math.min(4, Math.floor(width / 230))), rows = Math.ceil(score.bars / per), h = 122
      const r = new V.Renderer(el, V.Renderer.Backends.SVG)
      r.resize(width, rows * h + 20)
      const c = r.getContext()
      for (let b = 0; b < score.bars; b++) {
        const row = Math.floor(b / per), col = b % per, lead = col === 0 ? 46 + (b === 0 ? 24 : 0) : 0
        const w = (width - 12 - (row === 0 ? 70 : 46)) / Math.min(per, score.bars - row * per || per)
        const x = 4 + col * w + (col ? (row === 0 ? 70 : 46) : 0)
        const st = new V.Stave(x, row * h + 6, w + lead)
        if (col === 0) st.addClef('treble', 'default', '8vb')
        if (b === 0) st.addTimeSignature(score.meter.join('/'))
        st.setContext(c).draw()
        const ids: number[] = []
        const notes = score.events.flatMap((e, i) => {
          if (e.start < b * score.barLen - 1e-6 || e.start >= (b + 1) * score.barLen - 1e-6) return []
          ids.push(i)
          const dur = ({ 1: 'w', 2: 'h', 4: 'q', 8: '8', 16: '16' } as Record<number, string>)[e.written.den]
          const names = e.notes.map((n) => midiName(sounding(n, e) + 12, flats)).map((n) => /^([A-G])([♯♭]?)(\d)$/u.exec(n)!)
          const order = names.sort((a, z) => +a[3] * 7 + 'CDEFGAB'.indexOf(a[1]) - (+z[3] * 7 + 'CDEFGAB'.indexOf(z[1])))
          const rest = !e.notes.length
          const n = new V.StaveNote({ keys: rest ? ['b/4'] : order.map((m) => `${m[1].toLowerCase()}${m[2] === '♯' ? '#' : m[2] ? 'b' : ''}/${m[3]}`), duration: dur + (rest ? 'r' : e.notes[0].dead ? 'x' : ''), dots: e.written.dot ? 1 : 0, autoStem: true })
          if (e.written.dot) V.Dot.buildAndAttach([n], { all: true })
          return [n]
        })
        const voice = new V.Voice({ numBeats: score.meter[0], beatValue: score.meter[1] }).setStrict(false)
        const trips: InstanceType<typeof V.Tuplet>[] = []
        let run: typeof notes = [], len = 0
        notes.forEach((n, k) => { const e = score.events[ids[k]]; if (!e.written.trip) return; run.push(n); len += e.dur; if (Math.abs(len - Math.round(len)) < 1e-6) { trips.push(new V.Tuplet(run, { numNotes: 3, notesOccupied: 2 })); run = []; len = 0 } })
        voice.addTickables(notes)
        V.Accidental.applyAccidentals([voice], 'C')
        const beams = V.Beam.generateBeams(notes)
        new V.Formatter().joinVoices([voice]).format([voice], Math.max(60, st.getNoteEndX() - st.getNoteStartX() - 16))
        voice.draw(c, st)
        beams.forEach((x) => x.setContext(c).draw()); trips.forEach((x) => x.setContext(c).draw())
        notes.forEach((n, k) => { els.current[ids[k]] = n.getSVGElement() as SVGElement | undefined })
      }
    })().catch((e: unknown) => { if (live) setError(e instanceof Error ? e.message : 'unknown error') })
    return () => { live = false }
  }, [score, width, flats])
  useEffect(() => { els.current.forEach((e, i) => { if (e) e.style.opacity = active < 0 || i === active ? '1' : '0.5' }) }, [active])
  return error ? <p className="alert info">Staff notation could not be drawn ({error}). The tab below is complete.</p> : <div className="staff scroll" ref={box} role="img" aria-label="The same music in standard notation, sounding an octave lower than written" />
}

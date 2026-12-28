import { describe, expect, it } from 'vitest'
import { SHAPES, chord, chordMidi, openVoicings, placeShape, type Voicing } from '../src/lib/chords'
import { parseTab, problems, sounding, transpose } from '../src/lib/music'
import { Onset, Smoother, detect, judge, vibrato } from '../src/lib/pitch'
import { pluck } from '../src/lib/pluck'
import { QUALITIES, SCALES, STANDARD, STRINGS, degree, diatonic, freq, interval, midiAt, midiName, midiOf, mod, pcOf, places, rootFor, spellAll } from '../src/lib/theory'

describe('theory', () => {
  it('has standard tuning at the published frequencies', () => {
    const hz = [329.63, 246.94, 196, 146.83, 110, 82.41]
    STRINGS.forEach((s) => expect(freq(midiAt(s, 0))).toBeCloseTo(hz[s - 1], 1))
    expect(STRINGS.map((s) => midiName(midiAt(s, 0)))).toEqual(['E4', 'B3', 'G3', 'D3', 'A2', 'E2'])
  })
  it('converts both ways between frequency and MIDI', () => {
    for (let m = 40; m < 90; m++) expect(midiOf(freq(m, 442), 442)).toBeCloseTo(m, 9)
  })
  it('tunes in fourths except G to B', () => {
    expect([5, 4, 3, 2, 1].map((s) => STANDARD[s - 1] - STANDARD[s])).toEqual([5, 5, 5, 4, 5])
    expect(midiAt(6, 5)).toBe(midiAt(5, 0))
    expect(midiAt(3, 4)).toBe(midiAt(2, 0))
  })
  it('repeats at fret 12 and rejects positions off the neck', () => {
    STRINGS.forEach((s) => expect(midiAt(s, 12) - midiAt(s, 0)).toBe(12))
    expect(() => midiAt(7, 0)).toThrow(); expect(() => midiAt(1, 25)).toThrow(); expect(() => midiAt(1, -1)).toThrow()
  })
  it('names intervals', () => {
    expect(interval(40, 47).name).toBe('Perfect 5th')
    expect(interval(64, 60)).toEqual({ semitones: -4, name: 'Major 3rd' })
    expect(interval(40, 64).name).toBe('Unison + 2 octaves')
  })
  it('spells scales with one letter per degree', () => {
    expect(spellAll('F♯', SCALES.find((s) => s.id === 'major')!.formula)).toEqual(['F♯', 'G♯', 'A♯', 'B', 'C♯', 'D♯', 'E♯'])
    expect(spellAll('G', SCALES.find((s) => s.id === 'minor')!.formula)).toEqual(['G', 'A', 'B♭', 'C', 'D', 'E♭', 'F'])
    expect(rootFor(10, ['1', '3', '5'])).toBe('B♭')
    expect(rootFor(6, ['1', 'b3', '5'])).toBe('F♯')
  })
  it('keeps every scale formula ascending and inside an octave', () => {
    for (const s of SCALES) {
      const semis = s.formula.map((d) => degree(d).semitones)
      expect(semis, s.id).toEqual([...new Set(semis)].sort((a, b) => a - b))
      expect(semis.at(-1)).toBeLessThan(12)
    }
  })
  it('builds diatonic chords', () => {
    expect(diatonic('G').map((c) => c.name)).toEqual(['G', 'Am', 'Bm', 'C', 'D', 'Em', 'F♯dim'])
    expect(diatonic('A', 'minor').map((c) => c.roman)).toEqual(['i', 'ii°', '♭III', 'iv', 'v', '♭VI', '♭VII'])
  })
  it('finds every place a pitch lives', () => {
    expect(places((m) => m === 64, 0, 24).map((p) => [p.s, p.f])).toEqual([[1, 0], [2, 5], [3, 9], [4, 14], [5, 19], [6, 24]])
  })
})

const check = (v: Voicing) => {
  const f = QUALITIES[v.quality].formula.map((d) => mod(degree(d).semitones, 12))
  const heard = new Set(chordMidi(v).map((m) => mod(m - pcOf(v.root), 12)))
  heard.forEach((h) => expect(f, `${v.id} has a wrong note (${h})`).toContain(h))
  // The fifth may be left out; the notes that define the quality may not.
  QUALITIES[v.quality].formula.filter((d) => d !== '5' || f.length < 4).forEach((d) => expect([...heard], `${v.id} lacks ${d}`).toContain(mod(degree(d).semitones, 12)))
  const down = v.frets.filter((x): x is number => !!x)
  expect(Math.max(...down) - Math.min(...down), `${v.id} span`).toBeLessThanOrEqual(3)
  v.frets.forEach((x, i) => expect(!!v.fingers[i], `${v.id} string ${i + 1}`).toBe(!!x))
  for (const n of [1, 2, 3, 4]) expect(new Set(v.frets.filter((_, i) => v.fingers[i] === n)).size, `${v.id} finger ${n} is on two frets`).toBeLessThanOrEqual(1)
  const order = [1, 2, 3, 4].flatMap((n) => { const i = v.fingers.indexOf(n); return i < 0 ? [] : [v.frets[i]!] })
  expect(order, `${v.id} crosses fingers`).toEqual([...order].sort((a, b) => a - b))
}
describe('chords', () => {
  it('has at least 75 distinct shapes', () => expect(openVoicings.length + SHAPES.length).toBeGreaterThanOrEqual(75))
  it('has playable, correctly spelled open shapes', () => openVoicings.forEach(check))
  it('has playable movable shapes at every root', () => {
    for (const s of SHAPES) for (const r of ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']) check(placeShape(s, r)!)
  })
  it('finds chords by name', () => {
    expect(chordMidi(chord('Em'))).toEqual([40, 47, 52, 55, 59, 64])
    expect(chord('F#m').label).toBe('Em-shape barre')
    expect(chord('C').frets).toEqual([0, 1, 0, 2, 3, null])
  })
})

describe('score', () => {
  it('times notes, rests, dots and triplets', () => {
    const s = parseTab('6.0:8 r 5.2:4. 5.0:8t 5.2 5.3 r:8 | 6.0:1')
    expect(s.events.map((e) => +e.start.toFixed(3))).toEqual([0, 0.5, 1, 2.5, 2.833, 3.167, 3.5, 4])
    expect(s.events[1].notes).toEqual([])
    expect(s.beats).toBe(8)
  })
  it('rejects bars of the wrong length', () => {
    expect(() => parseTab('6.0:4 6.0')).toThrow(/Bar 1/)
    expect(() => parseTab('6.0:8 6.0 6.0 6.0 6.0 6.0', [6, 8])).not.toThrow()
  })
  it('catches impossible technique', () => {
    expect(problems(parseTab('5.5:2 5.3{h}'))[0]).toMatch(/hammer/)
    expect(problems(parseTab('6.1+5.8:1'))[0]).toMatch(/stretch/)
  })
  it('sounds harmonics at the right pitch', () => expect(sounding({ s: 6, f: 7 }, { harm: true })).toBe(59))
  it('transposes only what can move', () => {
    expect(transpose(parseTab('6.3:1'), 2)!.events[0].notes[0].f).toBe(5)
    expect(transpose(parseTab('6.0:1'), 2)).toBeNull()
  })
})

const SR = 48000, N = 4096
const wave = (hz: number, amps: number[], n = N) => Float32Array.from({ length: n }, (_, i) => amps.reduce((a, g, k) => a + g * Math.sin((2 * Math.PI * hz * (k + 1) * i) / SR + k), 0) * 0.2)
const cents = (hz: number, ref: number) => 1200 * Math.log2(hz / ref)
describe('pitch detection', () => {
  it('tracks every fret from low E to the 22nd fret within 3 cents', () => {
    for (let m = 40; m <= 86; m++) expect(Math.abs(cents(detect(wave(freq(m), [1, 0.5, 0.3]), SR)!.hz, freq(m))), midiName(m)).toBeLessThan(3)
  })
  it('reads small detuning in the right direction', () => {
    for (const c of [-30, -8, 8, 30]) expect(cents(detect(wave(82.41 * 2 ** (c / 1200), [1, 0.6]), SR)!.hz, 82.41)).toBeCloseTo(c, 0)
  })
  it('keeps the octave when harmonics are louder than the fundamental', () => {
    expect(cents(detect(wave(82.41, [0.25, 1, 0.8, 0.5]), SR)!.hz, 82.41)).toBeCloseTo(0, 0)
  })
  it('survives moderate noise and stays quiet on silence and noise alone', () => {
    let s = 1; const rnd = () => ((s = (s * 16807) % 2147483647) / 1073741823.5) - 1
    expect(Math.abs(cents(detect(wave(110, [1, 0.5]).map((v) => v + rnd() * 0.03), SR)!.hz, 110))).toBeLessThan(8)
    expect(detect(new Float32Array(N), SR)).toBeNull()
    expect(detect(new Float32Array(N).map(() => rnd() * 0.2), SR)).toBeNull()
  })
  it('does not invent a confident single note from a dissonant pair', () => {
    const two = wave(110, [1]).map((v, i) => v + wave(155.56, [1])[i] * 1)
    const p = detect(two, SR)
    expect(p === null || p.confidence < 0.97).toBe(true)
  }, 20000)
  it('hears the synthesised guitar in tune, attack to decay', () => {
    for (const m of [40, 45, 50, 55, 59, 64, 76, 84]) {
      const b = pluck(SR, freq(m), 2)
      for (const at of [0.05, 0.6, 1.5]) expect(Math.abs(cents(detect(b.subarray(at * SR, at * SR + N), SR, { minRms: 1e-4 })!.hz, freq(m))), `${midiName(m)} at ${at}s`).toBeLessThan(6)
    }
  })
  it('describes errors in words', () => {
    expect(judge(52, 53).text).toBe('One semitone too high')
    expect(judge(52, 51).text).toBe('One semitone too low')
    expect(judge(52, 64.02).text).toMatch(/octave higher/)
    expect(judge(52, 52.1).ok).toBe(true)
  })
  it('ignores a single octave slip but follows a new note', () => {
    const s = new Smoother(); [40, 40, 40].forEach((m) => s.push(m))
    expect(s.push(52)).toBeLessThan(53); expect(s.push(52)).toBe(52)
  })
  it('fires one onset per pluck', () => {
    const o = new Onset(); let hits = 0
    for (let i = 0; i < 200; i++) if (o.push(0.2 * Math.exp(-(i % 50) / 15), i / 60)) hits++
    expect(hits).toBe(4)
  })
  it('measures vibrato width and rate', () => {
    const v = vibrato(Array.from({ length: 120 }, (_, i) => ({ t: i / 60, midi: 64.2 + 0.25 * Math.sin(2 * Math.PI * 5 * (i / 60)) })))!
    expect(v.rate).toBeCloseTo(5, 0); expect(v.widthCents).toBeGreaterThan(40); expect(v.widthCents).toBeLessThan(60)
  })
})

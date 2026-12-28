// Centralised music theory. Every pitch shown or played in the app comes from here.
const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B']
const NATURAL = [0, 2, 4, 5, 7, 9, 11]
const MAJOR = NATURAL

/** Standard tuning as MIDI notes, indexed by string number - 1 (string 1 = high E). */
export const STANDARD = [64, 59, 55, 50, 45, 40]
export const STRINGS = [1, 2, 3, 4, 5, 6]
export const mod = (n: number, m: number) => ((n % m) + m) % m

export const midiAt = (string: number, fret: number, tuning = STANDARD) => {
  if (!Number.isInteger(string) || string < 1 || string > 6) throw new RangeError(`No string ${string}`)
  if (!Number.isInteger(fret) || fret < 0 || fret > 24) throw new RangeError(`No fret ${fret}`)
  return tuning[string - 1] + fret
}
export const freq = (midi: number, a4 = 440) => a4 * 2 ** ((midi - 69) / 12)
export const midiOf = (hz: number, a4 = 440) => 69 + 12 * Math.log2(hz / a4)
export const octave = (midi: number) => Math.floor(midi / 12) - 1

const SHARP = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
const FLAT = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B']
export const pcName = (pc: number, flats = false) => (flats ? FLAT : SHARP)[mod(pc, 12)]
export const midiName = (midi: number, flats = false) => pcName(midi, flats) + octave(midi)

const accidental = (n: number) => (n > 0 ? (n === 2 ? '𝄪' : '♯'.repeat(n)) : n === -2 ? '𝄫' : '♭'.repeat(-n))
export const pcOf = (name: string) => {
  const m = /^([A-G])(.*)$/u.exec(name)
  if (!m) throw new Error(`Bad note name ${name}`)
  let pc = NATURAL[LETTERS.indexOf(m[1])]
  for (const ch of m[2]) pc += ch === '♯' || ch === '#' ? 1 : ch === '♭' || ch === 'b' ? -1 : ch === '𝄪' ? 2 : ch === '𝄫' ? -2 : NaN
  return mod(pc, 12)
}

/** 'b3' -> { number: 3, semitones: 3 }. Numbers above 7 span octaves. */
export const degree = (d: string) => {
  const m = /^([b#]*)(\d+)$/.exec(d)
  if (!m) throw new Error(`Bad degree ${d}`)
  const number = +m[2]
  const shift = [...m[1]].reduce((a, c) => a + (c === '#' ? 1 : -1), 0)
  return { number, semitones: MAJOR[(number - 1) % 7] + 12 * Math.floor((number - 1) / 7) + shift }
}
export const prettyDegree = (d: string) => d.replace('b', '♭').replace('#', '♯')

/** Spells a degree above a root with the correct letter name. */
export const spell = (root: string, d: string) => {
  const { number, semitones } = degree(d)
  const letter = mod(LETTERS.indexOf(root[0]) + number - 1, 7)
  const diff = mod(pcOf(root) + semitones - NATURAL[letter] + 6, 12) - 6
  return LETTERS[letter] + accidental(diff)
}
export const spellAll = (root: string, formula: string[]) => formula.map((d) => spell(root, d))

/** Picks the enharmonic root name that needs the fewest accidentals for a formula. */
export const rootFor = (pc: number, formula: string[]) => {
  const cost = (r: string) => spellAll(r, formula).join('').replace(/[A-G]/g, '').replace(/𝄪|𝄫/gu, '♯♯♯').length
  const [a, b] = [pcName(pc), pcName(pc, true)]
  return cost(b) < cost(a) ? b : a
}

export interface Scale { id: string; name: string; formula: string[]; use: string; chords: string; relation: string }
export const SCALES: Scale[] = [
  { id: 'minor-pent', name: 'Minor pentatonic', formula: ['1', 'b3', '4', '5', 'b7'], use: 'Rock, blues and most first solos. No semitones, so every note sits comfortably over a minor or bluesy groove.', chords: 'Minor, minor 7 and dominant 7 chords on the root', relation: 'Same notes as the major pentatonic a minor third higher' },
  { id: 'major-pent', name: 'Major pentatonic', formula: ['1', '2', '3', '5', '6'], use: 'Open, singing melodies in country, soul and indie. A major scale with its two most tense notes removed.', chords: 'Major, 6 and add9 chords on the root', relation: 'Same notes as the minor pentatonic a minor third lower' },
  { id: 'blues', name: 'Blues', formula: ['1', 'b3', '4', 'b5', '5', 'b7'], use: 'Minor pentatonic plus the ♭5 as a passing colour. Lean through the ♭5; it rarely wants to be a resting place.', chords: 'Dominant 7 and minor chords on the root', relation: 'Minor pentatonic with one added note' },
  { id: 'major', name: 'Major (Ionian)', formula: ['1', '2', '3', '4', '5', '6', '7'], use: 'The reference scale for keys, chord numbers and melody.', chords: 'Major, major 7 and sus chords on the root', relation: 'Its sixth degree starts the relative natural minor' },
  { id: 'minor', name: 'Natural minor (Aeolian)', formula: ['1', '2', 'b3', '4', '5', 'b6', 'b7'], use: 'The default minor sound in rock and pop.', chords: 'Minor and minor 7 chords on the root', relation: 'Same notes as the major scale a minor third higher' },
  { id: 'harmonic-minor', name: 'Harmonic minor', formula: ['1', '2', 'b3', '4', '5', 'b6', '7'], use: 'Raises the seventh so the V chord becomes major and pulls to i. You know the sound from violin repertoire.', chords: 'Minor on the root; dominant 7 on the fifth', relation: 'Natural minor with a raised seventh' },
  { id: 'melodic-minor', name: 'Melodic minor', formula: ['1', '2', 'b3', '4', '5', '6', '7'], use: 'Classical practice raises 6 and 7 going up and lowers them coming down. Jazz and most guitar material uses this raised form in both directions, which is what the app shows.', chords: 'Minor 6 and minor-major 7 on the root', relation: 'Major scale with a lowered third' },
  { id: 'dorian', name: 'Dorian', formula: ['1', '2', 'b3', '4', '5', '6', 'b7'], use: 'Minor with a brighter sixth. Funk vamps and minor grooves that move to a major IV.', chords: 'Minor 7 and minor 6 on the root', relation: 'Same notes as the major scale a whole tone lower' },
  { id: 'phrygian', name: 'Phrygian', formula: ['1', 'b2', 'b3', '4', '5', 'b6', 'b7'], use: 'Dark semitone above the root. Metal riffs and Spanish-tinged lines.', chords: 'Minor on the root with a major chord a semitone above', relation: 'Same notes as the major scale a major third lower' },
  { id: 'lydian', name: 'Lydian', formula: ['1', '2', '3', '#4', '5', '6', '7'], use: 'Major with a floating raised fourth. Atmospheric and cinematic parts.', chords: 'Major and major 7 on the root', relation: 'Same notes as the major scale a perfect fourth lower' },
  { id: 'mixolydian', name: 'Mixolydian', formula: ['1', '2', '3', '4', '5', '6', 'b7'], use: 'Major with a flat seventh. Classic rock riffs and dominant chords.', chords: 'Dominant 7 on the root', relation: 'Same notes as the major scale a perfect fifth lower' },
  { id: 'locrian', name: 'Locrian', formula: ['1', 'b2', 'b3', '4', 'b5', 'b6', 'b7'], use: 'Unstable, because its fifth is diminished. Mostly worth recognising rather than living in.', chords: 'Diminished and half-diminished on the root', relation: 'Same notes as the major scale a semitone higher' },
  { id: 'chromatic', name: 'Chromatic', formula: ['1', 'b2', '2', 'b3', '3', '4', 'b5', '5', 'b6', '6', 'b7', '7'], use: 'Every fret. A coordination tool and a source of passing notes.', chords: 'Passing notes between chord tones of any chord', relation: 'Contains every other scale' },
]
export const scaleById = (id: string) => {
  const s = SCALES.find((x) => x.id === id)
  if (!s) throw new Error(`Unknown scale ${id}`)
  return s
}

export const QUALITIES: Record<string, { name: string; suffix: string; formula: string[]; use: string }> = {
  maj: { name: 'Major', suffix: '', formula: ['1', '3', '5'], use: 'Settled and bright. I, IV and V in a major key.' },
  min: { name: 'Minor', suffix: 'm', formula: ['1', 'b3', '5'], use: 'Darker than major by one lowered note. ii, iii and vi in a major key.' },
  '7': { name: 'Dominant seventh', suffix: '7', formula: ['1', '3', '5', 'b7'], use: 'Wants to resolve down a fifth. The home chord of the blues.' },
  maj7: { name: 'Major seventh', suffix: 'maj7', formula: ['1', '3', '5', '7'], use: 'Soft and open. I and IV in soul, jazz and dreamy indie.' },
  m7: { name: 'Minor seventh', suffix: 'm7', formula: ['1', 'b3', '5', 'b7'], use: 'Relaxed minor. ii in a ii–V–I and most funk vamps.' },
  sus2: { name: 'Suspended second', suffix: 'sus2', formula: ['1', '2', '5'], use: 'No third, so neither major nor minor. Ringing, open parts.' },
  sus4: { name: 'Suspended fourth', suffix: 'sus4', formula: ['1', '4', '5'], use: 'Leans on the third below it. Resolve it to the plain chord.' },
  add9: { name: 'Added ninth', suffix: 'add9', formula: ['1', '3', '5', '9'], use: 'A major chord with an extra shimmer.' },
  power: { name: 'Power chord', suffix: '5', formula: ['1', '5'], use: 'Root and fifth only. Stays clear through distortion.' },
  dim: { name: 'Diminished', suffix: 'dim', formula: ['1', 'b3', 'b5'], use: 'Tense passing chord; vii° in a major key.' },
  aug: { name: 'Augmented', suffix: 'aug', formula: ['1', '3', '#5'], use: 'A raised fifth that wants to move up by semitone.' },
  '6': { name: 'Major sixth', suffix: '6', formula: ['1', '3', '5', '6'], use: 'Warm, slightly vintage alternative to a plain major.' },
  m6: { name: 'Minor sixth', suffix: 'm6', formula: ['1', 'b3', '5', '6'], use: 'Minor with a bittersweet edge; common as iv in a major key.' },
}

export const INTERVALS = ['Unison', 'Minor 2nd', 'Major 2nd', 'Minor 3rd', 'Major 3rd', 'Perfect 4th', 'Tritone', 'Perfect 5th', 'Minor 6th', 'Major 6th', 'Minor 7th', 'Major 7th', 'Octave']
export const interval = (from: number, to: number) => {
  const semis = Math.abs(to - from)
  const name = semis <= 12 ? INTERVALS[semis] : `${INTERVALS[mod(semis, 12)]} + ${Math.floor(semis / 12)} octave${semis >= 24 ? 's' : ''}`
  return { semitones: to - from, name }
}

export interface Place { s: number; f: number; midi: number }
export const places = (test: (midi: number) => boolean, from = 0, to = 22, strings = STRINGS): Place[] =>
  strings.flatMap((s) => Array.from({ length: to - from + 1 }, (_, i) => ({ s, f: from + i, midi: midiAt(s, from + i) }))).filter((p) => test(p.midi))

export const triad = (scale: string[], i: number) => [0, 2, 4].map((k) => scale[(i + k) % 7])
/** Diatonic triads of a seven-note scale with Roman numerals. */
export const diatonic = (root: string, scaleId = 'major') => {
  const f = scaleById(scaleId).formula
  const names = spellAll(root, f)
  const semis = f.map((d) => degree(d).semitones)
  return names.map((n, i) => {
    const t = mod(semis[(i + 2) % 7] - semis[i], 12), v = mod(semis[(i + 4) % 7] - semis[i], 12)
    const q = t === 4 ? (v === 8 ? 'aug' : 'maj') : v === 6 ? 'dim' : 'min'
    const num = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][i]
    const roman = (/[b#]/.test(f[i]) ? prettyDegree(f[i])[0] : '') + (q === 'maj' ? num : q === 'aug' ? num + '+' : num.toLowerCase() + (q === 'dim' ? '°' : ''))
    return { root: n, quality: q, roman, name: n + QUALITIES[q].suffix, notes: triad(names, i) }
  })
}

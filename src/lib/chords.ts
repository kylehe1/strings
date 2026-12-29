import { QUALITIES, STANDARD, degree, midiAt, mod, pcName, pcOf, rootFor, spell } from './theory'

// Every shape here is written by hand and checked by tests: right notes, a reachable span, four fingers or fewer.
export interface Voicing {
  id: string; name: string; root: string; quality: string; label: string
  /** Indexed by string number - 1 (high E first). null = do not play. */
  frets: (number | null)[]
  fingers: number[]
  barre?: { fret: number; from: number; to: number; finger: number }
  difficulty: 1 | 2 | 3 | 4 | 5
  movable: boolean; bass: string; inversion: number
}

type Row = [root: string, quality: string, frets: string, fingers: string, difficulty: number, label?: string]
// Written low string to high string, the way chord shorthand is normally read.
const OPEN: Row[] = [
  ['E', 'min', '022000', '023000', 1], ['A', 'min', 'x02210', '002310', 1], ['E', 'maj', '022100', '023100', 1],
  ['A', 'maj', 'x02220', '001230', 2], ['D', 'maj', 'xx0232', '000132', 2], ['C', 'maj', 'x32010', '032010', 2],
  ['G', 'maj', '320003', '210003', 2], ['G', 'maj', '320033', '210034', 2, 'Four-finger open'], ['D', 'min', 'xx0231', '000231', 2],
  ['F', 'maj', 'xx3211', '003211', 3, 'Small F'],
  ['E', '7', '020100', '020100', 1], ['A', '7', 'x02020', '002030', 1], ['D', '7', 'xx0212', '000213', 2],
  ['G', '7', '320001', '320001', 2], ['C', '7', 'x32310', '032410', 3], ['B', '7', 'x21202', '021304', 3],
  ['C', 'maj7', 'x32000', '032000', 1], ['A', 'maj7', 'x02120', '002130', 2], ['D', 'maj7', 'xx0222', '000111', 2],
  ['E', 'maj7', '021100', '031200', 2], ['F', 'maj7', 'xx3210', '003210', 2], ['G', 'maj7', '320002', '320001', 2],
  ['A', 'm7', 'x02010', '002010', 1], ['E', 'm7', '020000', '020000', 1], ['E', 'm7', '022030', '023040', 2, 'Fuller open'], ['D', 'm7', 'xx0211', '000211', 2],
  ['A', 'sus2', 'x02200', '001200', 1], ['D', 'sus2', 'xx0230', '000130', 1], ['E', 'sus2', '024400', '013400', 3],
  ['A', 'sus4', 'x02230', '001240', 2], ['D', 'sus4', 'xx0233', '000134', 2], ['E', 'sus4', '022200', '023400', 1], ['G', 'sus4', '3x0013', '300014', 3],
  ['C', 'add9', 'x32030', '021030', 2], ['G', 'add9', '3x0203', '200103', 3], ['E', 'add9', '024100', '024100', 3], ['A', 'add9', 'x02420', '001420', 3],
  ['E', 'power', '02xxxx', '010000', 1, 'Two-string open'], ['E', 'power', '022xxx', '011000', 1, 'Three-string open'],
  ['A', 'power', 'x02xxx', '001000', 1, 'Two-string open'], ['A', 'power', 'x022xx', '001100', 1, 'Three-string open'], ['D', 'power', 'xx023x', '000120', 1, 'Three-string open'],
  ['E', 'aug', '032110', '032110', 3], ['C', 'aug', 'x32110', '032110', 3],
  ['C', '6', 'x32210', '042310', 3], ['A', '6', 'x02222', '001111', 2], ['D', '6', 'xx0202', '000102', 1], ['G', '6', '320000', '210000', 1], ['E', '6', '022120', '023140', 3],
  ['A', 'm6', 'x02212', '002314', 3], ['E', 'm6', '022020', '012030', 2], ['D', 'm6', 'xx0201', '000201', 1],
  ['C', 'maj', '332010', '342010', 3, 'C/G · fifth in the bass'], ['D', 'maj', '2x0232', '100243', 3, 'D/F♯ · third in the bass'], ['G', 'maj', 'x20003', '010004', 2, 'G/B · third in the bass'],
]

export interface Shape { id: string; quality: string; label: string; rootString: number; frets: string; fingers: string; difficulty: number }
// Movable shapes, written at the lowest place they can sit. Slide the whole shape to change the root.
export const SHAPES: Shape[] = ([
  ['maj', 'E-shape barre', 6, '133211', '134211', 4], ['maj', 'A-shape barre', 5, 'x13331', '012341', 4], ['maj', 'A-shape, ring-finger barre', 5, 'x1333x', '013330', 4],
  ['maj', 'C-shape barre', 5, 'x43121', '043121', 5], ['maj', 'D-shape', 4, 'xx1343', '001243', 4],
  ['maj', 'Triad, root in the bass', 3, 'xxx331', '000341', 2], ['maj', 'Triad, third in the bass', 1, 'xxx211', '000211', 2], ['maj', 'Triad, fifth in the bass', 2, 'xxx121', '000121', 2],
  ['min', 'Em-shape barre', 6, '133111', '134111', 4], ['min', 'Am-shape barre', 5, 'x13321', '013421', 4],
  ['min', 'Triad, root in the bass', 3, 'xxx321', '000321', 2], ['min', 'Triad, third in the bass', 1, 'xxx111', '000111', 2], ['min', 'Triad, fifth in the bass', 2, 'xxx231', '000231', 2],
  ['7', 'E7-shape barre', 6, '131211', '131211', 4], ['7', 'A7-shape barre', 5, 'x13131', '013141', 4], ['7', 'C7-shape', 5, 'x3231x', '032410', 3],
  ['maj7', 'A-shape', 5, 'x13231', '013241', 4], ['maj7', 'Sixth-string shell', 6, '1x221x', '103420', 3], ['maj7', 'D-shape', 4, 'xx1333', '001333', 3],
  ['m7', 'Em7-shape barre', 6, '131111', '131111', 4], ['m7', 'Am7-shape barre', 5, 'x13121', '013121', 4], ['m7', 'Muted groove shape', 6, '1x111x', '203330', 3],
  ['sus2', 'A-shape', 5, 'x13311', '013411', 4], ['sus4', 'A-shape', 5, 'x13341', '012341', 4], ['sus4', 'E-shape', 6, '133311', '123411', 4],
  ['add9', 'Top four strings', 4, 'xx3213', '003214', 3],
  ['power', 'Two strings, sixth-string root', 6, '13xxxx', '130000', 1], ['power', 'Three strings, sixth-string root', 6, '133xxx', '134000', 2],
  ['power', 'Two strings, fifth-string root', 5, 'x13xxx', '013000', 1], ['power', 'Three strings, fifth-string root', 5, 'x133xx', '013400', 2],
  ['power', 'Two strings, fourth-string root', 4, 'xx13xx', '001300', 1], ['power', 'Three strings, fourth-string root', 4, 'xx134x', '001340', 2],
  ['dim', 'Middle strings', 5, 'x1232x', '012430', 3], ['dim', 'Triad, root in the bass', 3, 'xxx431', '000431', 2], ['aug', 'Triad, root in the bass', 3, 'xxx221', '000231', 2],
  ['6', 'Sixth-string root', 6, '2x132x', '201430', 3], ['6', 'A-shape', 5, 'x13333', '013333', 3], ['m6', 'Sixth-string root', 6, '2x122x', '201330', 3],
] as [string, string, number, string, string, number][]).map(([quality, label, rootString, frets, fingers, difficulty]) =>
  ({ id: `${quality}-${label}`.toLowerCase().replace(/[^a-z0-9]+/g, '-'), quality, label, rootString, frets, fingers, difficulty }))

const parse = (s: string) => [...s].reverse().map((c) => (c === 'x' ? null : +c))

const build = (root: string, quality: string, label: string, frets: (number | null)[], fingers: number[], difficulty: number, movable: boolean): Voicing => {
  const groups = new Map<string, number[]>()
  fingers.forEach((fi, i) => { if (fi && frets[i]) groups.set(`${fi}@${frets[i]}`, [...(groups.get(`${fi}@${frets[i]}`) ?? []), i + 1]) })
  const [key, strings] = [...groups].sort((a, b) => b[1].length - a[1].length)[0] ?? ['', []]
  const barre = strings.length > 1 ? { finger: +key.split('@')[0], fret: +key.split('@')[1], from: Math.max(...strings), to: Math.min(...strings) } : undefined
  const low = frets.findLastIndex((f) => f !== null)
  const semis = mod(STANDARD[low] + frets[low]! - pcOf(root), 12)
  const formula = QUALITIES[quality].formula
  const inversion = Math.max(0, formula.findIndex((d) => mod(degree(d).semitones, 12) === semis))
  const bass = spell(root, formula[inversion])
  return { id: `${root}-${quality}-${label}`, name: root + QUALITIES[quality].suffix, root, quality, label, frets, fingers, barre, difficulty: difficulty as 1, movable, bass, inversion }
}

export const openVoicings: Voicing[] = OPEN.map(([r, q, f, g, d, label]) => build(r, q, label ?? 'Open', parse(f), parse(g) as number[], d, false))

/** Slides a movable shape to a root. Returns null if it runs off the neck. */
export const placeShape = (shape: Shape, root: string, maxFret = 22): Voicing | null => {
  const base = parse(shape.frets), open = STANDARD[shape.rootString - 1]
  const shift = mod(pcOf(root) - open - base[shape.rootString - 1]!, 12)
  const frets = base.map((f) => (f === null ? null : f + shift))
  if (Math.max(...frets.map((f) => f ?? 0)) > maxFret) return null
  return build(root, shape.quality, shape.label, frets, parse(shape.fingers) as number[], shape.difficulty, true)
}

export const chordRoot = (pc: number, quality: string) => rootFor(pc, QUALITIES[quality].formula)
export const voicings = (root: string, quality: string, maxFret = 22): Voicing[] => [
  ...openVoicings.filter((v) => v.quality === quality && pcOf(v.root) === pcOf(root)),
  ...SHAPES.filter((s) => s.quality === quality).flatMap((s) => placeShape(s, root, maxFret) ?? []),
]

/** Looks up a chord by its written name: 'Em', 'F♯m', 'A5', 'Cadd9'. Prefers the open shape. */
export const chord = (name: string): Voicing => {
  const m = /^([A-G][b#♭♯]?)(.*)$/u.exec(name)
  const root = m?.[1].replace('b', '♭').replace('#', '♯')
  const quality = Object.keys(QUALITIES).find((q) => QUALITIES[q].suffix === m?.[2])
  if (!root || !quality) throw new Error(`Unknown chord ${name}`)
  const v = voicings(root, quality)[0]
  if (!v) throw new Error(`No voicing for ${name}`)
  return v
}
let every: Voicing[] | undefined
/** Finds the shape behind a stack written note by note, fingers included. One unplayed string is allowed, but not for pairs. */
export const identify = (notes: { s: number; f: number; finger?: number }[]): Voicing | undefined => {
  if (notes.length < 2 || !notes.some((n) => n.f)) return
  every ??= [...openVoicings, ...SHAPES.flatMap((s) => Array.from({ length: 12 }, (_, pc) => placeShape(s, chordRoot(pc, s.quality)) ?? []).flat())]
  const spare = (v: Voicing) => v.frets.filter((f) => f !== null).length - notes.length
  return every.filter((v) => spare(v) >= 0 && spare(v) <= (notes.length > 2 ? 1 : 0) && notes.every((n) => v.frets[n.s - 1] === n.f && (!n.f || v.fingers[n.s - 1] === n.finger))).sort((a, b) => spare(a) - spare(b))[0]
}
export const chordMidi = (v: Voicing) => v.frets.flatMap((f, i) => (f === null ? [] : [midiAt(i + 1, f)])).reverse()
export const degreeOf = (midi: number, root: string, formula: string[]) => formula.find((d) => mod(degree(d).semitones, 12) === mod(midi - pcOf(root), 12))
export const noteIn = (midi: number, root: string, formula: string[]) => {
  const d = degreeOf(midi, root, formula)
  return d ? spell(root, d) : pcName(midi, root.includes('♭') || root === 'F')
}

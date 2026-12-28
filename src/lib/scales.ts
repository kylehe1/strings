import { degree, mod, pcOf, places, type Place } from './theory'

/** Scale notes reachable in one hand position (five frets, index at `pos`), lowest first, each pitch once. */
export const positionNotes = (root: string, formula: string[], pos: number, strings?: number[]): Place[] => {
  const pcs = formula.map((d) => mod(pcOf(root) + degree(d).semitones, 12))
  const all = places((m) => pcs.includes(m % 12), strings ? 0 : pos, strings ? 15 : pos + 4, strings).sort((a, b) => a.midi - b.midi || a.f - b.f)
  return all.filter((p, i) => !i || p.midi !== all[i - 1].midi)
}
export const PATTERNS: [string, string, string][] = [
  ['up', 'Up', 'Lowest to highest in this position. Name the roots as you pass them.'], ['down', 'Down', 'Highest to lowest. Plan each string change one note early.'], ['both', 'Up and down', 'Turn round without repeating the top note.'],
  ['three', 'Groups of three', '1-2-3, 2-3-4, 3-4-5. The accent moves against the beat.'], ['four', 'Groups of four', '1-2-3-4, 2-3-4-5. A classic way to make a scale sound like a line.'], ['interval', 'Chosen interval', 'Skip through the scale by a fixed distance. Thirds first: they outline chords.'],
  ['random', 'Random order', 'Read ahead. No muscle memory to lean on.'], ['roots', 'Return to the root', 'Every other note is a root, so you learn where home is.'], ['call', 'Call and response', 'Two beats of notes, then two beats of silence for your answer. Make one up.'],
]
/** Turns scale notes into tab in 4/4 eighths, padded with a held last note. */
export const patternTab = (notes: Place[], kind: string, rootPc: number, step = 2, seed = 1): string | null => {
  if (notes.length < 4) return null
  let r = seed * 7919 + 13
  const rnd = (n: number) => (r = (r * 16807) % 2147483647) % n
  const n = notes.length, idx = [...notes.keys()], group = (k: number) => idx.slice(0, n - k + 1).flatMap((i) => Array.from({ length: k }, (_, j) => i + j)), roots = idx.filter((i) => notes[i].midi % 12 === rootPc)
  const seq: (number | null)[] = kind === 'down' ? [...idx].reverse() : kind === 'both' ? [...idx, ...idx.slice(0, -1).reverse()] : kind === 'three' ? group(3) : kind === 'four' ? group(4) : kind === 'interval' ? idx.slice(0, Math.max(0, n - step)).flatMap((i) => [i, i + step])
    : kind === 'random' ? Array.from({ length: 16 }, () => rnd(n)).map((x, i, a) => (i && x === a[i - 1] ? (x + 1) % n : x)) : kind === 'roots' && roots.length ? idx.filter((i) => !roots.includes(i)).flatMap((i) => [i, roots.reduce((a, b) => (Math.abs(b - i) < Math.abs(a - i) ? b : a))])
      : kind === 'call' ? Array.from({ length: 4 }, () => { const a = rnd(Math.max(1, n - 3)); return [a, a + 1 + rnd(2), a + rnd(3), a + 1, null, null, null, null] }).flat() : idx
  if (seq.length < 4) return null
  while (seq.length > 64) seq.pop()
  const tok = (i: number | null) => (i === null ? 'r' : `${notes[i].s}.${notes[i].f}`), bars: string[] = []
  for (let i = 0; i < seq.length; i += 8) {
    const b = seq.slice(i, i + 8), left = 8 - b.length
    bars.push(`${b.map((x, k) => tok(x) + (k ? '' : ':8')).join(' ')}${' r'.repeat(left)}`)
  }
  return bars.join(' | ')
}

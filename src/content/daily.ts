import { type Voicing, chord } from '../lib/chords'
import type { Item } from '../lib/planner'
import { LESSONS, type Placed, exerciseById, lessonById, pieceById } from './all'

/** One page of a guided lesson that is not already an exercise or a piece. Saved with the session, so a refresh shows the same task. */
export interface Page { tab: string; bpm: [number, number]; cue: string; ready: string }

const S = ['', 'high e', 'B', 'G', 'D', 'A', 'low E']
/** Where the fingers go and where the strum starts, read from the shape itself. */
export const shapeCue = (v: Voicing) => {
  const low = v.frets.findLastIndex((f) => f !== null) + 1
  const put = [1, 2, 3, 4].flatMap((n) => { const at = v.fingers.flatMap((x, i) => (x === n ? [i + 1] : [])).reverse(); return at.length ? [at.length > 1 ? `Lay finger ${n} across ${S[at[0]]} to ${S[at.at(-1)!]} at fret ${v.frets[at[0] - 1]}.` : `Finger ${n} on ${S[at[0]]}, fret ${v.frets[at[0] - 1]}.`] : [] })
  return `${put.join(' ')} ${low === 6 ? 'Strum all six strings' : `Strum from ${S[low]}`}, then pick them one at a time.`
}
const REST: Record<number, string> = { 6: 'r:4', 5: 'r:8 r:4', 4: 'r:2', 3: 'r:8 r:2' }
const shapeTab = (name: string) => {
  const v = chord(name), low = v.frets.flatMap((f, i) => (f === null ? [] : [{ s: i + 1, f }])).reverse()
  return `@${name}:2{d} r | [${name}] ${low.map(({ s, f }, i) => `${s}.${f}${v.fingers[s - 1] && f ? `f${v.fingers[s - 1]}` : ''}${i ? '' : ':8'}{d}`).join(' ')} ${REST[low.length]}`
}
export const STRUM = {
  quarters: (c: string) => `@${c}:4{d,>} @${c}{d} @${c}{d} @${c}{d}`,
  eighths: (c: string) => `@${c}:8{d,>} @${c}{u} @${c}{d} @${c}{u} @${c}{d} @${c}{u} @${c}{d} @${c}{u}`,
  folk: (c: string) => `@${c}:4{d} @${c}:8{d} @${c}:4{u} @${c}:8{u} @${c}{d} @${c}{u}`,
}
const names = (l: string[]) => l.join(' – ')
const make = (title: string, ref: string, page: Page, min = 3): Item => ({ id: ref, kind: 'play', ref, title, min, why: page.cue, skills: ['chords', 'changes'], page })

const shape = (n: string, cue = shapeCue(chord(n))) => make(`${n} shape`, n, { tab: shapeTab(n), bpm: [60, 84], cue, ready: 'every string you want rings, and any marked X stays quiet.' })
export const change = (a: string, b: string, cue = 'Strum once and let it ring. Move slowly, land every finger together, strum again.') =>
  make(`${a} to ${b} and back`, `${a}>${b}`, { tab: `@${a}:1{d} | @${b}:1{d}`, bpm: [60, 100], cue, ready: 'you land both shapes without stopping to rebuild them.' })
const beat = (a: string, b: string) => make(`${a} and ${b} in time`, `${a}>${b}:time`, { tab: `${STRUM.quarters(a)} | ${STRUM.quarters(b)}`, bpm: [54, 90], cue: `Four downstrokes on ${a}, four on ${b}. Look at the next shape on beat 4.`, ready: 'beat 1 of the new chord is on time, even if it is not perfect yet.' })
export const loop = (list: string[], how: keyof typeof STRUM = 'quarters', cue = 'One bar each, round and round. On the second pass, make beat 1 a little stronger.', title = names(list)) =>
  make(title, `${list.join('>')}${how === 'quarters' ? '' : `:${how}`}`, { tab: list.map(STRUM[how]).join(' | '), bpm: [54, 96], cue, ready: 'you can go round twice without stopping. Slow is fine.' }, 5)
const ref = (id: string): Item => {
  const e = exerciseById.get(id)
  if (e) return { id, kind: 'exercise', ref: id, title: e.title, min: e.minutes, why: e.why, skills: e.skills }
  const p = pieceById.get(id)!
  return { id, kind: 'piece', ref: id, title: p.title, min: 5, why: p.about, skills: p.skills }
}

interface Unit { goal: string; pages: Item[] }
/** Chord lessons, page by page: a shape or two, the awkward change on its own, then a loop that uses it. */
const UNITS: Record<string, Unit> = {
  'em-am': { goal: 'Play Em and Am, then loop them as a progression.', pages: [
    shape('Em', 'Put fingers 2 and 3 on the A and D strings at fret 2. Strum all six, then pick each string to check that it is clear.'),
    shape('Am', 'Move fingers 2 and 3 together to D and G at fret 2. Add finger 1 on B at fret 1. Strum from A.'),
    change('Em', 'Am', 'Switch back and forth slowly. Fingers 2 and 3 travel as a pair.'), beat('Em', 'Am'), loop(['Em', 'Am', 'Em', 'Am'])] },
  'strum-hand': { goal: 'Add upstrokes and turn two chords into a groove.', pages: [ref('2-quarter'), ref('2-top-bottom'), loop(['Em', 'Em', 'Am', 'Am'], 'eighths', 'Down on the beat, up between beats. Upstrokes brush only the thin strings, and the hand never stops.', 'Em and Am, down and up'), loop(['Em', 'Am', 'Em', 'Am'], 'eighths', 'Same strum, now a new chord every bar. Late fingers catch the next beat; the hand keeps going.')] },
  'e-major': { goal: 'Add E and hear minor turn into major.', pages: [shape('E'), change('Em', 'E', 'Only finger 1 moves. Add it for E, lift it for Em, and listen to the G string.'), change('Am', 'E', 'The same shape one string over. Move all three fingers as a block.'), loop(['Am', 'E', 'Am', 'E']), loop(['Em', 'Am', 'E', 'Am'])] },
  'first-changes': { goal: 'Change chords without a gap, then play a whole piece.', pages: [ref('2-last-and'), loop(['Em', 'Am', 'E', 'Am'], 'eighths', 'Let go on the last upstroke and travel. Beat 1 of the new chord is what matters.'), ref('s-porch-light')] },
  'c-g': { goal: 'Learn G and C, then join them to Em.', pages: [shape('G'), shape('C'), change('G', 'C', 'All three fingers move. Land finger 3 on A first, then 2 on D and 1 on B.'), beat('G', 'C'), loop(['G', 'Em', 'C', 'G'])] },
  'a-d': { goal: 'Learn D and A, and use them with G.', pages: [shape('D'), shape('A'), change('A', 'D', 'Finger 3 stays on the B string and slides from fret 2 to fret 3. Build D around it.'), change('G', 'D', 'Strum all six on G and only four on D. Aim before you strum.'), loop(['D', 'G', 'A', 'D'])] },
  'four-chord': { goal: 'Play G – D – Em – C, the loop behind countless songs.', pages: [change('D', 'Em', 'Everything lifts except the plan: land fingers 2 and 3 on Em as a pair.'), change('Em', 'C', 'Fingers 2 and 3 change places: 2 goes to D, 3 goes to A at fret 3. Then add finger 1 on B.'), loop(['G', 'D', 'Em', 'C']), loop(['Em', 'C', 'G', 'D'], 'eighths', 'The same four chords from a different starting point. Hear how the mood darkens.')] },
  'folk-strum': { goal: 'Put the most useful strum there is under four chords.', pages: [ref('2-folk'), loop(['G', 'C', 'G', 'C'], 'folk', 'Down, down-up, up-down-up. On beat 3 the hand goes down past the strings without touching them.'), loop(['G', 'D', 'Em', 'C'], 'folk', 'Same strum, one bar each. Keep the hand swinging through every change.'), ref('s-four-corners')] },
  'guide-anchor': { goal: 'Make two awkward changes easier by keeping one finger close.', pages: [change('D', 'E', 'Finger 1 stays on the G string and slides from fret 2 to fret 1. Build around it.'), change('C', 'Am', 'Keep fingers 1 and 2 down. Only finger 3 moves, from A to G.'), loop(['C', 'Am', 'D', 'G']), loop(['A', 'D', 'E', 'A'])] },
  'one-four-five': { goal: 'Play I, IV and V in A, then a whole tune with them.', pages: [ref('2-one-four-five'), loop(['A', 'D', 'A', 'E'], 'folk', 'A is home, D steps away, E pulls you back. Listen for that pull.'), ref('s-long-way-home')] },
  'dm-f': { goal: 'Add Dm and a small F, and play in C.', pages: [shape('Dm'), shape('F'), change('Dm', 'F', 'Finger 2 stays put on G. Keep both moves small.'), loop(['C', 'Am', 'Dm', 'G']), loop(['C', 'Am', 'F', 'G'])] },
  sevenths: { goal: 'Add E7, A7 and D7 and hear them lean forwards.', pages: [shape('E7'), shape('A7'), shape('D7'), ref('2-sevenths'), loop(['A7', 'D7', 'A7', 'E7'])] },
  'twelve-bar': { goal: 'Play a twelve-bar blues from start to finish.', pages: [change('A7', 'D7'), change('E7', 'D7'), loop(['A7', 'A7', 'A7', 'A7', 'D7', 'D7', 'A7', 'A7', 'E7', 'D7', 'A7', 'E7'], 'quarters', 'Four bars of A7, two of D7, two of A7, then E7, D7, A7 and E7 to turn round.', 'Twelve-bar blues'), ref('2-shuffle'), ref('r-blue-kitchen')] },
  'sus-chords': { goal: 'Make one chord move by changing one finger.', pages: [shape('Dsus4'), shape('Dsus2'), ref('2-sus'), ref('r-sus-signal')] },
  'keys-numbers': { goal: 'Play the same progression in two keys.', pages: [loop(['G', 'D', 'Em', 'C'], 'folk', 'This is I, V, vi, IV in G. Say the numbers as you play.'), loop(['C', 'G', 'Am', 'F'], 'folk', 'The same numbers in C: I, V, vi, IV. It should feel like the same song in a new place.'), ref('2-key-move')] },
  'two-five-one': { goal: 'Play ii – V – I and a minor-key loop.', pages: [shape('G7'), change('Dm', 'G7'), change('G7', 'C', 'Finger 1 moves from high e to B. Fingers 2 and 3 move across as a pair.'), loop(['Dm', 'G7', 'C', 'C']), loop(['Am', 'Dm', 'E', 'Am'])] },
}

/** A lesson as a flat run of pages. Lessons without their own script use their demonstration, exercises and piece. */
export const lessonPages = (l: Placed): Item[] => {
  const own = UNITS[l.id]
  let pages = own?.pages ?? [...l.ex, ...(l.piece ? [l.piece] : [])].map(ref)
  const demo = l.demo.find((d) => d.kind === 'tab')
  if (!own && pages.length < 3 && demo?.kind === 'tab' && !demo.meter && !demo.pos && !demo.tone) pages = [make('Try the idea', `demo:${l.id}`, { tab: demo.tab, bpm: [demo.bpm, demo.bpm], cue: demo.caption, ready: 'it feels even and unhurried.' }), ...pages]
  return pages.map((p) => ({ ...p, lesson: l.id }))
}
export const lessonGoal = (l: Placed) => UNITS[l.id]?.goal ?? `${l.goals[0]}${l.piece ? `, then play “${pieceById.get(l.piece)!.title}”` : ''}.`
export const canPlay = (i: Item) => !!i.page || !!pieceById.get(i.ref) || !!exerciseById.get(i.ref)?.tab || !!exerciseById.get(i.ref)?.chords

/** The daily path: chords and progressions first, with single-note work mixed in. Holding, sitting, straps and gear stay in the library. */
const START = ['em-am', 'strum-hand', 'e-major', 'first-changes', 'c-g', 'a-d', 'four-chord', 'folk-strum', 'behind-fret', 'guide-anchor', 'one-four-five', 'alternate', 'dm-f', 'bass-strum', 'crossing', 'sevenths', 'twelve-bar', 'read-tab', 'sus-chords', 'keys-numbers', 'finger-pairs', 'two-five-one', 'syncopation', 'rhythm-tab', 'sixteenth-strum', 'two-hand-mute', 'four-frets', 'shifts', 'permutations', 'first-melody']
export const DAILY: Placed[] = [...START.map((id) => lessonById.get(id)!), ...LESSONS.filter((l) => l.phase.n > 2 && lessonPages(l).filter(canPlay).length > 1)]

/** Loops that come back as warm-ups once every chord in them has been learned. */
export const PROGRESSIONS = ['Em Am', 'Am E Am Em', 'Em Am E Am', 'G C', 'G Em C G', 'C Em G C', 'D G A D', 'G D C G', 'G D Em C', 'Em C G D', 'A D E A', 'C Am D G', 'C Am F G', 'C G Am F', 'Am Dm E Am', 'Dm G7 C Am', 'A7 D7 A7 E7'].map((p) => p.split(' '))
export const chordsIn = (lessons: string[]) => new Set(lessons.flatMap((id) => (UNITS[id]?.pages ?? []).filter((p) => p.page && !/[>:]/.test(p.ref)).map((p) => p.ref)))

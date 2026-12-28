import { drum, keys, note, type Voice } from './audio'
import { INTERVALS, QUALITIES, degree, diatonic, midiName, mod, pcName, prettyDegree } from './theory'

export interface Question { key: string; ask: string; options?: string[]; answer: string; play: (t: number) => number; explain: string; context?: (t: number) => number; targets?: number[]; taps?: number[]; bpm?: number; shown?: number }
export interface EarType { id: string; name: string; group: string; about: string; how: 'choose' | 'play' | 'tap'; start: number; max: number; make: (level: number, pick: (keys: string[]) => string) => Question }

const rnd = (n: number) => Math.floor(Math.random() * n)
const any = <T,>(a: T[]) => a[rnd(a.length)]
const say = (midi: number, when: number, dur = 1, o: Partial<Voice> = {}) => note({ midi, when, dur, vel: 0.75, ...o })
const block = (midis: number[], t: number, dur = 1.8) => { midis.forEach((m) => keys(m, t, dur, 'piano', 0.7)); midis.forEach((m) => say(m, t, dur, { vel: 0.5 })); return t + dur }
/** I–IV–V–I, so the ear knows where home is. */
const cadence = (tonic: number, t: number) => { [[0, 4, 7], [0, 5, 9], [-1, 2, 7], [0, 4, 7]].forEach((c, i) => c.forEach((s) => keys(tonic + s, t + i * 0.55, 0.5, 'piano', 0.6))); return t + 2.4 }
const chordOf = (root: number, q: string) => QUALITIES[q].formula.map((d) => root + degree(d).semitones)
const IV_ORDER = [7, 12, 4, 3, 5, 2, 9, 8, 10, 11, 1, 6]
const ivKeys = (n: number) => IV_ORDER.slice(0, n).map(String)
const ivMake = (dir: 1 | -1 | 0) => (level: number, pick: (k: string[]) => string): Question => {
  const pool = ivKeys(level), k = +pick(pool), a = 52 + rnd(12) + (dir < 0 ? 8 : 0), b = a + (dir || 1) * k
  return { key: String(k), ask: dir ? `How far ${dir > 0 ? 'up' : 'down'} does it go?` : 'Which interval is sounding?', options: [...pool].sort((x, y) => +x - +y).map((x) => INTERVALS[+x]), answer: INTERVALS[k], explain: `${INTERVALS[k]}: ${k} fret${k > 1 ? 's' : ''} ${dir < 0 ? 'down' : 'up'} on one string. ${midiName(a)} to ${midiName(b)}.`, play: (t) => { if (dir) { say(a, t); say(b, t + 0.85, 1.4); return t + 2.2 } say(a, t, 2); say(b, t, 2); return t + 2 } }
}
const quality = (order: string[]) => (level: number, pick: (k: string[]) => string): Question => {
  const pool = order.slice(0, level), q = pick(pool), r = 50 + rnd(10), c = chordOf(r, q)
  return { key: q, ask: 'What kind of chord is it?', options: order.filter((x) => pool.includes(x)).map((x) => QUALITIES[x].name), answer: QUALITIES[q].name, explain: `${QUALITIES[q].name}: ${QUALITIES[q].formula.map(prettyDegree).join(' ')}. ${QUALITIES[q].use}`, play: (t) => { c.forEach((m, i) => say(m, t + i * 0.25, 0.4)); return block(c, t + c.length * 0.25 + 0.2) } }
}
const DEG = ['1', '5', '3', '2', '6', '4', '7', 'b7', 'b3', 'b6', '#4', 'b2']
const PROG: [string, number[]][] = [['I – IV – V – I', [0, 3, 4, 0]], ['I – V – vi – IV', [0, 4, 5, 3]], ['ii – V – I', [1, 4, 0, 0]], ['vi – IV – I – V', [5, 3, 0, 4]], ['I – vi – IV – V', [0, 5, 3, 4]], ['I – IV – I – V', [0, 3, 0, 4]]]
/** Onsets in quarter-note beats over one 4/4 bar. */
export const RHYTHMS: [string, number[], string][] = [['Four quarters', [0, 1, 2, 3], '♩ ♩ ♩ ♩'], ['Eighths then quarters', [0, 0.5, 1, 1.5, 2, 3], '♫ ♫ ♩ ♩'], ['Dotted quarter, eighth, half', [0, 1.5, 2], '♩. ♪ 𝅗𝅥'], ['Off-beat pushes', [0, 1.5, 2.5, 3.5], '♩ (♪)♪ (♪)♪ (♪)♪'], ['Triplets on beat 2', [0, 1, 4 / 3, 5 / 3, 2, 3], '♩ ³♫♪ ♩ ♩'], ['Sixteenths on beat 1', [0, 0.25, 0.5, 0.75, 1, 2, 3], '♬♬ ♩ ♩ ♩'], ['Charleston', [0, 1.5], '♩. ♪ (rest)'], ['3 + 3 + 2', [0, 1.5, 3], '♩. ♩. ♩']]
const playRhythm = (on: number[], t: number, spb: number) => { [0, 1, 2, 3].forEach((i) => drum(i ? 'click' : 'clickHi', t + i * spb, 0.5, 'click')); const s = t + 4 * spb; [0, 1, 2, 3].forEach((i) => drum('soft', s + i * spb, 0.3, 'click')); on.forEach((o) => say(52, s + o * spb, 0.2)); return s + 4 * spb }
const TONIC = () => 55 + rnd(8) - 3
const PENT = [0, 3, 5, 7, 10, 12], MAJ = [0, 2, 4, 5, 7, 9, 11, 12]

export const EAR: EarType[] = [
  { id: 'cents', name: 'Sharp or flat?', group: 'Pitch', how: 'choose', about: 'Two notes, nearly the same. Judge the second.', start: 1, max: 6, make: (level, pick) => {
    const c = [40, 30, 22, 16, 11, 7][level - 1], k = pick(['flat', 'same', 'sharp']), m = 55 + rnd(12), d = k === 'flat' ? -c : k === 'sharp' ? c : 0
    return { key: k, ask: 'Compared with the first note, the second is…', options: ['Flat', 'The same', 'Sharp'], answer: { flat: 'Flat', same: 'The same', sharp: 'Sharp' }[k]!, explain: d ? `It was ${c} cents ${k}. That is the size of a slightly missed bend.` : 'They were identical.', play: (t) => { say(m, t, 0.9); say(m, t + 1, 1.2, { bend: d / 100, bendKind: 'pre', dur: 4 }); return t + 2.4 } }
  } },
  { id: 'interval-up', name: 'Intervals, rising', group: 'Intervals', how: 'choose', about: 'One note, then a higher one.', start: 5, max: 12, make: ivMake(1) },
  { id: 'interval-down', name: 'Intervals, falling', group: 'Intervals', how: 'choose', about: 'One note, then a lower one.', start: 5, max: 12, make: ivMake(-1) },
  { id: 'interval-both', name: 'Intervals, together', group: 'Intervals', how: 'choose', about: 'Both notes at once, like a double stop.', start: 4, max: 12, make: ivMake(0) },
  { id: 'quality', name: 'Major, minor, diminished, augmented', group: 'Chords', how: 'choose', about: 'Triad types. Starts with major and minor.', start: 2, max: 4, make: quality(['maj', 'min', 'dim', 'aug']) },
  { id: 'sus', name: 'Suspended or resolved', group: 'Chords', how: 'choose', about: 'Is the third there, or is it leaning?', start: 3, max: 4, make: quality(['sus4', 'maj', 'min', 'sus2']) },
  { id: 'sevenths', name: 'Seventh chords', group: 'Chords', how: 'choose', about: 'Dominant, major or minor seventh.', start: 3, max: 3, make: quality(['7', 'maj7', 'm7']) },
  { id: 'inversion', name: 'Chord inversions', group: 'Chords', how: 'choose', about: 'Which chord tone is in the bass?', start: 3, max: 3, make: (_l, pick) => {
    const i = +pick(['0', '1', '2']), r = 50 + rnd(8), q = any(['maj', 'min']), c = chordOf(r, q).map((m, k) => (k < i ? m + 12 : m)).sort((a, b) => a - b), o = ['Root in the bass', 'Third in the bass', 'Fifth in the bass']
    return { key: String(i), ask: 'Listen to the lowest note. Which chord tone is it?', options: o, answer: o[i], explain: `${o[i]}. On guitar this is ${['the plain shape', 'a shape like D/F♯', 'a shape like C/G'][i]}.`, play: (t) => { c.forEach((m, k) => say(m, t + k * 0.35, 0.5)); return block(c, t + 1.3) } }
  } },
  { id: 'progression', name: 'Chord progressions', group: 'Harmony', how: 'choose', about: 'Four chords. Follow the bass.', start: 3, max: 6, make: (level, pick) => {
    const pool = PROG.slice(0, level), name = pick(pool.map((p) => p[0])), tonic = 48 + rnd(8), seq = pool.find((p) => p[0] === name)![1], key = diatonic(pcName(tonic))
    return { key: name, ask: 'Which progression is it?', options: pool.map((p) => p[0]), answer: name, explain: `${name}. In this key: ${seq.map((i) => key[i].name).join(' – ')}.`, play: (t) => { seq.forEach((d, i) => { const r = tonic + MAJ[d], c = [r, r + mod(MAJ[(d + 2) % 7] - MAJ[d], 12), r + mod(MAJ[(d + 4) % 7] - MAJ[d], 12)]; note({ midi: r - 12, when: t + i * 1.1, dur: 1, touch: 'bass', bus: 'backing' }); block(c.map((m) => 55 + mod(m - 55, 12)), t + i * 1.1, 1) }); return t + 4.6 } }
  } },
  { id: 'degree', name: 'Scale degrees in a key', group: 'Harmony', how: 'choose', about: 'A key is set, then one note. Name its place.', start: 3, max: 12, make: (level, pick) => {
    const pool = DEG.slice(0, level), d = pick(pool), tonic = TONIC(), m = tonic + degree(d).semitones + any([0, 12])
    return { key: d, ask: 'Which degree of the scale is this?', options: [...pool].sort((a, b) => degree(a).semitones - degree(b).semitones).map(prettyDegree), answer: prettyDegree(d), explain: `${prettyDegree(d)} in ${pcName(tonic)}. ${d === '1' ? 'Home.' : d === '7' ? 'It pulls up a semitone to home.' : d === '4' ? 'It leans down to 3.' : d === '5' ? 'Stable, but open.' : 'Hum down or up to 1 and count.'}`, context: (t) => cadence(tonic, t), play: (t) => { say(m, t, 1.6); return t + 1.4 } }
  } },
  { id: 'tonic', name: 'Is it home?', group: 'Harmony', how: 'choose', about: 'A short phrase. Does it end on the tonic?', start: 1, max: 3, make: (_l, pick) => {
    const k = pick(['home', 'away']), tonic = TONIC(), end = k === 'home' ? any([0, 12]) : any([2, 4, 5, 7, 11]), ph = [...Array.from({ length: 4 }, () => any(MAJ)), end]
    return { key: k, ask: 'Did the phrase land on home?', options: ['Home', 'Not home'], answer: k === 'home' ? 'Home' : 'Not home', explain: k === 'home' ? 'It ended on the tonic, so nothing is left hanging.' : `It ended on ${prettyDegree(['1', '', '2', '', '3', '4', '', '5', '', '', '', '7'][end])}. Sing down or up to where it wants to go.`, context: (t) => cadence(tonic, t), play: (t) => { ph.forEach((s, i) => say(tonic + s, t + i * 0.42, i === 4 ? 1.4 : 0.4)); return t + 3 } }
  } },
  { id: 'chord-tone', name: 'Which chord tone?', group: 'Harmony', how: 'choose', about: 'A held chord with one melody note on top.', start: 3, max: 4, make: (level, pick) => {
    const o = ['Root', 'Third', 'Fifth', 'Not in the chord'].slice(0, level), k = pick(o), q = any(['maj', 'min']), r = 48 + rnd(8), c = chordOf(r, q), m = 12 + ({ Root: r + 12, Third: c[1], Fifth: c[2], 'Not in the chord': r + any([2, 5, 9]) }[k] ?? r)
    return { key: k, ask: 'What is the melody note doing?', options: o, answer: k, explain: k === 'Not in the chord' ? 'It rubs against the chord and wants to step to a neighbour.' : `It is the ${k.toLowerCase()}. ${k === 'Third' ? 'The third tells you major or minor, so it is the strongest target.' : ''}`, play: (t) => { c.forEach((x) => keys(x, t, 3, 'ep', 0.8)); say(m, t + 0.9, 2); return t + 3 } }
  } },
  { id: 'rhythm', name: 'Name the rhythm', group: 'Rhythm', how: 'choose', about: 'One bar after a one-bar count.', start: 3, max: RHYTHMS.length, make: (level, pick) => {
    const pool = RHYTHMS.slice(0, level), r = pool.find((x) => x[0] === pick(pool.map((p) => p[0])))!
    return { key: r[0], ask: 'Which rhythm did you hear?', options: pool.map((p) => p[0]), answer: r[0], explain: `${r[0]}: ${r[2]}`, play: (t) => playRhythm(r[1], t, 0.62) }
  } },
  { id: 'rhythm-tap', name: 'Tap it back', group: 'Rhythm', how: 'tap', about: 'Hear a bar, then tap it.', start: 3, max: RHYTHMS.length, make: (level, pick) => {
    const pool = RHYTHMS.slice(0, level), r = pool.find((x) => x[0] === pick(pool.map((p) => p[0])))!
    return { key: r[0], ask: 'Listen, then tap the rhythm with Space, a button, or by muting and picking.', answer: r[0], explain: `${r[0]}: ${r[2]}`, taps: r[1], bpm: 97, play: (t) => playRhythm(r[1], t, 60 / 97) }
  } },
  { id: 'silence', name: 'Through the silence', group: 'Rhythm', how: 'tap', about: 'The click stops. Tap where the next bar begins.', start: 1, max: 4, make: (level) => {
    const bpm = any([76, 88, 100]), bars = level, spb = 60 / bpm
    return { key: String(level), ask: `Two bars of click, ${bars} silent bar${bars > 1 ? 's' : ''}, then tap the four beats after it.`, answer: 'In time', explain: `${bars * 4} silent beats at ${bpm}.`, taps: [0, 1, 2, 3], bpm, play: (t) => { for (let i = 0; i < 8; i++) drum(i % 4 ? 'click' : 'clickHi', t + i * spb, 0.8, 'click'); return t + (8 + bars * 4) * spb } }
  } },
  { id: 'match', name: 'Find the note', group: 'On the guitar', how: 'play', about: 'Hear a note and play it back.', start: 1, max: 3, make: (level) => {
    const m = [55, 48, 40][level - 1] + rnd([10, 20, 36][level - 1])
    return { key: midiName(m), ask: 'Play this note.', answer: midiName(m), explain: `${midiName(m)}.`, targets: [m], play: (t) => { say(m, t, 1.6); return t + 1.4 } }
  } },
  { id: 'interval-play', name: 'Finish the interval', group: 'On the guitar', how: 'play', about: 'You get the first note and a name. Play the second.', start: 4, max: 12, make: (level, pick) => {
    const k = +pick(ivKeys(level)), a = 45 + rnd(14), up = Math.random() < 0.7 || a - k < 40, b = up ? a + k : a - k
    return { key: String(k), ask: `Start on ${midiName(a)}. Sing, then play the note a ${INTERVALS[k].toLowerCase()} ${up ? 'above' : 'below'}.`, answer: midiName(b), explain: `${midiName(a)} to ${midiName(b)}.`, targets: [b], shown: a, play: (t) => { say(a, t, 1.4); return t + 1.2 } }
  } },
  { id: 'melody', name: 'Echo the phrase', group: 'On the guitar', how: 'play', about: 'Two to six notes. Play them back.', start: 2, max: 6, make: (level) => {
    const tonic = any([45, 52, 57]), idx = [rnd(3)]
    while (idx.length < level) { const n = Math.max(0, Math.min(PENT.length - 1, idx.at(-1)! + any([-2, -1, 1, 1, 2]))); if (n !== idx.at(-1)) idx.push(n) }
    const m = idx.map((i) => tonic + PENT[i]), lens = m.map((_, i) => (i === m.length - 1 ? 1 : any(level > 3 ? [0.35, 0.7] : [0.5])))
    return { key: String(level), ask: `${level} notes from ${pcName(tonic)} minor pentatonic.`, answer: m.map((x) => midiName(x)).join(' '), explain: m.map((x) => midiName(x)).join(' – '), targets: m, shown: tonic, play: (t) => { let at = t; m.forEach((x, i) => { say(x, at, lens[i]); at += lens[i] }); return at } }
  } },
  { id: 'bend-match', name: 'Bend to the pitch', group: 'On the guitar', how: 'play', about: 'Hear a target. Reach it by bending from two frets below.', start: 1, max: 2, make: (level) => {
    const m = 62 + rnd(8), from = m - (level === 1 ? 2 : any([1, 2]))
    return { key: String(m - from), ask: `Fret ${midiName(from)}, then bend up to the note you heard.`, answer: midiName(m), explain: `${midiName(from)} bent up ${m - from === 2 ? 'a whole step' : 'a half step'} to ${midiName(m)}. Bend and fretted note look the same to a microphone, so be honest about which you used.`, targets: [m], shown: from, play: (t) => { say(m, t, 1.6); return t + 1.4 } }
  } },
]
export const earById = new Map(EAR.map((e) => [e.id, e]))
/** Matches taps to expected onsets. Returns the share matched within the window and the mean error in milliseconds. */
export const scoreTaps = (want: number[], got: number[], window = 0.13) => {
  const free = [...got], dev: number[] = []
  for (const w of want) { const i = free.reduce((b, g, k) => (Math.abs(g - w) < Math.abs((free[b] ?? 1e9) - w) ? k : b), 0); if (free.length && Math.abs(free[i] - w) <= window) { dev.push((free[i] - w) * 1000); free.splice(i, 1) } }
  return { acc: Math.max(0, dev.length - free.length * 0.5) / want.length, ms: dev.length ? Math.round(dev.reduce((a, b) => a + b, 0) / dev.length) : 0 }
}

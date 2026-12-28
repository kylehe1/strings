export interface Jam { id: string; title: string; style: string; key: string; mode: 'major' | 'minor'; scale: string; bpm: number; meter: [number, number]; bars: string; level: 1 | 2 | 3 | 4; tip: string }
const J = (id: string, title: string, style: string, key: string, mode: Jam['mode'], scale: string, bpm: number, bars: string, level: Jam['level'], tip: string, meter: [number, number] = [4, 4]): Jam => ({ id, title, style, key, mode, scale, bpm, bars, level, tip, meter })
export const JAMS: Jam[] = [
  J('one-chord', 'One Warm Chord', 'pad', 'A', 'minor', 'minor-pent', 66, 'Am | Am | Am | Am', 1, 'Nothing changes, so every note can be about sound and timing. Start with two notes.'),
  J('two-chords', 'Two Rooms', 'ballad', 'A', 'minor', 'minor-pent', 70, 'Am | Am | F | F', 1, 'Listen for the shift to F and hold A through it: it is in both chords.'),
  J('front-porch', 'Front Porch', 'folk', 'G', 'major', 'major-pent', 88, 'G | C | G | D', 1, 'I–IV–I–V. Strum along first, then try single notes.'),
  J('garage-door', 'Garage Door', 'rock', 'A', 'major', 'minor-pent', 104, 'A5 | A5 | D5 | E5', 1, 'Power chords leave the third open, so the minor pentatonic sounds right at home.'),
  J('slow-train', 'Slow Train Blues', 'blues', 'A', 'major', 'blues', 72, 'A7 | D7 | A7 | A7 | D7 | D7 | A7 | A7 | E7 | D7 | A7 | E7', 2, 'Twelve bars with a quick change in bar 2. Answer yourself every two bars.'),
  J('kitchen-shuffle', 'Kitchen Shuffle', 'blues', 'E', 'major', 'blues', 100, 'E7 | E7 | E7 | E7 | A7 | A7 | E7 | E7 | B7 | A7 | E7 | B7', 2, 'Try the Blue Kitchen shuffle moved to E.'),
  J('radio-four', 'Radio Four', 'pop', 'G', 'major', 'major-pent', 96, 'G | D | Em | C', 2, 'I–V–vi–IV. Find the note that all of your phrases want to end on.'),
  J('turned-around', 'Turned Around', 'pop', 'A', 'minor', 'minor', 92, 'Am | F | C | G', 2, 'The same four chords as a major-key loop, starting from vi. Aim for the third of each chord.'),
  J('window-frame', 'Window Frame', 'indie', 'D', 'major', 'major-pent', 118, 'D | A | Bm | G', 2, 'Two-string shapes high on the neck sit nicely here.'),
  J('side-door', 'Side Door', 'indie', 'E', 'minor', 'minor-pent', 124, 'Em | C | G | D', 2, 'Hold one high note through all four chords and listen to it change meaning.'),
  J('bus-lane', 'Bus Lane', 'funk', 'E', 'minor', 'dorian', 92, 'Em7 | Em7 | A7 | A7', 3, 'The C♯ in A7 is the Dorian sixth. Lean on it when the chord arrives.'),
  J('loose-change', 'Loose Change', 'funk', 'A', 'minor', 'minor-pent', 84, 'Am7 | D7 | Am7 | D7', 3, 'Play rhythm for four rounds before you allow yourself a solo.'),
  J('late-letter', 'Late Letter', 'ballad', 'C', 'major', 'major', 64, 'C | G | Am | F | C | G | F | F', 2, 'Long notes, vibrato, and room to breathe.'),
  J('small-hours', 'Small Hours', 'jazz', 'C', 'major', 'major', 104, 'Dm7 | G7 | Cmaj7 | Cmaj7', 3, 'ii–V–I. Connect the thirds: F, B, E.'),
  J('minor-turn', 'Minor Turn', 'jazz', 'A', 'minor', 'harmonic-minor', 96, 'Bm7 | E7 | Am7 | Am7', 4, 'E7 contains G♯. That is the harmonic minor speaking.'),
  J('heavy-weather', 'Heavy Weather', 'alt', 'E', 'minor', 'minor-pent', 84, 'E5 | G5 | C5 | D5', 2, 'Half-time feel. Let notes hang.'),
  J('rooftop', 'Rooftop', 'punk', 'G', 'major', 'major-pent', 152, 'G5 | D5 | E5 | C5', 3, 'Downstroke stamina, or long melody notes on top.'),
  J('boiler-room', 'Boiler Room', 'metal', 'E', 'minor', 'phrygian', 108, 'E5 | E5 | F5 | E5', 4, 'F against E is the Phrygian semitone. Lock your palm mutes to the kick.'),
  J('paper-boats', 'Paper Boats', 'waltz', 'C', 'major', 'major', 96, 'C | Am | F | G', 2, 'Three in a bar. Phrases of six beats feel natural.', [3, 4]),
  J('lighthouse', 'Lighthouse', 'ballad', 'G', 'major', 'major', 72, 'G | Em | C | D', 2, 'Six eighths in a bar, felt in two. Sway, do not count.', [6, 8]),
  J('mixo-road', 'County Road', 'rock', 'D', 'major', 'mixolydian', 100, 'D | C | G | D', 3, 'The C chord is ♭VII. That is the Mixolydian sound.'),
]
export const PROGRESSIONS: [name: string, bars: (k: string[]) => string][] = [
  ['I – IV – V – I', (k) => `${k[0]} | ${k[3]} | ${k[4]} | ${k[0]}`],
  ['I – V – vi – IV', (k) => `${k[0]} | ${k[4]} | ${k[5]} | ${k[3]}`],
  ['vi – IV – I – V', (k) => `${k[5]} | ${k[3]} | ${k[0]} | ${k[4]}`],
  ['ii – V – I', (k) => `${k[1]} | ${k[4]} | ${k[0]} | ${k[0]}`],
  ['I – vi – IV – V', (k) => `${k[0]} | ${k[5]} | ${k[3]} | ${k[4]}`],
]

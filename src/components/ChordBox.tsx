import { type Voicing, noteIn } from '../lib/chords'
import { QUALITIES, midiAt } from '../lib/theory'
import { useStore } from '../store'

/** Vertical chord box: low E on the left for right-handed players, mirrored for left-handed. `struck` lights the strings being played now. */
export const ChordBox = ({ v, w = 128, show = 'fingers', struck }: { v: Voicing; w?: number; show?: 'fingers' | 'notes'; struck?: number[] }) => {
  const left = useStore((s) => s.profile.hand === 'left')
  const down = v.frets.filter((f): f is number => !!f)
  const base = Math.max(...down, 0) <= 4 ? 1 : Math.min(...down)
  const X = (s: number) => 24 + (left ? s - 1 : 6 - s) * 16, Y = (f: number) => 26 + (f - base) * 21 + 10.5
  const formula = QUALITIES[v.quality].formula, notes = show === 'notes'
  const desc = [6, 5, 4, 3, 2, 1].map((s) => { const f = v.frets[s - 1]; return `string ${s} ${f === null ? 'not played' : f === 0 ? 'open' : `fret ${f} finger ${v.fingers[s - 1]}`}` }).join(', ')
  return (
    <svg viewBox="0 0 128 132" width={w} height={(w * 132) / 128} role="img" aria-label={`${v.name}, ${v.label}: ${desc}`} fontFamily="var(--mono)">
      {base === 1 ? <rect x="23" y="21" width="82" height="5.5" fill="#f4f1ea" /> : <text x={left ? 128 : 0} y={Y(base) + 4} textAnchor={left ? 'end' : 'start'} fontSize="10" fill="#f4f1ea" fontWeight="700">{base}fr</text>}
      {[0, 1, 2, 3, 4].map((i) => <line key={i} x1="24" x2="104" y1={26 + i * 21} y2={26 + i * 21} stroke="#8f8a80" strokeWidth="1.3" />)}
      {[1, 2, 3, 4, 5, 6].map((s) => { const hit = struck?.includes(s); return <line key={s} x1={X(s)} x2={X(s)} y1="26" y2="110" stroke={hit ? '#f5a442' : '#d5cebe'} strokeWidth={(hit ? 1.8 : 0.6) + s * 0.24} opacity={struck && !hit ? 0.4 : 1} /> })}
      {v.barre && <rect x={Math.min(X(v.barre.from), X(v.barre.to)) - 7.5} y={Y(v.barre.fret) - 7.5} width={Math.abs(X(v.barre.from) - X(v.barre.to)) + 15} height="15" rx="7.5" fill="#f4f1ea" />}
      {v.frets.map((f, i) => {
        const s = i + 1, name = f === null ? '' : noteIn(midiAt(s, f), v.root, formula), root = notes && name === v.root
        const text = notes ? name : f ? String(v.fingers[i]) : ''
        return <g key={s}>
          {f === null ? <path d={`M${X(s) - 4} 8.5l8 8m0 -8l-8 8`} stroke="#f4f1ea" strokeWidth="1.7" />
            : f === 0 ? <circle cx={X(s)} cy="12.5" r="4.6" fill="none" stroke={root ? '#f5a442' : '#f4f1ea'} strokeWidth="1.6" />
              : root ? <rect x={X(s) - 7.5} y={Y(f) - 7.5} width="15" height="15" rx="3" fill="#f5a442" /> : <circle cx={X(s)} cy={Y(f)} r="7.5" fill="#f4f1ea" />}
          {!!f && <text x={X(s)} y={Y(f) + 3.8} textAnchor="middle" fontSize={text.length > 1 ? 8 : 11} fontWeight="800" fill="#121212">{text}</text>}
          <text x={X(s)} y="125" textAnchor="middle" fontSize="10" fontWeight="600" fill={struck?.includes(s) ? '#f5a442' : '#bdb8ac'}>{notes ? name : 'eBGDAE'[i]}</text>
        </g>
      })}
    </svg>
  )
}
/** Finger placement in words, built from the shape itself. */
export const placement = (v: Voicing): string[] => {
  const F = ['', 'index', 'middle', 'ring', 'little'], S = ['', 'high E', 'B', 'G', 'D', 'A', 'low E']
  const out: string[] = []
  for (const n of [1, 2, 3, 4]) {
    const strings = v.fingers.flatMap((x, i) => (x === n ? [i + 1] : []))
    if (!strings.length) continue
    const fret = v.frets[strings[0] - 1]
    out.push(strings.length > 1 ? `Lay your ${F[n]} finger flat at fret ${fret}, from the ${S[Math.max(...strings)]} to the ${S[Math.min(...strings)]} string.` : `${F[n][0].toUpperCase()}${F[n].slice(1)} finger on the ${S[strings[0]]} string, fret ${fret}.`)
  }
  const open = v.frets.flatMap((f, i) => (f === 0 ? [S[i + 1]] : [])).reverse(), mute = v.frets.flatMap((f, i) => (f === null ? [S[i + 1]] : [])).reverse()
  if (open.length) out.push(`Let ${open.join(', ')} ring open. Curve the fingers next to ${open.length > 1 ? 'them' : 'it'}.`)
  if (mute.length) out.push(`Do not sound ${mute.join(', ')}. ${v.frets[5] === null && v.frets[4] !== null ? 'Touch the low E with a fingertip or your thumb.' : 'Rest unused parts of your fingers on them lightly.'}`)
  return out
}
export const chordMistakes = (v: Voicing): string[] => {
  const out: string[] = []
  if (v.barre && v.barre.from - v.barre.to >= 3) out.push('Thuds in the middle of the barre: roll the index finger slightly towards its thumb side and move it closer to the wire.')
  else if (v.barre) out.push('One of the strings under the flattened finger is dead: straighten the last joint a little and check each string alone.')
  const i = v.frets.findIndex((f, k) => f === 0 && !!v.frets[k + 1])
  if (i >= 0) out.push(`Open string ${i + 1} is muffled: the finger on string ${i + 2} is leaning on it. Stand that fingertip up.`)
  if (v.frets[5] === null) out.push('A boomy low note under the chord: start the strum one string later and mute the 6th.')
  if (!v.movable && v.fingers[2] === 4) out.push('The little finger arrives last. Place it first a few times.')
  if (out.length < 2) out.push('Everything is slightly sharp: you are squeezing. Lighten until it buzzes, then add a touch.')
  return out
}

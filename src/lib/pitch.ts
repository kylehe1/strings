export interface Pitch { hz: number; confidence: number; rms: number }

/**
 * YIN (de Cheveigné & Kawahara, 2002): cumulative-mean-normalised difference, absolute threshold, parabolic interpolation.
 * Picking the first deep dip, instead of the loudest FFT bin, is what keeps a strong harmonic from winning.
 */
export const detect = (buf: Float32Array<ArrayBufferLike>, sampleRate: number, { minHz = 70, maxHz = 1400, threshold = 0.15, minRms = 0.004 } = {}): Pitch | null => {
  let sum = 0, mean = 0
  for (const v of buf) mean += v
  mean /= buf.length
  for (const v of buf) sum += (v - mean) ** 2
  const rms = Math.sqrt(sum / buf.length)
  if (rms < minRms) return null
  const maxLag = Math.min(Math.floor(sampleRate / minHz), buf.length >> 1)
  const minLag = Math.max(2, Math.floor(sampleRate / maxHz))
  const width = buf.length - maxLag - 1
  const d = new Float32Array(maxLag + 2)
  let running = 0
  d[0] = 1
  for (let lag = 1; lag <= maxLag; lag++) {
    let acc = 0
    for (let i = 0; i < width; i++) { const x = buf[i] - buf[i + lag]; acc += x * x }
    running += acc
    d[lag] = running > 0 ? (acc * lag) / running : 1
  }
  let lag = -1
  for (let i = minLag; i < maxLag; i++) {
    if (d[i] < threshold) {
      while (i + 1 < maxLag && d[i + 1] < d[i]) i++
      lag = i
      break
    }
  }
  if (lag < 0) return null
  const [a, b, c] = [d[lag - 1], d[lag], d[lag + 1]]
  const denom = a - 2 * b + c
  const shift = denom ? (0.5 * (a - c)) / denom : 0
  return { hz: sampleRate / (lag + Math.max(-1, Math.min(1, shift))), confidence: 1 - Math.max(0, b), rms }
}

/** Median of recent readings: rejects single-frame octave slips without adding much lag. */
export class Smoother {
  private hist: number[] = []
  constructor(private size = 5) {}
  push(midi: number) {
    if (this.hist.length && Math.abs(midi - this.hist[this.hist.length - 1]) > 0.8) {
      // A new note, not a wobble: start again once it repeats.
      this.hist = this.hist.length > 1 ? [this.hist[this.hist.length - 1], midi] : [midi]
      if (this.hist.length === 2 && Math.abs(this.hist[0] - this.hist[1]) > 0.8) this.hist.shift()
    } else this.hist.push(midi)
    if (this.hist.length > this.size) this.hist.shift()
    const s = [...this.hist].sort((a, b) => a - b)
    return s[s.length >> 1]
  }
  reset() { this.hist = [] }
}

/** Flags a new pluck when level jumps well above its recent floor. */
export class Onset {
  private floor = 0
  private last = -1
  constructor(private ratio = 1.7, private gap = 0.09) {}
  push(rms: number, t: number, gate = 0.006) {
    const hit = rms > gate && rms > this.floor * this.ratio && t - this.last > this.gap
    this.floor = hit ? rms : Math.min(rms, this.floor * 0.97 + rms * 0.03)
    if (hit) this.last = t
    return hit
  }
}

export type Verdict = { ok: boolean; kind: 'correct' | 'octave' | 'high' | 'low'; cents: number; text: string }
/** Compares a detected pitch to the expected one, in words. */
export const judge = (expected: number, heard: number): Verdict => {
  const diff = heard - expected, semis = Math.round(diff), cents = Math.round((diff - semis) * 100)
  if (semis === 0) return { ok: true, kind: 'correct', cents, text: Math.abs(cents) <= 20 ? 'Correct note' : `Correct note, ${Math.abs(cents)} cents ${cents > 0 ? 'sharp: check tuning or ease off the pressure' : 'flat: check tuning'}` }
  if (semis % 12 === 0) return { ok: false, kind: 'octave', cents, text: `Right note name, heard ${Math.abs(semis / 12) === 1 ? 'an octave' : `${Math.abs(semis / 12)} octaves`} ${semis > 0 ? 'higher' : 'lower'}` }
  const n = Math.abs(semis)
  return { ok: false, kind: semis > 0 ? 'high' : 'low', cents, text: `${n === 1 ? 'One semitone' : `${n} semitones`} too ${semis > 0 ? 'high' : 'low'}` }
}

/** Vibrato width, rate and centre from a pitch trace. Needs about two full cycles to say anything. */
export const vibrato = (trace: { t: number; midi: number }[]) => {
  if (trace.length < 12) return null
  const vals = trace.map((p) => p.midi)
  const centre = vals.reduce((a, b) => a + b, 0) / vals.length
  const peaks: { t: number; v: number }[] = []
  let ext = { t: trace[0].t, v: vals[0] - centre }
  for (const p of trace) {
    const v = p.midi - centre
    if (Math.sign(v) !== Math.sign(ext.v) && Math.abs(v) > 0.03) { peaks.push(ext); ext = { t: p.t, v } }
    else if (Math.abs(v) > Math.abs(ext.v)) ext = { t: p.t, v }
  }
  peaks.push(ext)
  const inner = peaks.slice(1, -1)
  if (inner.length < 3) return null
  const gaps = inner.slice(1).map((p, i) => p.t - inner[i].t)
  const avg = gaps.reduce((a, b) => a + b, 0) / gaps.length
  const size = inner.reduce((a, p) => a + Math.abs(p.v), 0) / inner.length
  const spread = Math.sqrt(gaps.reduce((a, g) => a + (g - avg) ** 2, 0) / gaps.length) / avg
  return { centre, widthCents: Math.round(size * 200), rate: 1 / (2 * avg), steadiness: Math.max(0, 1 - spread) }
}

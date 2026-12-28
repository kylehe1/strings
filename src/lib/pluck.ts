export type Touch = 'open' | 'palm' | 'dead' | 'bass'

/** Extended Karplus–Strong string, tuned with a fractional-delay allpass. Pure function, so its pitch can be tested. */
export const pluck = (rate: number, hz: number, seconds: number, touch: Touch = 'open', vel = 0.8): Float32Array<ArrayBuffer> => {
  const n = Math.floor(rate * seconds)
  const out = new Float32Array(n)
  const period = rate / hz
  const t60 = touch === 'palm' ? 0.42 : touch === 'dead' ? 0.05 : touch === 'bass' ? 3.2 : Math.min(9, 5.5 * Math.sqrt(220 / hz))
  const soft = touch === 'open' ? Math.min(0.22, 86 / hz) : touch === 'bass' ? 0.42 : 0.5
  const loss = 0.001 ** (1 / (hz * t60))
  let len = Math.floor(period - soft)
  let frac = period - soft - len
  if (frac < 0.1) { len--; frac++ }
  const ap = (1 - frac) / (1 + frac)
  const line = new Float32Array(len)
  let seed = 7919 + Math.round(hz)
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 1073741823.5) - 1
  // A plucked string moves as two opposite pulses set apart by the pluck position; a little noise is the pick scrape.
  const at = Math.max(1, Math.round(len * 0.17)), w = Math.max(1, Math.round(len * (0.1 - 0.06 * vel)))
  for (let i = 0; i < len; i++) line[i] = (i < w ? 1 : 0) - (i >= at && i < at + w ? 1 : 0) + rand() * (touch === 'dead' ? 0.6 : 0.1)
  let lp = 0
  const bright = touch === 'open' ? 0.45 + vel * 0.4 : 0.3
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < len; i++) line[i] = lp += bright * (line[i] - lp)
  const dc = line.reduce((a, b) => a + b, 0) / len
  for (let i = 0; i < len; i++) line[i] -= dc
  let p = 0, last = 0, apIn = 0, apOut = 0, peak = 0
  for (let i = 0; i < n; i++) {
    const x = line[p]
    out[i] = x
    if (Math.abs(x) > peak) peak = Math.abs(x)
    const filtered = loss * ((1 - soft) * x + soft * last)
    last = x
    apOut = ap * filtered + apIn - ap * apOut
    apIn = filtered
    line[p] = apOut
    p = p + 1 === len ? 0 : p + 1
  }
  const fade = Math.min(n, Math.floor(rate * 0.03)), k = peak ? (0.35 + 0.65 * vel) / peak : 0
  for (let i = 0; i < n; i++) out[i] *= k * (i > n - fade ? (n - i) / fade : 1)
  return out
}

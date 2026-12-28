import { pluck, type Touch } from './pluck'
import { freq } from './theory'

export type Bus = 'guitar' | 'click' | 'backing'
export type Tone = 'clean' | 'drive'
export interface Voice { midi: number; when: number; dur: number; vel?: number; touch?: Touch; tone?: Tone; bus?: Bus; bend?: number; bendKind?: 'up' | 'pre' | 'release'; vib?: boolean; slideFrom?: number; soft?: boolean; group?: object }

let ctx: AudioContext | null = null
let buses: Record<Bus, GainNode>
let master: GainNode
let amps: Record<Tone | 'backingDrive', GainNode>
let pads: GainNode
const buffers = new Map<string, AudioBuffer>()
const live = new Set<{ src: AudioScheduledSourceNode; gain: GainNode; group?: object }>()
let toneUntil = 0
let a4 = 440
let levels = { master: 0.8, guitar: 0.9, click: 0.7, backing: 0.7 }
const watchers = new Set<() => void>()

const curve = (k: number) => Float32Array.from({ length: 2049 }, (_, i) => { const x = i / 1024 - 1; return Math.tanh(k * x + 0.12 * k * x * x) / Math.tanh(k) })
const filter = (c: AudioContext, type: BiquadFilterType, f: number, q = 0.7, g = 0) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.gain.value = g; return n }
const chain = (...n: AudioNode[]) => { n.reduce((a, b) => { a.connect(b); return b }); return n[0] }

const setup = () => {
  const c = new AudioContext({ latencyHint: 'interactive' })
  ctx = c
  master = c.createGain()
  const limit = c.createDynamicsCompressor()
  limit.threshold.value = -8; limit.ratio.value = 12; limit.attack.value = 0.003; limit.release.value = 0.15
  // The browser's compressor adds make-up gain, which pushed a full band past 0 dBFS.
  const trim = c.createGain(); trim.gain.value = 0.62
  chain(master, limit, trim, c.destination)
  const bus = () => { const g = c.createGain(); g.connect(master); return g }
  buses = { guitar: bus(), click: bus(), backing: bus() }
  // Small-room reverb from decaying noise.
  const len = c.sampleRate * 1.4, ir = c.createBuffer(2, len, c.sampleRate)
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < len; i++) { lp += 0.35 * (Math.random() * 2 - 1 - lp); d[i] = lp * Math.exp((-5 * i) / len) } }
  const verb = c.createConvolver(); verb.buffer = ir
  const wet = c.createGain(); wet.gain.value = 0.16
  chain(verb, wet, buses.guitar)
  const amp = (nodes: AudioNode[], to = buses.guitar) => { const g = c.createGain(); chain(g, ...nodes); const last = nodes.at(-1)!; last.connect(to); if (to === buses.guitar) last.connect(verb); return g }
  const drive = () => { const shape = c.createWaveShaper(); shape.curve = curve(6); shape.oversample = '4x'; const post = c.createGain(); post.gain.value = 0.34; return [filter(c, 'highpass', 110), filter(c, 'peaking', 750, 0.7, 5), shape, filter(c, 'highpass', 90), filter(c, 'peaking', 2600, 1, 3), filter(c, 'lowpass', 4200, 0.9), post] }
  const warm = c.createWaveShaper(); warm.curve = curve(0.9); warm.oversample = '2x'
  amps = {
    clean: amp([filter(c, 'highpass', 70), filter(c, 'peaking', 420, 0.8, -3), filter(c, 'peaking', 2300, 0.9, 4), warm, filter(c, 'lowpass', 5200)]),
    drive: amp(drive()),
    backingDrive: amp(drive(), buses.backing),
  }
  amps.drive.gain.value = 3.2; amps.backingDrive.gain.value = 1.8
  pads = c.createGain(); pads.gain.value = 0.5
  chain(pads, filter(c, 'lowpass', 1500), buses.backing)
  applyLevels()
  c.onstatechange = () => watchers.forEach((w) => w())
}

/** Call from a tap, click or key press. Browsers keep audio off until then. */
export const wake = async (): Promise<AudioContext> => {
  if (!ctx) setup()
  if (ctx!.state !== 'running') await Promise.race([ctx!.resume(), new Promise((r) => setTimeout(r, 800))])
  if (ctx!.state !== 'running') throw new Error('Your browser is blocking sound. Tap the page once, check the tab is not muted, then try again.')
  return ctx!
}
export const audio = () => ctx
export const now = () => ctx?.currentTime ?? 0
export const outputDelay = () => ctx?.outputLatency || ctx?.baseLatency || 0
export const onAudioState = (f: () => void) => { watchers.add(f); return () => { watchers.delete(f) } }

const applyLevels = () => {
  if (!ctx) return
  master.gain.setTargetAtTime(levels.master, ctx.currentTime, 0.02)
  for (const b of ['guitar', 'click', 'backing'] as const) buses[b].gain.setTargetAtTime(levels[b], ctx.currentTime, 0.02)
}
export const setLevels = (l: Partial<typeof levels>) => { levels = { ...levels, ...l }; applyLevels() }
export const setReference = (hz: number) => { a4 = hz }
export const setOutput = (id: string) => (ctx as (AudioContext & { setSinkId?: (id: string) => Promise<void> }) | null)?.setSinkId?.(id)

/** True while the app itself is making pitched sound, so the microphone does not mark it as your playing. */
export const appIsSounding = () => now() < toneUntil

const track = (src: AudioScheduledSourceNode, gain: GainNode, group?: object) => {
  const v = { src, gain, group }
  live.add(v)
  src.onended = () => { live.delete(v); gain.disconnect() }
}
const sample = (key: string, make: (rate: number) => Float32Array<ArrayBuffer>) => {
  let b = buffers.get(key)
  if (!b) {
    const data = make(ctx!.sampleRate)
    b = ctx!.createBuffer(1, data.length, ctx!.sampleRate)
    b.copyToChannel(data, 0)
    if (buffers.size > 260) buffers.delete(buffers.keys().next().value!)
    buffers.set(key, b)
  }
  return b
}

export const note = (v: Voice) => {
  if (!ctx) return
  const { midi, dur, vel = 0.75, touch = 'open', tone = 'clean', bus = 'guitar', group } = v
  const t = Math.max(v.when, ctx.currentTime)
  const level = Math.round(vel * 5) / 5
  const src = ctx.createBufferSource()
  src.buffer = sample(`${touch}${midi}/${level}/${a4}`, (r) => pluck(r, freq(midi, a4), touch === 'dead' ? 0.2 : touch === 'palm' ? 0.9 : 4.5, touch, level))
  const d = src.detune
  if (v.slideFrom !== undefined) { d.setValueAtTime((v.slideFrom - midi) * 100, t); d.linearRampToValueAtTime(0, t + Math.min(0.09, dur / 3)) }
  if (v.bend) {
    const c = v.bend * 100, rise = Math.min(0.28, dur * 0.45)
    if (v.bendKind === 'pre') { d.setValueAtTime(c, t); d.setValueAtTime(c, t + dur * 0.45); d.linearRampToValueAtTime(0, t + dur * 0.8) }
    else { d.setValueAtTime(0, t + 0.05); d.linearRampToValueAtTime(c, t + 0.05 + rise); if (v.bendKind === 'release') { d.setValueAtTime(c, t + dur * 0.6); d.linearRampToValueAtTime(0, t + dur * 0.9) } }
  }
  if (v.vib) for (let x = 0.18; x < dur; x += 0.02) d.linearRampToValueAtTime((v.bend && v.bendKind === 'up' ? v.bend * 100 : 0) + 18 * (1 - Math.cos((x - 0.18) * 2 * Math.PI * 5.2)), t + x)
  const g = ctx.createGain(), end = t + dur
  g.gain.setValueAtTime(v.soft ? 0 : 1, t)
  if (v.soft) g.gain.linearRampToValueAtTime(0.7, t + 0.012)
  g.gain.setValueAtTime(v.soft ? 0.7 : 1, Math.max(t + 0.013, end - 0.02))
  g.gain.setTargetAtTime(0, end, 0.035)
  src.connect(g)
  g.connect(bus !== 'backing' ? amps[tone] : tone === 'drive' ? amps.backingDrive : buses.backing)
  src.start(t)
  src.stop(end + 0.3)
  track(src, g, group)
  if (bus !== 'click') toneUntil = Math.max(toneUntil, end + 0.35)
}

/** Strums low to high (or high to low), a few milliseconds per string. */
export const strum = (midis: number[], when: number, dur: number, o: Partial<Voice> & { up?: boolean; spread?: number } = {}) => {
  const order = o.up ? [...midis].reverse() : midis
  order.forEach((m, i) => note({ ...o, midi: m, when: when + i * (o.spread ?? 0.011), dur, vel: (o.vel ?? 0.7) * (o.up ? 0.85 : 1) }))
}

export type Drum = 'kick' | 'snare' | 'hat' | 'open' | 'ride' | 'rim' | 'shaker' | 'click' | 'clickHi' | 'wood' | 'woodHi' | 'soft' | 'softHi'
const drumWave = (d: Drum, r: number): Float32Array<ArrayBuffer> => {
  const secs: Record<Drum, number> = { kick: 0.35, snare: 0.25, hat: 0.06, open: 0.35, ride: 0.6, rim: 0.05, shaker: 0.07, click: 0.04, clickHi: 0.04, wood: 0.07, woodHi: 0.07, soft: 0.09, softHi: 0.09 }
  const n = Math.floor(r * secs[d]), out = new Float32Array(n)
  let phase = 0, prev = 0
  const tonal: Partial<Record<Drum, number>> = { click: 1100, clickHi: 1700, wood: 820, woodHi: 1240, soft: 520, softHi: 780, rim: 1650 }
  for (let i = 0; i < n; i++) {
    const t = i / r, w = Math.random() * 2 - 1, hp = w - prev
    prev = w
    if (d === 'kick') { phase += (2 * Math.PI * (46 + 110 * Math.exp(-t * 32))) / r; out[i] = Math.sin(phase) * Math.exp(-t * 11) * 0.95 }
    else if (d === 'snare') out[i] = (w * 0.45 + hp * 0.15) * Math.exp(-t * 19) + Math.sin(2 * Math.PI * 188 * t) * 0.4 * Math.exp(-t * 24)
    else if (d === 'hat' || d === 'open' || d === 'ride' || d === 'shaker') out[i] = hp * (d === 'shaker' ? 0.16 : 0.2) * Math.exp(-t * ({ hat: 75, open: 12, ride: 8, shaker: 60 }[d])) + (d === 'ride' ? Math.sin(2 * Math.PI * 3150 * t) * 0.05 * Math.exp(-t * 9) : 0)
    else out[i] = Math.sin(2 * Math.PI * tonal[d]! * t) * Math.exp(-t * (d.startsWith('soft') ? 40 : 85)) * 0.7
  }
  for (let i = 0; i < 40 && i < n; i++) out[n - 1 - i] *= i / 40
  return out
}
export const drum = (d: Drum, when: number, vel = 0.7, bus: Bus = 'backing', group?: object) => {
  if (!ctx) return
  const src = ctx.createBufferSource(), g = ctx.createGain()
  src.buffer = sample(`drum:${d}`, (r) => drumWave(d, r))
  g.gain.value = vel
  src.connect(g).connect(buses[bus])
  src.start(Math.max(when, ctx.currentTime))
  track(src, g, group)
}

/** Backing keys: a tine-like electric piano, a plainer piano, or a soft pad. */
export const keys = (midi: number, when: number, dur: number, kind: 'ep' | 'piano' | 'pad', vel = 0.4, group?: object) => {
  if (!ctx) return
  const t = Math.max(when, ctx.currentTime), hz = freq(midi, a4)
  const parts = kind === 'pad' ? [[1, 0.5, 'triangle', -5], [1, 0.5, 'triangle', 5], [2, 0.12, 'sine', 0]] : kind === 'ep' ? [[1, 1, 'sine', 0], [2, 0.18, 'sine', 3], [7, 0.05, 'sine', 0]] : [[1, 0.8, 'triangle', 0], [2, 0.3, 'sine', 2], [3, 0.14, 'sine', 0], [4, 0.07, 'sine', 4]]
  for (const [mult, amt, type, det] of parts as [number, number, OscillatorType, number][]) {
    const o = ctx.createOscillator(), g = ctx.createGain(), peak = amt * vel * 0.3
    o.type = type; o.frequency.value = hz * mult; o.detune.value = det
    g.gain.setValueAtTime(0, t)
    if (kind === 'pad') { g.gain.linearRampToValueAtTime(peak, t + Math.min(0.5, dur / 3)); g.gain.setTargetAtTime(0, t + dur, 0.25) }
    else { g.gain.linearRampToValueAtTime(peak, t + 0.004); g.gain.setTargetAtTime(peak * 0.25, t + 0.01, 0.55 / Math.sqrt(mult)); g.gain.setTargetAtTime(0, t + dur, 0.06) }
    o.connect(g).connect(kind === 'pad' ? pads : buses.backing)
    o.start(t); o.stop(t + dur + (kind === 'pad' ? 1.2 : 0.4))
    track(o, g, group)
  }
  toneUntil = Math.max(toneUntil, t + dur + 0.3)
}

/** Fades out and cancels everything a player has scheduled. */
export const silence = (group?: object) => {
  if (!ctx) return
  const t = ctx.currentTime
  for (const v of live) if (!group || v.group === group) {
    v.gain.gain.cancelScheduledValues(t); v.gain.gain.setTargetAtTime(0, t, 0.012)
    try { v.src.stop(t + 0.08) } catch { /* already stopped */ }
  }
  toneUntil = t + 0.25
}

/** Quick one-off for taps on the fretboard and chord diagrams. */
export const play = async (midis: number | number[], o: Partial<Voice> & { arp?: boolean; up?: boolean } = {}) => {
  const c = await wake()
  const list = Array.isArray(midis) ? midis : [midis]
  if (o.arp) list.forEach((m, i) => note({ dur: 2.2, ...o, midi: m, when: c.currentTime + 0.03 + i * 0.28 }))
  else strum(list, c.currentTime + 0.02, o.dur ?? 2.2, o)
}

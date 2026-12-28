import { now, outputDelay } from './audio'

/**
 * Musical clock. A worker timer only decides *when to look ahead*; every sound is placed on the Web Audio clock,
 * so a busy page or a background tab cannot bend the tempo. Beats are absolute and never wrap; players map them to loops.
 */
const LOOK = 0.14
let worker: Worker | null = null
const ticks = new Set<() => void>()
const startTicks = (f: () => void) => {
  if (!worker) {
    worker = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),25)'], { type: 'text/javascript' })))
    worker.onmessage = () => ticks.forEach((t) => t())
  }
  ticks.add(f)
}
const stopTicks = (f: () => void) => {
  ticks.delete(f)
  if (!ticks.size) { worker?.terminate(); worker = null }
}

export class Segments {
  private segs: { t: number; b: number; bpm: number }[] = []
  constructor(t: number, b: number, bpm: number) { this.segs = [{ t, b, bpm }] }
  get last() { return this.segs[this.segs.length - 1] }
  change(b: number, bpm: number) {
    const t = this.time(b)
    this.segs.push({ t, b, bpm })
    if (this.segs.length > 12) this.segs.shift()
  }
  time(b: number) { const s = this.segs.findLast((x) => x.b <= b) ?? this.segs[0]; return s.t + ((b - s.b) * 60) / s.bpm }
  beat(t: number) { const s = this.segs.findLast((x) => x.t <= t) ?? this.segs[0]; return s.b + ((t - s.t) * s.bpm) / 60 }
}

export class Transport {
  playing = false
  private segs = new Segments(0, 0, 100)
  private upTo = 0
  constructor(public bpm: number, private fill: (from: number, to: number, time: (b: number) => number, self: Transport) => void) {}
  start(fromBeat = 0) {
    this.segs = new Segments(now() + 0.08, fromBeat, this.bpm)
    this.upTo = fromBeat
    this.playing = true
    startTicks(this.tick)
    this.tick()
  }
  stop() { this.playing = false; stopTicks(this.tick) }
  /** Takes effect at the edge of what is already scheduled, so nothing is dropped or doubled. */
  setBpm(bpm: number) {
    if (bpm === this.bpm) return
    this.bpm = bpm
    if (this.playing) this.segs.change(this.upTo, bpm)
  }
  /** What you are hearing now, allowing for output delay. */
  beat() { return this.segs.beat(now() - outputDelay()) }
  beatAtTime(t: number) { return this.segs.beat(t) }
  private tick = () => {
    if (!this.playing) return
    // Catch up silently after sleep instead of firing a burst of late notes.
    if (this.segs.time(this.upTo) < now() - 0.3) this.upTo = this.segs.beat(now())
    const to = this.segs.beat(now() + LOOK)
    if (to > this.upTo) { const from = this.upTo; this.upTo = to; this.fill(from, to, (b) => this.segs.time(b), this) }
  }
}

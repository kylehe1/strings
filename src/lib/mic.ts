import { appIsSounding, wake } from './audio'
import { Onset, Smoother, detect } from './pitch'
import { midiOf } from './theory'

export interface Heard { t: number; rms: number; midi: number | null; raw: number | null; hz: number; confidence: number; onset: boolean; masked: boolean }
export interface MicOptions { deviceId?: string; gate: number; headphones: boolean; a4: number; minHz?: number }

let stream: MediaStream | null = null
let node: MediaStreamAudioSourceNode | null = null
let analyser: AnalyserNode | null = null
let frame = 0
let device = ''
let opening: Promise<void> | null = null
let opts: MicOptions = { gate: 0.006, headphones: false, a4: 440 }
const listeners = new Set<(h: Heard) => void>()
const smooth = new Smoother()
let onsets = new Onset()

export const micError = (e: unknown) => {
  const name = e instanceof DOMException ? e.name : ''
  if (name === 'NotAllowedError') return 'Microphone access is blocked. Click the icon beside the web address, allow the microphone, then try again. Everything here also works without it.'
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'No microphone or audio interface was found. Plug one in, or pick another input in Settings.'
  if (name === 'NotReadableError') return 'Another app is using that input. Close it, then try again.'
  if (!navigator.mediaDevices) return 'This browser only allows the microphone on a secure (https) page.'
  return e instanceof Error ? e.message : 'The microphone could not start.'
}

const loop = () => {
  if (!analyser || !stream) return
  const buf = new Float32Array(analyser.fftSize)
  const read = () => {
    if (!analyser || !stream) return
    analyser.getFloatTimeDomainData(buf)
    const t = analyser.context.currentTime
    const p = detect(buf, analyser.context.sampleRate, { minRms: opts.gate, minHz: opts.minHz ?? 70 })
    // Onsets use only the newest ~20 ms, so timing is not smeared by the long pitch window.
    let e = 0
    for (let i = buf.length - 1024; i < buf.length; i++) e += buf[i] * buf[i]
    const rms = Math.sqrt(e / 1024)
    const masked = !opts.headphones && appIsSounding()
    const onset = onsets.push(rms, t, opts.gate * 1.5) && !masked
    const good = p && p.confidence > 0.86 && !masked
    const raw = good ? midiOf(p.hz, opts.a4) : null
    const h: Heard = { t, rms, raw, midi: raw === null ? null : smooth.push(raw), hz: p?.hz ?? 0, confidence: p?.confidence ?? 0, onset, masked }
    if (!p) smooth.reset()
    listeners.forEach((l) => l(h))
    frame = requestAnimationFrame(read)
  }
  frame = requestAnimationFrame(read)
}

const open = async () => {
  const c = await wake()
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('This browser only allows the microphone on a secure (https) page.')
  // Voice processing would gate and pitch-bend a guitar, so all of it is off.
  const s = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: opts.deviceId ? { exact: opts.deviceId } : undefined, echoCancellation: false, noiseSuppression: false, autoGainControl: false } })
  if (!listeners.size) { s.getTracks().forEach((t) => t.stop()); return }
  stream = s
  device = opts.deviceId ?? ''
  node = c.createMediaStreamSource(s)
  analyser = c.createAnalyser()
  analyser.fftSize = 4096
  node.connect(analyser)
  onsets = new Onset(); smooth.reset()
  loop()
}
const close = () => {
  cancelAnimationFrame(frame)
  node?.disconnect(); stream?.getTracks().forEach((t) => t.stop())
  stream = null; node = null; analyser = null
}

/** Starts listening. The input closes as soon as the last listener leaves. Audio never leaves the page. */
export const listen = async (f: (h: Heard) => void, o: MicOptions): Promise<() => void> => {
  opts = o
  listeners.add(f)
  const leave = () => { listeners.delete(f); if (!listeners.size) close() }
  try {
    if (stream && device !== (o.deviceId ?? '')) close()
    if (!stream) await (opening ??= open().finally(() => { opening = null }))
  } catch (e) { leave(); throw e }
  return leave
}
export const setMicOptions = (o: Partial<MicOptions>) => { opts = { ...opts, ...o } }
export const micStream = () => stream

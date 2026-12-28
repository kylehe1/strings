import { Circle, Download, Pause, Pencil, Play, Square, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { EXERCISES, LESSONS, PIECES } from '../content/all'
import { wake } from '../lib/audio'
import { micError } from '../lib/mic'
import { download, recordings, uid, useStore, type Rec } from '../store'
import { Field, Seg, Select, day, fail, mmss, toast, useFrame } from './ui'

const peaksOf = async (blob: Blob) => {
  const buf = await (await wake()).decodeAudioData(await blob.arrayBuffer()), d = buf.getChannelData(0), n = 160, size = Math.max(1, Math.floor(d.length / n))
  const p = Array.from({ length: n }, (_, i) => { let m = 0; for (let k = i * size; k < Math.min(d.length, (i + 1) * size); k += 8) m = Math.max(m, Math.abs(d[k])); return m }), top = Math.max(...p, 0.01)
  return { sec: buf.duration, peaks: p.map((x) => Math.round((x / top) * 100) / 100) }
}
const Wave = ({ peaks, at, onSeek }: { peaks: number[]; at: number; onSeek: (x: number) => void }) => <svg viewBox="0 0 160 40" preserveAspectRatio="none" width="100%" height="56" style={{ cursor: 'pointer' }} aria-hidden="true" onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); onSeek((e.clientX - r.left) / r.width) }}>{peaks.map((p, i) => <rect key={i} x={i + 0.15} width="0.7" y={20 - Math.max(0.5, p * 19)} height={Math.max(1, p * 38)} fill={i / 160 < at ? '#f5a442' : '#6d6a64'} />)}</svg>

export const Player = ({ rec, name }: { rec: Rec; name?: string }) => {
  const el = useRef<HTMLAudioElement>(null), [url, setUrl] = useState(''), [on, setOn] = useState(false), [at, setAt] = useState(0), [speed, setSpeed] = useState(1)
  useEffect(() => { const u = URL.createObjectURL(rec.blob); setUrl(u); return () => URL.revokeObjectURL(u) }, [rec.blob])
  useFrame(() => setAt((el.current?.currentTime ?? 0) / (rec.sec || 1)), on)
  return <div className="stack-s">{name && <strong>{name}</strong>}<audio ref={el} src={url || undefined} onPlay={() => setOn(true)} onPause={() => setOn(false)} onEnded={() => { setOn(false); setAt(0) }} onError={() => { if (url) toast('This browser cannot play that recording. Download it instead.') }} />
    <Wave peaks={rec.peaks} at={at} onSeek={(x) => { if (el.current) { el.current.currentTime = x * rec.sec; setAt(x) } }} />
    <div className="row"><button type="button" className="btn" onClick={() => { const a = el.current!; if (on) a.pause(); else { document.querySelectorAll('audio').forEach((x) => { if (x !== a) x.pause() }); a.playbackRate = speed; a.preservesPitch = true; a.play().catch(fail) } }}>{on ? <Pause /> : <Play />}{on ? 'Pause' : 'Play'}</button><input type="range" className="grow" style={{ minWidth: '6rem' }} min={0} max={1} step={0.005} value={Math.min(1, at)} aria-label="Position" aria-valuetext={mmss(at * rec.sec)} onChange={(e) => { if (el.current) el.current.currentTime = +e.target.value * rec.sec; setAt(+e.target.value) }} /><span className="mono small dim">{mmss(at * rec.sec)} / {mmss(rec.sec)}</span>
      <Seg label="Playback speed" value={speed} onChange={(v) => { setSpeed(v); if (el.current) el.current.playbackRate = v }} options={[[0.5, '50%'], [0.75, '75%'], [1, '100%']] as const} /></div></div>
}
const REFS: [string, string][] = [['', 'Nothing in particular'], ...PIECES.map((p): [string, string] => [p.id, `Piece: ${p.title}`]), ...EXERCISES.filter((e) => e.tab).map((e): [string, string] => [e.id, `Exercise: ${e.title}`]), ...LESSONS.map((l): [string, string] => [l.id, `Lesson: ${l.title}`])]

export function Recorder({ about = '' }: { about?: string }) {
  const s = useStore((x) => x.settings), mine = useStore((x) => x.mine), refs: [string, string][] = [...REFS, ...mine.map((m): [string, string] => [m.id, `Yours: ${m.title}`])], [list, setList] = useState<Rec[] | null>(null), [ref, setRef] = useState(refs.some((r) => r[0] === about) ? about : ''), [err, setErr] = useState(''), [sec, setSec] = useState(0), [state, setState] = useState<'idle' | 'asking' | 'on' | 'saving'>('idle'), [edit, setEdit] = useState(''), [pair, setPair] = useState<string[]>([]), [room, setRoom] = useState('')
  const rec = useRef<{ m: MediaRecorder; stream: MediaStream; chunks: Blob[]; t: number; tick: ReturnType<typeof setInterval> } | null>(null), gone = useRef(false), level = useRef<HTMLElement>(null)
  const reload = () => recordings.all().then(setList).catch((e) => { setList([]); setErr(`Recordings could not be opened: ${(e as Error).message}`) })
  useEffect(() => { void reload(); void navigator.storage?.estimate?.().then((e) => e.quota && setRoom(`Using ${((e.usage ?? 0) / 1e6).toFixed(0)} MB of roughly ${(e.quota / 1e9).toFixed(1)} GB this browser allows.`)); gone.current = false; return () => { gone.current = true; const r = rec.current; if (r) { clearInterval(r.tick); if (r.m.state !== 'inactive') r.m.stop() } } }, [])
  const start = async () => {
    setErr(''); setState('asking')
    try {
      if (typeof MediaRecorder === 'undefined' || !navigator.mediaDevices) throw new Error('This browser cannot record audio.')
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: s.input ? { exact: s.input } : undefined, echoCancellation: false, noiseSuppression: false, autoGainControl: false } })
      if (gone.current) { stream.getTracks().forEach((t) => t.stop()); return }
      const m = new MediaRecorder(stream), chunks: Blob[] = [], t = Date.now(), c = await wake(), src = c.createMediaStreamSource(stream), an = c.createAnalyser(); an.fftSize = 512; src.connect(an); const buf = new Float32Array(512)
      m.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data) }
      stream.getTracks()[0].onended = () => { if (m.state !== 'inactive') m.stop() }
      m.onstop = async () => {
        clearInterval(rec.current?.tick); src.disconnect(); stream.getTracks().forEach((x) => x.stop()); rec.current = null
        if (!gone.current) setState('saving')
        const blob = new Blob(chunks, { type: m.mimeType })
        try {
          const w = await peaksOf(blob).catch(() => ({ sec: (Date.now() - t) / 1000, peaks: Array<number>(160).fill(0.1) }))
          await recordings.put({ id: uid(), t, name: `${refs.find((r) => r[0] === ref)?.[1].replace(/^\w+: /, '') || 'Recording'}, ${day(t)}`, blob, ...w, ref, notes: '' })
          if (!gone.current) await reload()
        } catch (e) { download(`strings-${t}.webm`, blob); setErr(`Not enough room to keep this in the browser, so it was downloaded instead. (${(e as Error).message})`) }
        if (!gone.current) { setState('idle'); setSec(0) }
      }
      m.start(1000)
      rec.current = { m, stream, chunks, t, tick: setInterval(() => { setSec((Date.now() - t) / 1000); an.getFloatTimeDomainData(buf); if (level.current) level.current.style.transform = `scaleX(${Math.min(1, Math.max(...buf.map(Math.abs)) * 1.6)})`; if (Date.now() - t > 1200000) m.stop() }, 90) }
      setState('on')
    } catch (e) { setErr(micError(e)); setState('idle') }
  }
  const save = async (r: Rec) => { await recordings.put(r).catch(fail); await reload() }
  const two = pair.map((id) => list?.find((r) => r.id === id)).filter((r) => r !== undefined)
  return <div className="stack-l">
    <section className="panel stack"><div className="half"><Select label="What are you recording?" value={ref} onChange={setRef} options={refs} /></div>
      <div className="row"><button type="button" className={`btn big ${state === 'on' ? 'danger' : 'main'}`} disabled={state === 'asking' || state === 'saving'} onClick={() => (state === 'on' ? rec.current?.m.stop() : void start())}>{state === 'on' ? <Square /> : <Circle />}{state === 'on' ? 'Stop and save' : state === 'saving' ? 'Saving' : 'Record'}</button>{state === 'on' && <><span className="readout" style={{ fontSize: '1.8rem' }}>{mmss(sec)}</span><span className="level" aria-hidden="true"><i ref={level as React.RefObject<HTMLElement>} /></span></>}</div>
      {err && <p className="alert" role="alert">{err}</p>}<p className="small dim">Stored only in this browser, up to 20 minutes each, and never uploaded. Clearing site data deletes them, and they are not in the JSON backup, so download the ones you care about. {room}</p></section>
    {two.length > 0 && <section className="stack"><div className="row end"><h2>Compare</h2><button type="button" className="btn quiet" onClick={() => setPair([])}>Close</button></div>{two.length < 2 && <p className="dim">Choose a second recording below.</p>}<div className="half">{[...two].sort((a, b) => a.t - b.t).map((r, i) => <div key={r.id} className="panel"><p className="small dim">{i ? 'Later' : 'Earlier'}, {day(r.t)}</p><Player rec={r} name={r.name} /></div>)}</div>{two.length === 2 && <p className="note">Listen for one thing at a time: rhythm first, then the starts of notes, then the noise between them.</p>}</section>}
    {list && !list.length ? <p className="dim">No recordings yet. Thirty seconds of anything today will be worth hearing in three months.</p> : <ul className="list">{list?.map((r) => <li key={r.id} className="stack" style={{ padding: '1.1rem 0' }}>
      {edit === r.id ? <form className="stack" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); setEdit(''); void save({ ...r, name: String(f.get('name')).trim() || r.name, notes: String(f.get('notes')), ref: String(f.get('ref')) }) }}><Field label="Name"><input name="name" defaultValue={r.name} /></Field><Field label="About"><select name="ref" defaultValue={r.ref}>{refs.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></Field><Field label="Notes"><textarea name="notes" defaultValue={r.notes} /></Field><div className="row"><button className="btn main">Save</button><button type="button" className="btn quiet" onClick={() => setEdit('')}>Cancel</button></div></form>
        : <div className="row end"><div><strong>{r.name}</strong><p className="small dim">{day(r.t)} · {mmss(r.sec)}{r.ref && ` · ${refs.find((x) => x[0] === r.ref)?.[1] ?? 'Removed item'}`}</p>{r.notes && <p className="small">{r.notes}</p>}</div><div className="row"><button type="button" className="btn" aria-pressed={pair.includes(r.id)} onClick={() => setPair((p) => (p.includes(r.id) ? p.filter((x) => x !== r.id) : [...p, r.id].slice(-2)))}>Compare</button><button type="button" className="btn icon" aria-label={`Edit ${r.name}`} onClick={() => setEdit(r.id)}><Pencil /></button><button type="button" className="btn icon" aria-label={`Download ${r.name}`} onClick={() => download(`${r.name.replace(/[^\w -]+/g, '')}.${/mp4/.test(r.blob.type) ? 'm4a' : /ogg/.test(r.blob.type) ? 'ogg' : 'webm'}`, r.blob)}><Download /></button><button type="button" className="btn icon danger" aria-label={`Delete ${r.name}`} onClick={() => { void recordings.del(r.id).then(reload).catch(fail); setPair((p) => p.filter((x) => x !== r.id)); toast(`Deleted ${r.name}.`, { label: 'Undo', run: () => void save(r) }, 8000) }}><Trash2 /></button></div></div>}
      <Player rec={r} /></li>)}</ul>}</div>
}

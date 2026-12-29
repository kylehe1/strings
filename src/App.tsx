import { BookOpen, ChartNoAxesColumn, Ear as EarIcon, Grid3x3, Hammer, House, Library, ListMusic, Menu, Music2, NotebookPen, Play, Settings as Cog, Stethoscope, Timer, TrendingUp, X, Guitar } from 'lucide-react'
import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { metro, useMetro } from './components/metro'
import { A, Dialog, toast, useKeys, useToast } from './components/ui'
import { silence } from './lib/audio'
import { lessonById } from './content/all'
import { useRoute } from './router'
import { load, setSettings, useStore } from './store'
import Home from './pages/Home'
import Session from './pages/Session'
import LessonPage from './pages/LessonPage'
import { Missing } from './pages/Missing'

const pick = <T extends Record<string, unknown>, K extends keyof T>(f: () => Promise<T>, k: K) => lazy(() => f().then((m) => ({ default: m[k] as React.ComponentType<any> })))
const Learn = lazy(() => import('./pages/Learn')), Milestone = pick(() => import('./pages/Learn'), 'Milestone'), Paths = lazy(() => import('./pages/Paths')), Practice = lazy(() => import('./pages/Practice')), ExercisePage = pick(() => import('./pages/Practice'), 'ExercisePage'), Onboarding = lazy(() => import('./pages/Onboarding'))
const FretboardPage = pick(() => import('./pages/Explore'), 'FretboardPage'), ChordsPage = pick(() => import('./pages/Explore'), 'ChordsPage'), ScalesPage = pick(() => import('./pages/Explore'), 'ScalesPage'), Ear = lazy(() => import('./pages/Ear')), Repertoire = lazy(() => import('./pages/Repertoire')), PiecePage = pick(() => import('./pages/Repertoire'), 'PiecePage'), MyPiecePage = pick(() => import('./pages/Repertoire'), 'MyPiecePage')
const Tools = lazy(() => import('./pages/Tools')), Jam = lazy(() => import('./pages/JamPage')), Progress = lazy(() => import('./pages/Progress')), Journal = lazy(() => import('./pages/Journal')), Clinic = lazy(() => import('./pages/Clinic')), Theory = lazy(() => import('./pages/Theory')), Settings = lazy(() => import('./pages/Settings'))

const NAV = [[['/', 'Home', House], ['/learn', 'Learn', BookOpen], ['/practice', 'Practice', Play], ['/repertoire', 'Repertoire', Library], ['/jam', 'Jam', Music2]], [['/fretboard', 'Fretboard', Guitar], ['/chords', 'Chords', Grid3x3], ['/scales', 'Scales', TrendingUp], ['/ear', 'Ear training', EarIcon], ['/theory', 'Theory', ListMusic]], [['/tools', 'Tools', Hammer], ['/clinic', 'Clinic', Stethoscope], ['/progress', 'Progress', ChartNoAxesColumn], ['/journal', 'Journal', NotebookPen], ['/settings', 'Settings', Cog]]] as const
const TABS = [NAV[0][0], NAV[0][1], NAV[0][2], ['/tools', 'Tuner', Hammer]] as const
const within = (path: string, to: string) => (to === '/' ? path === '/' : path === to || path.startsWith(`${to}/`))

const view = (path: string, q: URLSearchParams): ReactNode => {
  const [, a = '', b = '', c = ''] = path.split('/').map(decodeURIComponent)
  switch (a) {
    case '': return <Home />
    case 'learn': return b === 'milestone' ? <Milestone key={c} id={c} /> : b === 'paths' ? <Paths /> : lessonById.has(b) ? <LessonPage key={b} id={b} /> : b ? <Missing what="lesson" to="/learn" /> : <Learn />
    case 'practice': return b === 'x' ? <ExercisePage key={c} id={c} /> : b ? null : <Practice query={q} />
    case 'session': return <Session />
    case 'fretboard': return <FretboardPage key={q.toString()} query={q} />
    case 'chords': return <ChordsPage key={q.toString()} query={q} />
    case 'scales': return <ScalesPage key={q.toString()} query={q} />
    case 'ear': return <Ear key={b + q.toString()} id={b || undefined} check={q.has('check')} />
    case 'repertoire': return b === 'mine' ? <MyPiecePage key={c} id={c} /> : b ? <PiecePage key={b} id={b} /> : <Repertoire />
    case 'tools': return <Tools key={b} id={b || undefined} />
    case 'jam': return <Jam key={b} id={b || undefined} />
    case 'progress': return <Progress />
    case 'journal': return <Journal tab={q.get('tab') ?? 'notes'} about={q.get('for') ?? undefined} />
    case 'clinic': return <Clinic key={b} id={b || undefined} />
    case 'theory': return <Theory />
    case 'settings': return <Settings />
    default: return null
  }
}

class Catch extends Component<{ children: ReactNode }, { error?: Error }> {
  state: { error?: Error } = {}
  static getDerivedStateFromError(error: Error) { return { error } }
  render() {
    const e = this.state.error
    if (!e) return this.props.children
    const stale = /import|fetch|module|preload/i.test(e.message)
    return <main><h1>{stale ? 'This page needs a reload' : 'Something broke on this page'}</h1><p className="dim" style={{ margin: '0.8rem 0 1.2rem' }}>{stale ? 'The app was updated, or you are offline and this part was not stored yet.' : `Your saved progress is untouched. (${e.message})`}</p><button type="button" className="btn main" onClick={() => location.reload()}>Reload</button></main>
  }
}
const Dock = () => { const m = useMetro(); return m.on ? <div className="dock" role="region" aria-label="Metronome running"><span className={`pulse ${m.beat % 2 === 0 ? 'on' : ''}`} /><A href="/tools/metronome" className="mono" style={{ textDecoration: 'none', padding: '0 0.4rem' }}>{m.bpm} BPM</A><button type="button" className="btn icon" aria-label="Stop metronome" onClick={metro.stop}><X /></button></div> : null }
const Update = () => {
  const { needRefresh: [ready], updateServiceWorker } = useRegisterSW({ onRegisteredSW: (_, r) => { if (r) setInterval(() => { if (navigator.onLine) void r.update() }, 3600000) } })
  useEffect(() => { if (ready) toast('A new version is ready.', { label: 'Update', run: () => void updateServiceWorker(true) }, 0) }, [ready, updateServiceWorker])
  return null
}
const Toast = () => { const { text, action } = useToast(); return <div aria-live="polite">{text && <div className="toast fade"><span>{text}</span>{action && <button type="button" className="btn quiet amber" onClick={() => { useToast.setState({ text: '', action: undefined }); action.run() }}>{action.label}</button>}</div>}</div> }

export const App = () => {
  const { path, query } = useRoute(), { ready, saveError, loadError } = useStore(), onboarded = useStore((s) => s.profile.onboarded), last = useStore((s) => s.settings.lastBackup), nudge = useStore((s) => s.settings.backupNudge), count = useStore((s) => s.sessions.length), first = useStore((s) => s.sessions[0]?.t ?? Infinity), [more, setMore] = useState(false)
  // Demonstrations stop when you leave the page they belong to.
  useEffect(() => { setMore(false); return () => { silence() } }, [path])
  const due = nudge && count >= 4 && Date.now() - Math.max(last, first) > 30 * 86400000
  // Lessons and sessions fill the screen, so nothing competes with the next thing to play.
  const guided = path === '/session' || (path.startsWith('/learn/') && lessonById.has(path.slice(7)))
  useKeys({ m: metro.toggle }, !guided)
  if (!ready) return null
  if (loadError) return <main><h1>Your saved progress could not be opened</h1><p className="dim" style={{ margin: '0.8rem 0 1.2rem', maxWidth: '40rem' }}>{loadError} Nothing has been changed or deleted. Private browsing and blocked site storage are the usual reasons.</p><div className="row"><button type="button" className="btn main" onClick={() => void load()}>Try again</button><button type="button" className="btn" onClick={() => useStore.setState({ loadError: '' })}>Continue without saved progress</button></div></main>
  const extra = <><Toast /><Update /></>
  if (!onboarded) return <Catch><Suspense fallback={null}><Onboarding /></Suspense>{extra}</Catch>
  const body = <Catch key={path}><Suspense fallback={<p className="dim" role="status">Loading</p>}>{view(path, query) ?? <Missing what="page" to="/" />}</Suspense></Catch>
  if (guided) return <>{saveError && <p className="alert" role="alert">{saveError}</p>}{body}{extra}</>
  const link = ([to, name, Icon]: (typeof NAV)[number][number]) => <li key={to}><A href={to} aria-current={within(path, to) ? 'page' : undefined}><Icon />{name}</A></li>
  return <div className="app"><a href="#main" className="vh">Skip to content</a>
    <div className="side"><A href="/" className="brand"><img src="/icon.svg" width="26" height="26" alt="" />Strings</A><nav aria-label="Main">{NAV.map((g, i) => <ul key={i}>{g.map(link)}</ul>)}</nav><p className="foot faint">Press M for the metronome</p></div>
    <main id="main" tabIndex={-1} style={{ outline: 'none' }}>
      {saveError && <p className="alert" role="alert" style={{ marginBottom: '1.2rem' }}>{saveError} <A href="/settings#data">Open data settings</A></p>}
      {due && path === '/' && <p className="alert info" style={{ marginBottom: '1.2rem' }}>It has been a month since your last backup. <A href="/settings#data">Export one</A> <button type="button" className="term" onClick={() => setSettings({ lastBackup: Date.now() })}>Later</button></p>}
      {body}</main>
    <nav className="tabs" aria-label="Main">{TABS.map(([to, name, Icon]) => <A key={to} href={to} aria-current={within(path, to) ? 'page' : undefined}><Icon />{name}</A>)}<button type="button" aria-expanded={more} onClick={() => setMore(true)}><Menu />More</button></nav>
    <Dialog open={more} onClose={() => setMore(false)} title="Everything"><ul style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>{NAV.flat().filter(([to]) => !TABS.some((t) => t[0] === to) || to === '/tools').map(([to, name, Icon]) => <li key={to}><A href={to} className="btn" style={{ width: '100%', justifyContent: 'flex-start' }} onClick={() => setMore(false)}><Icon />{name}</A></li>)}<li><A href="/tools/metronome" className="btn" style={{ width: '100%', justifyContent: 'flex-start' }} onClick={() => setMore(false)}><Timer />Metronome</A></li></ul><button type="button" className="btn quiet" onClick={() => setMore(false)}>Close</button></Dialog>
    <Dock />{extra}</div>
}

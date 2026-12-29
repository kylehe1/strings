import { EXERCISES, LESSONS, PIECES, SKILLS, exerciseById, pieceById, skillsOf, type Placed, type SkillId } from '../content/all'
import { DAILY, type Page, PROGRESSIONS, canPlay, change, chordsIn, lessonGoal, lessonPages, loop } from '../content/daily'
import { JAMS } from '../content/jams'
import type { Data, Log } from '../store'
import { adviseTempo, bySkill, quality, readSkill, type Reading } from './skills'

export type ItemKind = 'play' | 'tune' | 'exercise' | 'lesson' | 'piece' | 'changes' | 'ear' | 'fretboard' | 'jam' | 'free' | 'break' | 'reflect'
export interface Item { id: string; kind: ItemKind; ref: string; title: string; min: number; why: string; bpm?: number; skills: SkillId[]; page?: Page; lesson?: string }
export interface Plan { id: string; title: string; objective: string; minutes: number; items: Item[]; template: string; /** Finishing the plan finishes this lesson. */ lesson?: string }

type Slot = 'tune' | 'warm' | 'tech' | 'lesson' | 'chords' | 'rhythm' | 'fret' | 'ear' | 'piece' | 'improv' | 'free' | 'break' | 'reflect'
export interface Template { id: string; name: string; about: string; min: number; max: number; slots: [Slot, number][] }
/** Weights, not minutes: they are scaled to the time you have. */
export const TEMPLATES: Template[] = [
  { id: 'five', name: 'Five good minutes', about: 'Tune, one skill, one bit of music.', min: 5, max: 8, slots: [['tune', 1], ['tech', 2], ['piece', 2]] },
  { id: 'ten', name: 'Quick balance', about: 'A short warm-up, your current lesson, something musical.', min: 9, max: 14, slots: [['tune', 1], ['warm', 2], ['lesson', 4], ['piece', 3]] },
  { id: 'fifteen', name: 'Fifteen, no filler', about: 'One of each essential.', min: 12, max: 19, slots: [['tune', 1], ['warm', 3], ['tech', 4], ['chords', 3], ['piece', 3], ['reflect', 1]] },
  { id: 'lesson-first', name: 'Lesson first', about: 'Most of the time goes to new material.', min: 14, max: 34, slots: [['tune', 1], ['warm', 3], ['lesson', 9], ['tech', 3], ['piece', 4], ['reflect', 1]] },
  { id: 'half-hour', name: 'The full half hour', about: 'The standard balanced session.', min: 25, max: 40, slots: [['tune', 2], ['warm', 4], ['tech', 6], ['lesson', 6], ['chords', 5], ['piece', 5], ['reflect', 2]] },
  { id: 'rhythm', name: 'Rhythm day', about: 'Strumming, changes and time.', min: 12, max: 45, slots: [['tune', 1], ['rhythm', 5], ['chords', 6], ['piece', 6], ['free', 2], ['reflect', 1]] },
  { id: 'lead', name: 'Lead day', about: 'Single notes, expression and improvising.', min: 15, max: 45, slots: [['tune', 1], ['warm', 3], ['tech', 6], ['improv', 6], ['piece', 5], ['reflect', 1]] },
  { id: 'ears', name: 'Ears and map', about: 'Light on the hands, heavy on listening and fretboard knowledge.', min: 10, max: 40, slots: [['tune', 1], ['ear', 6], ['fret', 5], ['improv', 4], ['reflect', 1]] },
  { id: 'repertoire', name: 'Repertoire day', about: 'Polish pieces you already know.', min: 15, max: 60, slots: [['tune', 1], ['warm', 3], ['piece', 9], ['tech', 3], ['piece', 7], ['reflect', 1]] },
  { id: 'gentle', name: 'Gentle hands', about: 'For sore or tired hands: no barres, no bends, little pressure.', min: 5, max: 60, slots: [['tune', 1], ['ear', 5], ['fret', 4], ['rhythm', 3], ['reflect', 1]] },
  { id: 'return', name: 'Welcome back', about: 'A short session of things you already know, after a few days away.', min: 5, max: 30, slots: [['tune', 2], ['warm', 3], ['piece', 5], ['chords', 3], ['free', 3]] },
  { id: 'review', name: 'Review day', about: 'Skills that are due, before they fade.', min: 12, max: 45, slots: [['tune', 1], ['tech', 5], ['chords', 4], ['tech', 4], ['fret', 3], ['piece', 4], ['reflect', 1]] },
  { id: 'forty-five', name: 'Unhurried', about: 'Room for a lesson, technique and playing.', min: 38, max: 55, slots: [['tune', 2], ['warm', 5], ['tech', 8], ['lesson', 9], ['break', 2], ['chords', 6], ['piece', 8], ['improv', 4], ['reflect', 2]] },
  { id: 'hour', name: 'The long session', about: 'Everything, with a break in the middle.', min: 50, max: 90, slots: [['tune', 3], ['warm', 5], ['tech', 10], ['lesson', 10], ['break', 3], ['chords', 7], ['ear', 5], ['piece', 9], ['improv', 6], ['reflect', 2]] },
  { id: 'two-part', name: 'Marathon with rests', about: 'Two halves for days with real time.', min: 75, max: 180, slots: [['tune', 3], ['warm', 6], ['tech', 10], ['lesson', 12], ['break', 5], ['chords', 9], ['fret', 6], ['piece', 12], ['break', 4], ['ear', 6], ['improv', 10], ['reflect', 3]] },
  { id: 'loose', name: 'Loose and curious', about: 'Mostly play. One small technical anchor.', min: 10, max: 60, slots: [['tune', 1], ['tech', 3], ['improv', 6], ['free', 5], ['reflect', 1]] },
]

const DAY = 86400000
export const currentLesson = (d: Pick<Data, 'lessons'>): Placed | undefined => DAILY.find((l) => d.lessons[l.id]?.state !== 'done')
/** The path visits phase 1 between chord lessons, so take the furthest phase reached along it. */
export const phaseNow = (d: Pick<Data, 'lessons'>) => { const l = currentLesson(d); return l ? Math.max(...DAILY.slice(0, DAILY.indexOf(l) + 1).map((x) => x.phase.n)) : 8 }

export const allSkills = (d: Pick<Data, 'log' | 'lessons'>, t = Date.now()): Map<SkillId, Reading> => {
  const by = bySkill(d.log, skillsOf)
  const met = new Set(LESSONS.filter((l) => d.lessons[l.id]).flatMap((l) => l.skills))
  return new Map((Object.keys(SKILLS) as SkillId[]).map((s) => [s, readSkill(by.get(s) ?? [], met.has(s), t)]))
}
export const runsOf = (log: Log[], ref: string) => log.filter((l) => l.ref === ref)

export interface Hard { pair: string; perMin: number; runs: number }
/** Chord changes ranked slowest first, using your latest timed result for each pair. */
export const hardChanges = (log: Log[]): Hard[] => {
  const by = new Map<string, Log[]>()
  for (const l of log) if (l.kind === 'changes' && l.perMin !== undefined) by.set(l.ref, [...(by.get(l.ref) ?? []), l])
  return [...by].map(([pair, ls]) => ({ pair, perMin: ls.at(-1)!.perMin!, runs: ls.length })).sort((a, b) => a.perMin - b.perMin)
}

export const chooseTemplate = (d: Data, minutes: number, seed: number, t = Date.now()): Template => {
  const fits = (id: string) => TEMPLATES.find((x) => x.id === id && minutes >= x.min && minutes <= x.max)
  const lastDay = d.sessions.at(-1)?.t ?? 0
  if (d.sore > t - 2 * DAY) return TEMPLATES.find((x) => x.id === 'gentle')!
  if (lastDay && t - lastDay > 7 * DAY && fits('return')) return fits('return')!
  const due = [...allSkills(d, t).values()].filter((r) => r.state === 'Needs review').length
  if (due >= 3 && fits('review')) return fits('review')!
  const phase = phaseNow(d)
  const usual = minutes < 9 ? 'five' : minutes < 12 ? 'ten' : minutes < 20 ? 'fifteen' : minutes < 38 ? 'half-hour' : minutes < 50 ? 'forty-five' : minutes < 75 ? 'hour' : 'two-part'
  if (d.profile.style === 'structured' && phase <= 1) return fits(minutes >= 14 && minutes <= 34 && seed % 2 ? 'lesson-first' : usual) ?? TEMPLATES[0]
  // Every third or fourth session leans somewhere, so weeks do not feel identical.
  const lean = (['rhythm', 'lead', 'repertoire', 'ears', 'loose'] as const).filter((x) => phase >= 2 && fits(x))
  const every = d.profile.style === 'flexible' ? 2 : 3
  return (seed % every === every - 1 && lean.length ? fits(lean[Math.floor(seed / every) % lean.length]) : fits(usual)) ?? TEMPLATES[0]
}

const SLOT_SKILLS: Record<'warm' | 'tech' | 'chords' | 'rhythm', SkillId[]> = {
  warm: ['independence', 'picking', 'fretting'], tech: ['fretting', 'picking', 'muting', 'expression', 'independence', 'barre', 'scales'], chords: ['chords', 'changes', 'barre'], rhythm: ['rhythm'],
}
const TIRING: SkillId[] = ['barre', 'expression', 'independence', 'fretting', 'chords', 'changes']

/** Splits whole minutes by weight without losing or inventing any. Every slot keeps at least one. */
export const allot = (weights: number[], minutes: number) => {
  const sum = weights.reduce((a, b) => a + b, 0)
  const out = weights.map((w) => Math.max(1, Math.floor((w / sum) * minutes)))
  let left = minutes - out.reduce((a, b) => a + b, 0)
  const order = weights.map((w, i) => ({ i, r: (w / sum) * minutes - Math.floor((w / sum) * minutes) })).sort((a, b) => b.r - a.r)
  for (let k = 0; left > 0; k++, left--) out[order[k % order.length].i]++
  while (left < 0) { out[out.indexOf(Math.max(...out))]--; left++ }
  return out
}

interface Choice { ref: string; title: string; why: string; skills: SkillId[]; bpm?: number }
export const makePlan = (d: Data, minutes: number, seed = d.sessions.length, templateId?: string, t = Date.now()): Plan => {
  const tpl = TEMPLATES.find((x) => x.id === templateId) ?? chooseTemplate(d, minutes, seed, t)
  // Too little time for every slot? Drop the least important ones, never the music.
  const keep: Slot[] = ['tune', 'lesson', 'tech', 'piece', 'chords', 'warm', 'rhythm', 'ear', 'improv', 'fret', 'free', 'reflect', 'break']
  let slots = [...tpl.slots]
  while (slots.length > Math.max(3, Math.floor(minutes / 1.5))) slots.splice(slots.indexOf([...slots].sort((a, b) => keep.indexOf(b[0]) - keep.indexOf(a[0]))[0]), 1)
  if (!slots.some((s) => s[0] === 'break') && minutes >= 45) slots.splice(Math.ceil(slots.length / 2), 0, ['break', 2])
  const mins = allot(slots.map((s) => s[1]), minutes)
  const phase = phaseNow(d), lesson = currentLesson(d), skills = allSkills(d, t), sore = d.sore > t - 2 * DAY || tpl.id === 'gentle'
  const used = new Set<string>()
  const skipsOf = (ref: string) => d.log.filter((l) => l.ref === ref).slice(-3).filter((l) => l.skipped).length

  const score = (e: { id: string; skills: SkillId[]; phase: number; level: number }, i: number) => {
    const runs = runsOf(d.log, e.id).filter((l) => !l.skipped), last = runs.at(-1), reasons: [number, string][] = []
    if (lesson?.ex.includes(e.id) || lesson?.piece === e.id) reasons.push([5, `Goes with your current lesson, “${lesson.title}”.`])
    if (last && quality(last) !== null && quality(last)! < 0.5) reasons.push([4, 'This was hard last time, so it comes back soon and slower.'])
    const due = e.skills.find((s) => skills.get(s)!.state === 'Needs review')
    if (due) reasons.push([3.5, `${SKILLS[due]} is due for review.`])
    const weak = e.skills.find((s) => ['Learning', 'Introduced'].includes(skills.get(s)!.state))
    if (weak) reasons.push([2.5, `Builds ${SKILLS[weak].toLowerCase()}, which is still new.`])
    if (last && t - last.t > 6 * DAY) reasons.push([1.5, `You have not played this for ${Math.floor((t - last.t) / DAY)} days.`])
    if (d.liked.includes(e.id)) reasons.push([1.5, 'One of your favourites.'])
    if ('genre' in e && d.profile.genres.includes((e as { genre: string }).genre)) reasons.push([1.5, `${(e as { genre: string }).genre}, as you asked for.`])
    if (!last) reasons.push([1, 'New to you, and at your level.'])
    reasons.sort((a, b) => b[0] - a[0])
    let n = reasons.reduce((a, r) => a + r[0], 0) - Math.abs(phase - e.phase) * 1.2 - skipsOf(e.id) * 2
    if (last && t - last.t < 0.7 * DAY) n -= 3
    // Small rotating offset gives variety without randomness you cannot explain.
    n += ((i * 7 + seed * 13) % 11) / 8
    return { n, why: reasons[0]?.[1] ?? 'Keeps an earlier skill in shape.' }
  }
  const best = <T extends { id: string; title: string; skills: SkillId[]; phase: number; level: number; bpm: [number, number] }>(list: T[]): Choice | null => {
    const top = list.map((e, i) => ({ e, i })).filter(({ e }) => !used.has(e.id) && e.phase <= phase && !(sore && e.skills.some((s) => TIRING.includes(s)))).map(({ e, i }) => ({ e, ...score(e, i) })).sort((a, b) => b.n - a.n)[0]
    if (!top) return null
    used.add(top.e.id)
    const a = adviseTempo(runsOf(d.log, top.e.id), top.e.bpm)
    return { ref: top.e.id, title: top.e.title, why: a.verdict === 'new' || a.verdict === 'same' ? top.why : `${top.why} ${a.why}`, skills: top.e.skills, bpm: 'tab' in top.e && top.e.tab ? a.bpm : undefined }
  }
  const drills = (want: SkillId[]) => best(EXERCISES.filter((e) => !e.skills.some((s) => s === 'posture' || s === 'setup') && e.skills.some((s) => want.includes(s)) && !e.chords))
  const pick = (s: Slot): Choice & { kind: ItemKind } => {
    switch (s) {
      case 'tune': return { kind: 'tune', ref: 'tune', title: 'Tune', why: 'You will hear the difference straight away.', skills: ['setup'] }
      case 'reflect': return { kind: 'reflect', ref: 'reflect', title: 'Look back', why: 'One thing that improved, one thing for next time.', skills: ['self'] }
      case 'break': return { kind: 'break', ref: 'break', title: 'Shake out and rest', why: 'Skill settles during pauses, and hands need them.', skills: [] }
      case 'free': return { kind: 'free', ref: 'free', title: 'Play whatever you like', why: 'Unplanned playing is part of learning.', skills: ['improv'] }
      case 'lesson': if (lesson && !used.has(lesson.id)) { used.add(lesson.id); return { kind: 'lesson', ref: lesson.id, title: lesson.title, why: d.lessons[lesson.id] ? 'You started this lesson. Pick up where you left off.' : 'Your next lesson.', skills: lesson.skills } } break
      case 'ear': return { kind: 'ear', ref: phase < 2 ? 'interval-up' : ['interval-up', 'degree', 'quality', 'melody'][seed % 4], title: 'Ear training', why: 'Your ear is ahead of your hands. Use it to lead them.', skills: ['ear'] }
      case 'fret': return { kind: 'fretboard', ref: 'find', title: 'Find the note', why: 'Notes you miss come back sooner; ones you know fade out.', skills: ['fretboard'] }
      case 'improv': {
        if (sore) break
        const pool = JAMS.filter((j) => j.level <= Math.max(1, phase - 2)), j = pool[seed % pool.length]
        return { kind: 'jam', ref: j.id, title: `Improvise: ${j.title}`, why: j.tip, skills: ['improv'], bpm: j.bpm }
      }
      case 'piece': { const p = best(PIECES); if (p) return { ...p, kind: 'piece' }; break }
      case 'chords': {
        if (phase < 2 || sore) break
        const hard = hardChanges(d.log)[0]
        if (hard && hard.perMin < 50 && !used.has(hard.pair)) { used.add(hard.pair); return { kind: 'changes', ref: hard.pair, title: `Change: ${hard.pair.replaceAll('>', ' to ')}`, why: `Your slowest change right now, at ${hard.perMin} a minute.`, skills: ['changes', 'chords'] } }
        const c = best(EXERCISES.filter((e) => e.chords || e.skills.some((x) => SLOT_SKILLS.chords.includes(x))))
        if (c) { const ch = exerciseById.get(c.ref)?.chords; return ch ? { ...c, kind: 'changes', ref: ch.join('>'), why: c.why } : { ...c, kind: 'exercise' } }
        break
      }
      case 'warm': case 'tech': case 'rhythm': break
    }
    const e = drills(s === 'warm' || s === 'tech' || s === 'rhythm' ? SLOT_SKILLS[s] : SLOT_SKILLS.rhythm) ?? best(EXERCISES.filter((e) => e.phase > 0)) ?? best(PIECES)
    if (e) return { ...e, kind: pieceById.has(e.ref) ? 'piece' : 'exercise' }
    return { kind: 'ear', ref: 'interval-up', title: 'Ear training', why: 'Easy on the hands.', skills: ['ear'] }
  }
  // The lesson and pieces choose first, so a warm-up cannot take what they need.
  const order = slots.map((s, i) => ({ s: s[0], i })).sort((a, b) => +(b.s === 'lesson') - +(a.s === 'lesson') || +(b.s === 'piece') - +(a.s === 'piece'))
  const chosen: (Choice & { kind: ItemKind })[] = []
  for (const { s, i } of order) chosen[i] = pick(s)
  const items = chosen.map((c, i): Item => ({ ...c, id: `${i}-${c.ref}`, min: mins[i] }))
  const focus = items.find((i) => i.kind === 'lesson') ?? items.find((i) => i.kind === 'exercise') ?? items[1] ?? items[0]
  const music = items.find((i) => i.kind === 'piece' && i !== focus)
  const goal = focus.kind === 'lesson' ? LESSONS.find((l) => l.id === focus.ref)!.goals[0] : `Work on ${(focus.skills[0] ? SKILLS[focus.skills[0]] : 'the basics').toLowerCase()} with “${focus.title}”`
  return { id: `${t}-${seed}`, title: tpl.name, template: tpl.id, minutes, items, objective: music ? `${goal}, then use it in “${music.title}”.` : `${goal}.` }
}
/** One page from earlier work: whatever you last called tricky, otherwise a progression made of chords you know. */
const warmUp = (d: Data, main: Item[], seed: number): Item | undefined => {
  const last = new Map(d.log.filter((l) => !l.skipped).map((l) => [l.ref, l])), here = new Set(main.map((i) => i.ref))
  const hard = [...last.values()].filter((l) => l.rating && l.rating <= 2 && !here.has(l.ref)).sort((a, b) => b.t - a.t)[0]
  if (hard) {
    const all = [...DAILY.flatMap(lessonPages), ...PROGRESSIONS.map((p) => loop(p))], page = all.find((p) => p.ref === hard.ref)
    const [a, b] = hard.ref.split('>'), item = page ?? (hard.kind === 'changes' && b ? change(a, b.split(':')[0]) : undefined)
    if (item && canPlay(item)) return { ...item, title: `Again: ${item.title}`, why: 'You called this tricky last time.' }
  }
  const done = DAILY.filter((l) => d.lessons[l.id]?.state === 'done').map((l) => l.id), known = chordsIn(done)
  const pool = PROGRESSIONS.filter((p) => p.every((c) => known.has(c)) && !here.has(p.join('>'))), pick = pool[pool.length - 1 - (seed % Math.min(pool.length, 4))]
  return pick && loop(pick, done.includes('folk-strum') && seed % 2 ? 'folk' : done.includes('strum-hand') ? 'eighths' : 'quarters', 'Chords you know. Set a comfortable tempo and settle in.', `Warm up: ${pick.join(' – ')}`)
}
/** Today's lesson: a short look back, then the next lesson on the playing path as a flat run of pages. */
export const dailyPlan = (d: Data, t = Date.now()): Plan => {
  const seed = d.sessions.length, l = currentLesson(d), sore = d.sore > t - 2 * DAY
  // Every lesson finished: two progressions, then whatever exercises and music are due.
  const later = () => [0, 5].map((k) => loop(PROGRESSIONS[(seed * 3 + k) % PROGRESSIONS.length], k ? 'folk' : 'eighths')).concat(makePlan(d, 30, seed, undefined, t).items.filter((i) => (i.kind === 'exercise' || i.kind === 'piece') && canPlay(i)))
  const main = sore ? makePlan(d, 15, seed, 'gentle', t).items.filter((i) => i.kind !== 'tune' && i.kind !== 'reflect') : l ? lessonPages(l).filter(canPlay) : later()
  const warm = sore ? undefined : warmUp(d, main, seed)
  const items = [...(warm ? [warm] : []), ...main].map((i, k): Item => {
    const range = i.page?.bpm ?? exerciseById.get(i.ref)?.bpm ?? pieceById.get(i.ref)?.bpm
    return { ...i, id: `${k}-${i.ref}`, bpm: range && adviseTempo(runsOf(d.log, i.ref), range).bpm }
  })
  return { id: `daily-${t}`, template: 'daily', title: sore ? 'Easy on the hands' : l?.title ?? 'Keep playing', objective: sore ? 'Rest your hands and work on ears and rhythm.' : l ? lessonGoal(l) : `Play ${main.map((i) => i.title).slice(0, 2).join(' and ')}.`, minutes: items.reduce((a, i) => a + i.min, 0), items, lesson: sore ? undefined : l?.id }
}
/** Replaces a lesson inside a session with its pages, so no session contains another set of steps. Keeps your place. */
export const flat = <T extends { items: Item[] }>(plan: T, index = 0): { plan: T; index: number } => {
  const pages = plan.items.map((i) => { const l = i.kind === 'lesson' ? LESSONS.find((x) => x.id === i.ref) : undefined; const p = l && lessonPages(l); return p ? p.map((x) => ({ ...x, id: `${i.id}-${x.ref}`, min: Math.max(1, Math.round(i.min / p.length)) })) : [i] })
  return { plan: { ...plan, items: pages.flat() }, index: pages.slice(0, index).flat().length }
}
/** Other choices of the same kind, for swapping one item out of a plan. */
export const alternatives = (i: Item, phase: number): { ref: string; title: string }[] =>
  (i.kind === 'piece' ? PIECES : i.kind === 'exercise' ? EXERCISES.filter((e) => !e.chords && e.skills.some((s) => i.skills.includes(s))) : i.kind === 'jam' ? JAMS.map((j) => ({ ...j, phase: 0 })) : [])
    .filter((e) => e.id !== i.ref && e.phase <= phase).map((e) => ({ ref: e.id, title: e.title }))

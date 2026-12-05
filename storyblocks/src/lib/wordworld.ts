/* Ordmagi – "orden styr världen".
   The child builds a sentence and the picture does exactly what the sentence says.
   Everything here is deterministic: a small lexicon maps every word to something
   visible, so the answer is always the picture itself – no AI, nothing made up. */
import { STICKER_MAP } from '../art/stickers'
import type { BgId } from '../art/backgrounds'
import type { WordClass } from './words'
import { LEX, UI, isNeuter, nounIn, theNoun, type Lang } from './wordworld-lang'

export type AdjGroup = 'size' | 'mood' | 'color'

export interface AdjDef {
  id: string
  /** definite form, the same for en- and ett-words: "den stora", "det stora" */
  word: string
  group: AdjGroup
  scale?: number
  tint?: [number, number, number]
  /** what the word visibly did, for Saga's explanation */
  shows: string
}

export interface VerbDef {
  id: string
  word: string
  /** infinitive, for challenge texts: "Få katten att hoppa" */
  inf: string
  lift?: number
}

export interface PrepDef {
  id: string
  word: string
}

export interface WorldDef {
  id: BgId
  phrase: string
}

export const SUBJECTS = ['cat', 'dog', 'dragon', 'robot', 'dino', 'rabbit', 'unicorn', 'frog', 'mouse', 'astronaut', 'rocket', 'cake', 'egg', 'gift'] as const
export const PLACES = ['castle', 'tree', 'house', 'car', 'boat', 'cloud', 'mushroom', 'cake', 'dragon', 'whale', 'moon', 'gift'] as const

export const ADJS: AdjDef[] = [
  { id: 'stora', word: 'stora', group: 'size', scale: 1.55, shows: 'större' },
  { id: 'lilla', word: 'lilla', group: 'size', scale: 0.55, shows: 'mindre' },
  { id: 'glada', word: 'glada', group: 'mood', shows: 'glad' },
  { id: 'arga', word: 'arga', group: 'mood', shows: 'arg' },
  { id: 'magiska', word: 'magiska', group: 'mood', shows: 'magisk' },
  { id: 'röda', word: 'röda', group: 'color', tint: [1, 0.22, 0.2], shows: 'röd' },
  { id: 'blå', word: 'blå', group: 'color', tint: [0.25, 0.5, 1], shows: 'blå' },
  { id: 'gröna', word: 'gröna', group: 'color', tint: [0.25, 0.85, 0.35], shows: 'grön' },
  { id: 'gula', word: 'gula', group: 'color', tint: [1, 0.85, 0.15], shows: 'gul' },
  { id: 'rosa', word: 'rosa', group: 'color', tint: [1, 0.45, 0.75], shows: 'rosa' },
]

export const VERBS: VerbDef[] = [
  { id: 'sover', word: 'sover', inf: 'sova' },
  { id: 'hoppar', word: 'hoppar', inf: 'hoppa' },
  { id: 'dansar', word: 'dansar', inf: 'dansa' },
  { id: 'flyger', word: 'flyger', inf: 'flyga', lift: 90 },
  { id: 'springer', word: 'springer', inf: 'springa' },
  { id: 'snurrar', word: 'snurrar', inf: 'snurra' },
  { id: 'simmar', word: 'simmar', inf: 'simma' },
  { id: 'sjunger', word: 'sjunger', inf: 'sjunga' },
]

export const PREPS: PrepDef[] = [
  { id: 'på', word: 'på' },
  { id: 'under', word: 'under' },
  { id: 'över', word: 'över' },
  { id: 'bredvid', word: 'bredvid' },
  { id: 'bakom', word: 'bakom' },
  { id: 'framför', word: 'framför' },
  { id: 'i', word: 'i' },
]

export const WORLDS: WorldDef[] = [
  { id: 'space', phrase: 'i rymden' },
  { id: 'sea', phrase: 'i havet' },
  { id: 'forest', phrase: 'i skogen' },
  { id: 'moon', phrase: 'på månen' },
  { id: 'snow', phrase: 'i snön' },
  { id: 'jungle', phrase: 'i djungeln' },
  { id: 'beach', phrase: 'på stranden' },
  { id: 'city', phrase: 'i staden' },
  { id: 'magic', phrase: 'i sagolandet' },
  { id: 'night', phrase: 'på natten' },
]

export const ADJ_MAP = Object.fromEntries(ADJS.map((a) => [a.id, a])) as Record<string, AdjDef>
export const VERB_MAP = Object.fromEntries(VERBS.map((v) => [v.id, v])) as Record<string, VerbDef>
export const WORLD_MAP = Object.fromEntries(WORLDS.map((w) => [w.id, w])) as Record<string, WorldDef>

export interface WorldState {
  subject: string
  adjs: string[]
  verb: string
  prep: string | null
  place: string | null
  world: BgId | null
}

export const START: WorldState = { subject: 'cat', adjs: [], verb: 'sover', prep: null, place: null, world: null }

export const noun = (id: string, lang: Lang = 'sv') => nounIn(id, lang)
export const isEtt = (id: string) => (STICKER_MAP[id]?.indef ?? '').startsWith('ett ')

/* The surface words – the ids stay the same in every language */
export const adjWord = (id: string, lang: Lang = 'sv') => (lang === 'sv' ? ADJ_MAP[id].word : LEX[lang].adj[id].word)
export const adjShows = (id: string, lang: Lang = 'sv') => (lang === 'sv' ? ADJ_MAP[id].shows : LEX[lang].adj[id].shows)
export const verbWord = (id: string, lang: Lang = 'sv') => (lang === 'sv' ? VERB_MAP[id].word : LEX[lang].verb[id].word)
export const verbInf = (id: string, lang: Lang = 'sv') => (lang === 'sv' ? VERB_MAP[id].inf : LEX[lang].verb[id].inf)
export const prepWord = (id: string, lang: Lang = 'sv') => (lang === 'sv' ? id : LEX[lang].prep[id])
export const worldPhrase = (id: string, lang: Lang = 'sv') => (lang === 'sv' ? WORLD_MAP[id].phrase : LEX[lang].world[id])

/* ------------------------------------------------------------------ */
/*  The sentence                                                        */
/* ------------------------------------------------------------------ */

export type Role = 'article' | 'adj' | 'subject' | 'verb' | 'prep' | 'place' | 'world' | 'end'

export interface Token {
  text: string
  cls: WordClass
  role: Role
  /** id of the adjective, for removal */
  ref?: string
}

const ADJ_ORDER: AdjGroup[] = ['size', 'mood', 'color']

export function sortAdjs(adjs: string[]) {
  return [...adjs].sort((a, b) => ADJ_ORDER.indexOf(ADJ_MAP[a].group) - ADJ_ORDER.indexOf(ADJ_MAP[b].group))
}

/** "Den stora röda draken flyger över slottet i rymden."
 *  Norwegian works the same way ("Den store røde dragen flyr over slottet").
 *  English always has "the" and puts it before the place too ("over the castle"). */
export function tokens(s: WorldState, lang: Lang = 'sv'): Token[] {
  const out: Token[] = []
  if (lang === 'en') out.push({ text: 'the', cls: 'small', role: 'article' })
  // sv/nb need "den/det" before an adjective + definite noun: "den stora katten", "det lille egget".
  else if (s.adjs.length) out.push({ text: isNeuter(s.subject, lang) ? 'det' : 'den', cls: 'small', role: 'article' })
  for (const a of sortAdjs(s.adjs)) out.push({ text: adjWord(a, lang), cls: 'adj', role: 'adj', ref: a })
  out.push({ text: noun(s.subject, lang), cls: 'noun', role: 'subject' })
  out.push({ text: verbWord(s.verb, lang), cls: 'verb', role: 'verb' })
  if (s.prep && s.place) {
    out.push({ text: prepWord(s.prep, lang), cls: 'small', role: 'prep' })
    if (lang === 'en') out.push({ text: 'the', cls: 'small', role: 'article', ref: 'place' })
    out.push({ text: noun(s.place, lang), cls: 'noun', role: 'place' })
  }
  if (s.world) out.push({ text: worldPhrase(s.world, lang), cls: 'phrase', role: 'world' })
  out.push({ text: '.', cls: 'punct', role: 'end' })
  out[0] = { ...out[0], text: out[0].text[0].toUpperCase() + out[0].text.slice(1) }
  return out
}

export function sentence(s: WorldState, lang: Lang = 'sv') {
  return tokens(s, lang)
    .map((t) => t.text)
    .join(' ')
    .replace(/ \./, '.')
}

/* ------------------------------------------------------------------ */
/*  Changing the sentence                                               */
/* ------------------------------------------------------------------ */

export function setSubject(s: WorldState, id: string): WorldState {
  // Picking the thing that is the place swaps them: "Slottet hoppar på katten."
  if (id === s.place) return { ...s, subject: id, place: s.subject }
  return { ...s, subject: id }
}

/** Adjectives: one per group (size, mood, colour). Tapping a chosen one removes it. */
export function toggleAdj(s: WorldState, id: string): WorldState {
  if (s.adjs.includes(id)) return { ...s, adjs: s.adjs.filter((a) => a !== id) }
  const g = ADJ_MAP[id].group
  return { ...s, adjs: [...s.adjs.filter((a) => ADJ_MAP[a].group !== g), id] }
}

export function setPrep(s: WorldState, prep: string): WorldState {
  if (s.prep === prep && s.place) return { ...s, prep: null, place: null }
  const place = s.place ?? PLACES.find((p) => p !== s.subject) ?? 'tree'
  return { ...s, prep, place }
}

export function setPlace(s: WorldState, place: string): WorldState {
  if (place === s.subject) return { ...s, subject: s.place ?? SUBJECTS.find((x) => x !== place)!, place, prep: s.prep ?? 'på' }
  return { ...s, place, prep: s.prep ?? 'på' }
}

export function setWorld(s: WorldState, w: BgId): WorldState {
  return { ...s, world: s.world === w ? null : w }
}

/* ------------------------------------------------------------------ */
/*  Where things go – the picture follows the sentence                  */
/* ------------------------------------------------------------------ */

export interface Placed {
  x: number
  /** feet (bottom centre) */
  y: number
  size: number
}

export interface Layout {
  subject: Placed
  place: Placed | null
  /** draw the subject before the place (it is behind it) */
  behind: boolean
}

const GROUND = 425
const SUBJ = 205
const PLACE = 235

export function adjScale(s: WorldState) {
  return s.adjs.reduce((k, a) => k * (ADJ_MAP[a].scale ?? 1), 1)
}

export function layout(s: WorldState): Layout {
  const lift = VERB_MAP[s.verb].lift ?? 0
  const build = (k: number): Layout => {
    const ss = SUBJ * adjScale(s) * k
    const ps = PLACE * k
    if (!s.place || !s.prep) return { subject: { x: 400, y: GROUND - lift * k, size: ss }, place: null, behind: false }
    const place: Placed = { x: 470, y: GROUND, size: ps }
    let subject: Placed = { x: 470, y: GROUND, size: ss }
    let behind = false
    switch (s.prep) {
      case 'på':
        subject = { x: place.x, y: GROUND - ps * 0.7 - lift * 0.4 * k, size: ss }
        break
      case 'över':
        subject = { x: place.x, y: GROUND - ps * 0.95 - 30 * k - lift * 0.3 * k, size: ss }
        break
      case 'under':
        place.y = GROUND - ss * 0.9 - 26 * k
        subject = { x: place.x, y: GROUND, size: ss }
        break
      case 'bredvid':
        place.x = 530
        subject = { x: place.x - ps * 0.5 - ss * 0.48, y: GROUND - lift * k, size: ss }
        break
      case 'bakom':
        subject = { x: place.x + ps * 0.3, y: GROUND - 34 * k - lift * k, size: ss * 0.92 }
        behind = true
        break
      case 'framför':
        place.y = GROUND - 50 * k
        subject = { x: place.x - ps * 0.18, y: GROUND + 8 * k - lift * k, size: ss }
        break
      case 'i':
        subject = { x: place.x, y: place.y - ps * 0.22, size: ss * 0.55 }
        break
    }
    return { subject, place, behind }
  }
  // Keep everything inside the picture: shrink the whole group if it gets too tall.
  let l = build(1)
  const top = Math.min(l.subject.y - l.subject.size, l.place ? l.place.y - l.place.size : 999)
  if (top < 16) l = build(Math.max(0.45, (GROUND - 16) / (GROUND - top)))
  const left = l.subject.x - l.subject.size / 2
  if (left < 10) l.subject.x += 10 - left
  return l
}

/* ------------------------------------------------------------------ */
/*  What Saga says after a change – the word class, in plain words      */
/* ------------------------------------------------------------------ */

export function explain(before: WorldState, after: WorldState, lang: Lang = 'sv'): string {
  const t = UI[lang]
  const who = theNoun(after.subject, lang)
  const added = after.adjs.find((a) => !before.adjs.includes(a))
  const removed = before.adjs.find((a) => !after.adjs.includes(a))
  if (added) return t.isAdj(adjWord(added, lang), who, adjShows(added, lang))
  if (removed) return t.adjGone(adjWord(removed, lang), who)
  if (after.subject !== before.subject) return t.isNoun(who)
  if (after.verb !== before.verb) return t.isVerb(verbWord(after.verb, lang), who)
  if (after.prep !== before.prep && after.prep) return t.isPrep(prepWord(after.prep, lang), who)
  if (after.place !== before.place && after.place && after.prep) return t.nowAt(who, prepWord(after.prep, lang), theNoun(after.place, lang))
  if (!after.place && before.place) return t.notAt(who, theNoun(before.place, lang))
  if (after.world !== before.world) return after.world ? t.isWorld(worldPhrase(after.world, lang)) : t.backHome
  return t.start.free
}

/* ------------------------------------------------------------------ */
/*  Uppdrag – make the picture happen                                   */
/* ------------------------------------------------------------------ */

export type PartKind = 'subject' | 'adj' | 'verb' | 'prep' | 'place' | 'world'

export interface Mission {
  id: string
  /** what Saga asks for, in natural Swedish */
  text: string
  /** the same mission in Norwegian and English */
  tr: Record<Exclude<Lang, 'sv'>, string>
  goal: Partial<{ subject: string; adjs: string[]; verb: string; prep: string; place: string; world: BgId }>
}

export const MISSIONS: Mission[] = [
  { id: 'm1', text: 'Få katten att hoppa.', tr: { nb: 'Få katten til å hoppe.', en: 'Make the cat jump.' }, goal: { subject: 'cat', verb: 'hoppar' } },
  { id: 'm2', text: 'Få draken att flyga.', tr: { nb: 'Få dragen til å fly.', en: 'Make the dragon fly.' }, goal: { subject: 'dragon', verb: 'flyger' } },
  { id: 'm3', text: 'Gör roboten stor.', tr: { nb: 'Gjør roboten stor.', en: 'Make the robot big.' }, goal: { subject: 'robot', adjs: ['stora'] } },
  { id: 'm4', text: 'Få den lilla musen att dansa.', tr: { nb: 'Få den lille musen til å danse.', en: 'Make the little mouse dance.' }, goal: { subject: 'mouse', adjs: ['lilla'], verb: 'dansar' } },
  { id: 'm5', text: 'Få hunden att sova under trädet.', tr: { nb: 'Få hunden til å sove under treet.', en: 'Make the dog sleep under the tree.' }, goal: { subject: 'dog', verb: 'sover', prep: 'under', place: 'tree' } },
  { id: 'm6', text: 'Få den gröna grodan att hoppa på svampen.', tr: { nb: 'Få den grønne frosken til å hoppe på soppen.', en: 'Make the green frog jump on the mushroom.' }, goal: { subject: 'frog', adjs: ['gröna'], verb: 'hoppar', prep: 'på', place: 'mushroom' } },
  { id: 'm7', text: 'Få raketen att flyga i rymden.', tr: { nb: 'Få raketten til å fly i verdensrommet.', en: 'Make the rocket fly in space.' }, goal: { subject: 'rocket', verb: 'flyger', world: 'space' } },
  { id: 'm8', text: 'Få den glada dinosaurien att sjunga på stranden.', tr: { nb: 'Få den glade dinosauren til å synge på stranden.', en: 'Make the happy dinosaur sing on the beach.' }, goal: { subject: 'dino', adjs: ['glada'], verb: 'sjunger', world: 'beach' } },
  { id: 'm9', text: 'Få enhörningen att snurra över slottet.', tr: { nb: 'Få enhjørningen til å snurre over slottet.', en: 'Make the unicorn spin over the castle.' }, goal: { subject: 'unicorn', verb: 'snurrar', prep: 'över', place: 'castle' } },
  { id: 'm10', text: 'Få den stora rosa kaninen att springa bredvid huset.', tr: { nb: 'Få den store rosa kaninen til å løpe ved siden av huset.', en: 'Make the big pink rabbit run next to the house.' }, goal: { subject: 'rabbit', adjs: ['stora', 'rosa'], verb: 'springer', prep: 'bredvid', place: 'house' } },
]

export interface PartCheck {
  kind: PartKind
  label: string
  ok: boolean
}

export const missionText = (m: Mission, lang: Lang = 'sv') => (lang === 'sv' ? m.text : m.tr[lang])

const partLabels = (lang: Lang): Record<PartKind, string> => {
  const t = UI[lang].tabs
  return { subject: t.vem, adj: t.hur, verb: t.gor, prep: t.var, place: t.place, world: t.varld }
}

/** Which parts of the mission the child already has – shown as ticks, never as a red cross. */
export function checkMission(m: Mission, s: WorldState, lang: Lang = 'sv'): PartCheck[] {
  const PART_LABEL = partLabels(lang)
  const g = m.goal
  const parts: PartCheck[] = []
  if (g.subject) parts.push({ kind: 'subject', label: PART_LABEL.subject, ok: s.subject === g.subject })
  for (const a of g.adjs ?? []) parts.push({ kind: 'adj', label: PART_LABEL.adj, ok: s.adjs.includes(a) })
  if (g.verb) parts.push({ kind: 'verb', label: PART_LABEL.verb, ok: s.verb === g.verb })
  if (g.prep) parts.push({ kind: 'prep', label: PART_LABEL.prep, ok: s.prep === g.prep })
  if (g.place) parts.push({ kind: 'place', label: PART_LABEL.place, ok: s.place === g.place })
  if (g.world) parts.push({ kind: 'world', label: PART_LABEL.world, ok: s.world === g.world })
  return parts
}

export const missionDone = (m: Mission, s: WorldState) => checkMission(m, s).every((p) => p.ok)

/* ------------------------------------------------------------------ */
/*  Bildgåtan – the picture is the question, the sentence the answer    */
/* ------------------------------------------------------------------ */

const pickOne = <T,>(list: readonly T[], rand: () => number) => list[Math.floor(rand() * list.length)]

/** Level 1: who + does what. 2: + how. 3: + where. 4: + which world. */
export function riddleLevel(solved: number) {
  return Math.min(4, 1 + Math.floor(solved / 3))
}

// Pairs that are easy to tell apart in a picture (the mood/colour words are all visible).
const RIDDLE_VERBS = ['sover', 'hoppar', 'dansar', 'flyger', 'snurrar', 'sjunger', 'springer']
const RIDDLE_PREPS = ['på', 'under', 'över', 'bredvid']
const RIDDLE_ADJS = ['stora', 'lilla', 'glada', 'arga', 'magiska', 'röda', 'blå', 'gröna', 'gula', 'rosa']
const RIDDLE_WORLDS: BgId[] = ['space', 'sea', 'forest', 'moon', 'snow', 'beach', 'magic', 'night']

export function makeRiddle(level: number, rand: () => number = Math.random, avoid?: WorldState): WorldState {
  for (let tries = 0; tries < 20; tries++) {
    const subject = pickOne(SUBJECTS, rand)
    const s: WorldState = { subject, adjs: [], verb: pickOne(RIDDLE_VERBS, rand), prep: null, place: null, world: null }
    if (level >= 2) s.adjs = [pickOne(RIDDLE_ADJS, rand)]
    if (level >= 3) {
      s.prep = pickOne(RIDDLE_PREPS, rand)
      s.place = pickOne(
        PLACES.filter((p) => p !== subject),
        rand,
      )
    }
    if (level >= 4) s.world = pickOne(RIDDLE_WORLDS, rand)
    // Never the starting picture, and never the same riddle twice in a row
    if (sameState(s, START) || (avoid && sameState(s, avoid))) continue
    return s
  }
  return { ...START, verb: 'hoppar' }
}

export function sameState(a: WorldState, b: WorldState) {
  return (
    a.subject === b.subject &&
    a.verb === b.verb &&
    a.prep === b.prep &&
    a.place === b.place &&
    a.world === b.world &&
    [...a.adjs].sort().join() === [...b.adjs].sort().join()
  )
}

/** Exact comparison, one tick per word class. Extra words count too – the pictures must match. */
export function riddleChecks(target: WorldState, s: WorldState, lang: Lang = 'sv'): PartCheck[] {
  const PART_LABEL = partLabels(lang)
  const out: PartCheck[] = [
    { kind: 'subject', label: PART_LABEL.subject, ok: s.subject === target.subject },
    { kind: 'verb', label: PART_LABEL.verb, ok: s.verb === target.verb },
  ]
  if (target.adjs.length || s.adjs.length) out.splice(1, 0, { kind: 'adj', label: PART_LABEL.adj, ok: [...s.adjs].sort().join() === [...target.adjs].sort().join() })
  if (target.place || s.place) out.push({ kind: 'prep', label: PART_LABEL.prep, ok: s.prep === target.prep && s.place === target.place })
  if (target.world || s.world) out.push({ kind: 'world', label: PART_LABEL.world, ok: s.world === target.world })
  return out
}

/* ------------------------------------------------------------------ */
/*  Ordfilm → book: the same picture as a book page                     */
/* ------------------------------------------------------------------ */

export function toBookScene(s: WorldState): { bg: BgId; actors: { s: string; x: number; y: number; size: number; rot?: number }[] } {
  const l = layout(s)
  const actor = (id: string, p: Placed) => ({ s: id, x: Math.round(p.x), y: Math.round(p.y - p.size / 2), size: Math.round(p.size), ...(s.verb === 'sover' && id === s.subject ? { rot: -10 } : {}) })
  const subj = actor(s.subject, l.subject)
  const place = l.place && s.place ? actor(s.place, l.place) : null
  return { bg: s.world ?? 'meadow', actors: place ? (l.behind ? [subj, place] : [place, subj]) : [subj] }
}

/* ------------------------------------------------------------------ */
/*  Showing the way – what is missing next, and a question about it     */
/* ------------------------------------------------------------------ */

export type Tab = 'vem' | 'hur' | 'gor' | 'var' | 'varld'

export const TAB_OF: Record<PartKind, Tab> = { subject: 'vem', adj: 'hur', verb: 'gor', prep: 'var', place: 'var', world: 'varld' }

export interface Need {
  kind: PartKind
  /** the word id to tap (adjective id, verb id, sticker id, prep or world id) */
  id: string
  /** true when something is too much and should be tapped away */
  remove?: boolean
}

/** The next thing to fix, in reading order: who → how → does what → where → world.
 *  `exact` (Bildgåtan) also asks the child to take away words that are too many. */
export function nextNeed(goal: Mission['goal'], s: WorldState, exact = false): Need | null {
  if (goal.subject && s.subject !== goal.subject) return { kind: 'subject', id: goal.subject }
  for (const a of goal.adjs ?? []) if (!s.adjs.includes(a)) return { kind: 'adj', id: a }
  if (exact) for (const a of s.adjs) if (!(goal.adjs ?? []).includes(a)) return { kind: 'adj', id: a, remove: true }
  if (goal.verb && s.verb !== goal.verb) return { kind: 'verb', id: goal.verb }
  if (goal.prep && s.prep !== goal.prep) return { kind: 'prep', id: goal.prep }
  if (goal.place && s.place !== goal.place) return { kind: 'place', id: goal.place }
  if (exact && !goal.place && s.place) return { kind: 'prep', id: s.prep ?? 'på', remove: true }
  if (goal.world && s.world !== goal.world) return { kind: 'world', id: goal.world }
  if (exact && !goal.world && s.world) return { kind: 'world', id: s.world, remove: true }
  return null
}

export const goalOf = (t: WorldState): Mission['goal'] => ({
  subject: t.subject,
  adjs: t.adjs,
  verb: t.verb,
  ...(t.prep ? { prep: t.prep } : {}),
  ...(t.place ? { place: t.place } : {}),
  ...(t.world ? { world: t.world } : {}),
})

/** A guiding question – never the answer. */
export function hintQuestion(n: Need, s: WorldState, lang: Lang = 'sv'): string {
  const t = UI[lang]
  const who = theNoun(s.subject, lang)
  if (n.remove) {
    if (n.kind === 'adj') return t.qRemoveAdj(who)
    if (n.kind === 'world') return t.qRemoveWorld
    return t.qRemovePlace(who)
  }
  switch (n.kind) {
    case 'subject':
      return t.qSubject
    case 'adj':
      return t.qAdj
    case 'verb':
      return t.qVerb(who)
    case 'prep':
      return t.qPrep(who)
    case 'place':
      return t.qPlace(who)
    case 'world':
      return t.qWorld
  }
}

/** The single word that changed – Saga says just that word after the first time. */
export function changedWord(before: WorldState, after: WorldState, lang: Lang = 'sv'): { word: string; kind: PartKind } | null {
  const added = after.adjs.find((a) => !before.adjs.includes(a))
  if (added) return { word: adjWord(added, lang), kind: 'adj' }
  if (after.subject !== before.subject) return { word: noun(after.subject, lang), kind: 'subject' }
  if (after.verb !== before.verb) return { word: verbWord(after.verb, lang), kind: 'verb' }
  if (after.prep !== before.prep && after.prep) return { word: `${prepWord(after.prep, lang)} ${after.place ? theNoun(after.place, lang) : ''}`.trim(), kind: 'prep' }
  if (after.place !== before.place && after.place) return { word: noun(after.place, lang), kind: 'place' }
  if (after.world !== before.world && after.world) return { word: worldPhrase(after.world, lang), kind: 'world' }
  return null
}

/* Small pictures on the word blocks so children who do not read yet can play too */
export const VERB_ICON: Record<string, string> = { sover: '💤', hoppar: '🦘', dansar: '💃', flyger: '🦅', springer: '🏃', snurrar: '🌀', simmar: '🏊', sjunger: '🎵' }
export const ADJ_ICON: Record<string, string> = { stora: '🐘', lilla: '🐭', glada: '😊', arga: '😠', magiska: '✨', röda: '🔴', blå: '🔵', gröna: '🟢', gula: '🟡', rosa: '🌸' }
export const WORLD_ICON: Record<string, string> = { space: '🚀', sea: '🌊', forest: '🌲', moon: '🌙', snow: '❄️', jungle: '🌴', beach: '🏖️', city: '🏙️', magic: '🏰', night: '🌃' }

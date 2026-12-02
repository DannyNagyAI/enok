import { load, remove, save, shuffle } from './storage'
import { queueProgress } from './sync'
import { SENTENCES, type SentenceType } from '../data/sentences'
import { WORDS, type WordType } from '../data/words'
import type { SupportLevel } from './settings'

export interface Session {
  kind: 'sentences' | 'words'
  ids: string[]
  index: number
  results: string[]
  level: SupportLevel
  label: string
  startedAt: number
  /** set when the round was started from a stone on Äventyrsstigen */
  stone?: string
}

export function getSession(kind: Session['kind']): Session | null {
  const s = load<Session | null>(`session:${kind}`, null)
  if (!s || s.index >= s.ids.length) return null
  return s
}

export function saveSession(s: Session) {
  save(`session:${s.kind}`, s)
}

export function clearSession(kind: Session['kind']) {
  remove(`session:${kind}`)
}

/** Pick exercises predictably: prefer ones not done recently, keep type order stable. */
export function pickSentences(types: SentenceType[], count: number): string[] {
  const done = new Set(load<string[]>('done:sentences', []))
  const pool = SENTENCES.filter((s) => types.includes(s.type))
  const fresh = pool.filter((s) => !done.has(s.id))
  const src = fresh.length >= count ? fresh : pool
  const picked = shuffle(src).slice(0, count)
  // keep the predictable order of the types list
  picked.sort((a, b) => types.indexOf(a.type) - types.indexOf(b.type))
  return picked.map((s) => s.id)
}

export function pickWords(types: WordType[], count: number): string[] {
  const done = new Set(load<string[]>('done:words', []))
  const pool = WORDS.filter((w) => types.includes(w.type))
  const fresh = pool.filter((w) => !done.has(w.id))
  const src = fresh.length >= count ? fresh : pool
  const picked = shuffle(src).slice(0, count)
  picked.sort((a, b) => types.indexOf(a.type) - types.indexOf(b.type))
  return picked.map((w) => w.id)
}

/** Exercises the child has ever finished on this device (for calm progress dots). */
export function seenIds(kind: 'sentences' | 'words'): Set<string> {
  return new Set(load<string[]>(`seen:${kind}`, []))
}

export function markDone(kind: 'sentences' | 'words', id: string) {
  const seen = load<string[]>(`seen:${kind}`, [])
  if (!seen.includes(id)) save(`seen:${kind}`, [...seen, id])
  queueProgress(kind, id)
  const key = `done:${kind}`
  const list = load<string[]>(key, [])
  if (!list.includes(id)) {
    list.push(id)
    // forget old ones so content cycles
    const pool = kind === 'sentences' ? SENTENCES.length : WORDS.length
    save(key, list.length >= pool ? [id] : list)
  }
}

export interface TeacherPlan {
  sentenceTypes: SentenceType[]
  wordTypes: WordType[]
  level: SupportLevel
  count: 3 | 6
  active: boolean
}

export const DEFAULT_PLAN: TeacherPlan = {
  sentenceTypes: ['build', 'missing', 'punct'],
  wordTypes: ['spell', 'match', 'rhyme'],
  level: 1,
  count: 3,
  active: false,
}

export function getPlan(): TeacherPlan {
  return { ...DEFAULT_PLAN, ...load<Partial<TeacherPlan>>('teacherPlan', {}) }
}

export function savePlan(p: TeacherPlan) {
  save('teacherPlan', p)
}

/* ---------------- Äventyrsstigen ---------------- */

export const stonesDone = (): string[] => load<string[]>('path:done', [])

export function markStone(id: string) {
  const done = stonesDone()
  if (!done.includes(id)) save('path:done', [...done, id])
}

/** Called when a round ends: remembers finished stones. */
export function finishRound(s: Session) {
  if (s.stone) markStone(s.stone)
}

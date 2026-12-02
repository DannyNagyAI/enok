// Teacher-made sentence exercises ("Från din lärare").
// Stored on this device without a server; per class on the server when logged in.
import type { Actor } from '../art/Scene'
import type { BgId } from '../art/backgrounds'
import { STICKER_MAP } from '../art/stickers'
import { SENTENCE_MAP, type SentenceExercise } from '../data/sentences'
import { load, save } from './storage'
import { tokenize, wordClass } from './words'

export interface CustomExercise {
  id: string
  sentence: string
  bg: BgId
  stickers: string[]
  extra: string[]
  createdAt: number
}

const KEY = 'custom:exercises'

export const loadCustom = (): CustomExercise[] => load<CustomExercise[]>(KEY, [])
export const saveCustom = (list: CustomExercise[]) => save(KEY, list)

export function newCustomId() {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789'
  return 'c' + Array.from({ length: 8 }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
}

/** Friendly checks for the teacher. Returns problems in plain Swedish (empty = OK). */
export function checkSentence(sentence: string, extra: string[]): string[] {
  const s = sentence.trim()
  const problems: string[] = []
  const toks = tokenize(s)
  const words = toks.filter((t) => wordClass(t) !== 'punct')
  if (words.length < 2) problems.push('Skriv minst två ord.')
  if (words.length > 10) problems.push('Högst tio ord – kortare meningar fungerar bäst.')
  if (s && s[0] !== s[0].toUpperCase()) problems.push('Börja med stor bokstav.')
  if (s && !/[.!?]$/.test(s)) problems.push('Avsluta med punkt, frågetecken eller utropstecken.')
  if (words.some((w) => w.length > 20)) problems.push('Något ord är väldigt långt.')
  if (extra.length > 4) problems.push('Högst fyra lockord.')
  if (extra.some((e) => e.includes(' '))) problems.push('Lockord ska vara ett ord var.')
  return problems
}

const SPOTS: [number, number, number][] = [
  [260, 340, 200],
  [540, 340, 180],
  [400, 170, 140],
]

/** Turns a teacher's exercise into a normal build exercise the Sentence Builder understands. */
export function toExercise(c: CustomExercise): SentenceExercise {
  const actors: Actor[] = c.stickers.slice(0, 3).map((s, i) => ({
    s,
    x: c.stickers.length === 1 ? 400 : SPOTS[i][0],
    y: c.stickers.length === 1 ? 330 : SPOTS[i][1],
    size: c.stickers.length === 1 ? 240 : SPOTS[i][2],
    anim: STICKER_MAP[s]?.cat === 'figurer' ? 'hop' : 'wiggle',
    delay: i * 0.15,
  }))
  return {
    id: c.id,
    type: 'build',
    prompt: 'Bygg meningen!',
    scene: { bg: c.bg, actors },
    answers: [c.sentence.trim()],
    extra: c.extra,
    // Capitalised words after the first are names (Kalle, Lund) – keep their capitals.
    names: tokenize(c.sentence.trim())
      .slice(1)
      .filter((t) => /^[A-ZÅÄÖ]/.test(t)),
  }
}

/** Looks up built-in and teacher-made exercises. */
export function getSentenceExercise(id: string): SentenceExercise | undefined {
  if (SENTENCE_MAP[id]) return SENTENCE_MAP[id]
  const c = loadCustom().find((x) => x.id === id)
  return c ? toExercise(c) : undefined
}

/* Lärlogg – how the writing grows, measured on this device only.
   No names, no free text leaves the device. Each finished sentence or Ordmagi task adds
   one small row: how many words, how much support, how many hints and tries.
   The teacher sees the trend; a researcher can get an anonymous CSV export. */
import { load, save } from './storage'

export type Activity = 'sentence' | 'ordmagi-mission' | 'ordmagi-riddle'

export interface Entry {
  /** time (ms) */
  t: number
  a: Activity
  /** words in the finished sentence (punctuation not counted) */
  words: number
  /** support level 1–4 (Meningar) or riddle level 1–4 (Bildgåtan) */
  level?: number
  hints: number
  tries: number
  /** the sentence itself – shown to the teacher on this device, never exported */
  text?: string
}

const KEY = 'metrics:log'
const MAX = 3000

export const countWords = (s: string) => s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length

export function logEntry(e: Omit<Entry, 't'> & { t?: number }) {
  const log = load<Entry[]>(KEY, [])
  log.push({ ...e, t: e.t ?? Date.now() })
  save(KEY, log.slice(-MAX))
}

export const entries = () => load<Entry[]>(KEY, [])

export function clearLog() {
  save(KEY, [])
}

/** ISO week, e.g. "2026-W49" */
export function isoWeek(t: number) {
  const d = new Date(t)
  const day = (d.getUTCDay() + 6) % 7
  d.setUTCDate(d.getUTCDate() - day + 3)
  const firstThursday = new Date(Date.UTC(d.getUTCFullYear(), 0, 4))
  const week = 1 + Math.round(((d.getTime() - firstThursday.getTime()) / 86400000 - 3 + ((firstThursday.getUTCDay() + 6) % 7)) / 7)
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}`
}

export interface WeekRow {
  week: string
  n: number
  /** average words per sentence (Meningar) */
  words: number | null
  /** share of tasks solved without a hint, 0–1 */
  noHint: number
  /** average support level in Meningar (1 = most support, 4 = writes alone) */
  level: number | null
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null)

export function weekly(log: Entry[] = entries()): WeekRow[] {
  const by = new Map<string, Entry[]>()
  for (const e of log) {
    const w = isoWeek(e.t)
    by.set(w, [...(by.get(w) ?? []), e])
  }
  return [...by.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([week, es]) => {
      const sent = es.filter((e) => e.a === 'sentence')
      return {
        week,
        n: es.length,
        words: avg(sent.map((e) => e.words)),
        noHint: es.filter((e) => e.hints === 0).length / es.length,
        level: avg(sent.map((e) => e.level ?? 1)),
      }
    })
}

/** First sentence and the longest one since – "then and now", for the child and the parents. */
export function thenAndNow(log: Entry[] = entries()) {
  const sent = log.filter((e) => e.a === 'sentence' && e.text)
  if (sent.length < 2) return null
  const first = sent[0]
  const later = sent.slice(1)
  const best = later.reduce((b, e) => (e.words > b.words || (e.words === b.words && (e.level ?? 1) > (b.level ?? 1)) ? e : b), later[0])
  return { first, best }
}

/** A random code for this device – lets a researcher follow one child over time without knowing who it is. */
function deviceCode() {
  let c = load<string>('metrics:code', '')
  if (!c) {
    c = Math.random().toString(36).slice(2, 8).toUpperCase()
    save('metrics:code', c)
  }
  return c
}

/** Anonymous CSV: no names, no sentences – only numbers per task. */
export function exportCsv(log: Entry[] = entries()) {
  const code = deviceCode()
  const rows = log.map((e) => [code, isoWeek(e.t), e.a, e.words, e.level ?? '', e.hints, e.tries].join(','))
  return ['kod,vecka,aktivitet,ord,niva,ledtradar,forsok', ...rows].join('\n') + '\n'
}

// Offline-first sync for logged-in students.
// Every change is written locally first, then queued for the server. If the network is
// down the queue survives (in the student's own storage scope) and is retried later.
import { api, ApiError } from './api'
import { getBook, type Book } from './books'
import { load, save } from './storage'

type Op = { t: 'book'; id: string } | { t: 'del'; id: string } | { t: 'prog'; kind: 'sentences' | 'words'; ex: string }

let active = false
let flushing = false

export function setSyncActive(on: boolean) {
  active = on
  if (on) void flush()
}

function enqueue(op: Op) {
  if (!active) return
  const q = load<Op[]>('sync:pending', []).filter((o) => !(op.t !== 'prog' && o.t !== 'prog' && o.id === op.id))
  q.push(op)
  save('sync:pending', q)
  void flush()
}

export const queueBook = (b: Book) => enqueue({ t: 'book', id: b.id })
export const queueDeleteBook = (id: string) => enqueue({ t: 'del', id })
export const queueProgress = (kind: 'sentences' | 'words', ex: string) => enqueue({ t: 'prog', kind, ex })

export async function flush() {
  if (!active || flushing) return
  flushing = true
  try {
    let q = load<Op[]>('sync:pending', [])
    while (q.length) {
      const op = q[0]
      try {
        if (op.t === 'book') {
          const b = getBook(op.id)
          if (b) await api.putBook(b)
        } else if (op.t === 'del') await api.deleteBook(op.id)
        else await api.addProgress(op.kind, op.ex)
      } catch (e) {
        // Network trouble, rate limit or logged out: keep the op and try later.
        if (!(e instanceof ApiError) || e.status === 401 || e.status === 429 || e.status >= 500) break
        // Rejected as invalid (4xx): drop it so the queue can't get stuck.
      }
      q = load<Op[]>('sync:pending', []).slice(1)
      save('sync:pending', q)
    }
  } finally {
    flushing = false
  }
}

/** On login: the server is the source of truth, but keep local edits that haven't synced yet. */
export async function pullStudentData() {
  const pending = new Set(load<Op[]>('sync:pending', []).flatMap((o) => (o.t === 'book' ? [o.id] : [])))
  const [{ books }, { progress }, { exercises }] = await Promise.all([api.books(), api.progress(), api.myExercises()])
  save('custom:exercises', exercises)
  const local = load<Book[]>('books', []).filter((b) => pending.has(b.id))
  const merged = [...books.filter((b) => !pending.has(b.id)), ...local]
  save('books', merged)
  for (const kind of ['sentences', 'words'] as const) {
    const ids = progress.filter((p) => p.kind === kind).map((p) => p.exercise_id)
    save(`seen:${kind}`, Array.from(new Set([...load<string[]>(`seen:${kind}`, []), ...ids])))
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => void flush())
  setInterval(() => void flush(), 30_000)
}

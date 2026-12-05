// Thin client for the Storyblocks API. The app works fully without it (offline/demo);
// when a server answers, students and teachers can log in and data syncs.
import type { Book } from './books'
import type { CustomExercise } from './custom'

export type Me =
  | { role: 'teacher'; id: string; name: string }
  | { role: 'student'; id: string; name: string; avatar: string; classId: string }

export class ApiError extends Error {
  status: number
  code: string
  retryAfter?: number
  constructor(status: number, code: string, retryAfter?: number) {
    super(code)
    this.status = status
    this.code = code
    this.retryAfter = retryAfter
  }
}

async function call<T>(method: string, path: string, body?: unknown, timeoutMs = 8000): Promise<T> {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json', 'x-storyblocks': '1' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: ctrl.signal,
    })
    const json = res.headers.get('content-type')?.includes('json') ? await res.json() : {}
    if (!res.ok) throw new ApiError(res.status, json.error ?? 'error', json.retryAfter)
    return json as T
  } finally {
    clearTimeout(t)
  }
}

export const api = {
  health: () => call<{ ok: boolean; signup: boolean }>('GET', '/health', undefined, 2500),
  me: () => call<{ me: Me | null }>('GET', '/me'),
  logout: () => call('POST', '/logout'),
  teacherSignup: (b: { email: string; password: string; name: string }) => call('POST', '/teacher/signup', b),
  teacherLogin: (b: { email: string; password: string }) => call('POST', '/teacher/login', b),
  classes: () => call<{ classes: ClassRow[] }>('GET', '/classes'),
  createClass: (name: string) => call<{ class: ClassRow }>('POST', '/classes', { name }),
  deleteClass: (id: string) => call('DELETE', `/classes/${id}`),
  students: (classId: string) => call<{ students: StudentRow[] }>('GET', `/classes/${classId}/students`),
  addStudent: (classId: string, b: { nickname: string; avatar: string }) =>
    call<{ student: StudentRow; pin: string[] }>('POST', `/classes/${classId}/students`, b),
  resetPin: (id: string) => call<{ pin: string[] }>('POST', `/students/${id}/reset-pin`),
  exportStudent: (id: string) => call<unknown>('GET', `/students/${id}/export`),
  deleteStudent: (id: string) => call('DELETE', `/students/${id}`),
  classLogin: (code: string) => call<{ className: string; students: { nickname: string; avatar: string }[] }>('GET', `/class-login/${encodeURIComponent(code)}`),
  studentLogin: (b: { code: string; avatar: string; pin: string[] }) => call('POST', '/student/login', b),
  books: () => call<{ books: Book[] }>('GET', '/books'),
  putBook: (b: Book) => call('PUT', `/books/${encodeURIComponent(b.id)}`, b),
  deleteBook: (id: string) => call('DELETE', `/books/${encodeURIComponent(id)}`),
  classExercises: (classId: string) => call<{ exercises: CustomExercise[] }>('GET', `/classes/${classId}/exercises`),
  saveClassExercise: (classId: string, e: CustomExercise) => call('PUT', `/classes/${classId}/exercises/${e.id}`, e),
  deleteClassExercise: (classId: string, id: string) => call('DELETE', `/classes/${classId}/exercises/${id}`),
  myExercises: () => call<{ exercises: CustomExercise[] }>('GET', '/my-exercises'),
  progress: () => call<{ progress: { kind: 'sentences' | 'words'; exercise_id: string }[] }>('GET', '/progress'),
  addProgress: (kind: 'sentences' | 'words', exerciseId: string) => call('POST', '/progress', { kind, exerciseId }),
}

export interface ClassRow {
  id: string
  name: string
  code: string
  students: number
}
export interface StudentRow {
  id: string
  nickname: string
  avatar: string
  sentences?: number
  words?: number
  books?: number
  last_active?: string | null
}

export const PIN_PICTURES = ['sun', 'moon', 'star', 'tree', 'flower', 'apple', 'ball', 'car', 'boat']
export const AVATARS = [
  'fox', 'dino', 'cat', 'dog', 'rabbit', 'mouse', 'bird', 'fish', 'whale', 'frog', 'robot', 'alien',
  'astronaut', 'unicorn', 'dragon', 'snowman', 'rocket', 'star', 'sun', 'moon', 'flower', 'mushroom',
  'apple', 'strawberry', 'icecream', 'cake', 'car', 'boat', 'ball', 'crown',
]

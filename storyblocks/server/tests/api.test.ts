// Security & authorisation tests. Run with: npm run test:server
// Uses a separate database (TEST_DATABASE_URL) that is wiped on every run.
import { after, before, describe, it } from 'node:test'
import assert from 'node:assert/strict'

process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? 'postgres://storyblocks:storyblocks-local-dev@localhost:5432/storyblocks_test'
process.env.NODE_ENV = 'test'
process.env.ALLOW_TEACHER_SIGNUP = 'true'

const { pool, migrate } = await import('../db.ts')
const { createApp } = await import('../app.ts')
const { resetAllLimits } = await import('../security.ts')

const app = createApp()

/** A tiny browser: keeps its own session cookie. */
function client(origin?: string) {
  let cookie = ''
  return {
    async call(method: string, path: string, body?: unknown, opts: { noCsrf?: boolean } = {}) {
      const headers: Record<string, string> = { 'content-type': 'application/json', host: 'localhost' }
      if (!opts.noCsrf) headers['x-storyblocks'] = '1'
      if (origin) headers.origin = origin
      if (cookie) headers.cookie = cookie
      const res = await app.request(`/api${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
      const set = res.headers.get('set-cookie')
      if (set) cookie = set.split(';')[0]
      const json = res.headers.get('content-type')?.includes('json') ? await res.json() : null
      return { status: res.status, json: json as Record<string, any>, headers: res.headers }
    },
    get cookie() {
      return cookie
    },
  }
}

const book = (id: string, title = 'Min saga') => ({
  id,
  title,
  author: '',
  theme: 'space',
  cover: { color: '#2a64d0', sticker: 'rocket', pattern: 'stars' },
  pages: [{ scene: { bg: 'moon', actors: [{ s: 'rocket', x: 400, y: 300, size: 170, key: 'k1' }] }, text: 'Raketen flyger.' }],
  createdAt: 1,
  updatedAt: 1,
})

before(async () => {
  await pool.query('drop schema public cascade; create schema public;')
  await migrate()
})
after(async () => {
  await pool.end()
})

describe('HTTP hardening', () => {
  it('sends security headers', async () => {
    const r = await client().call('GET', '/health')
    assert.equal(r.status, 200)
    assert.match(r.headers.get('content-security-policy') ?? '', /frame-ancestors 'none'/)
    assert.equal(r.headers.get('x-content-type-options'), 'nosniff')
    assert.equal(r.headers.get('cache-control'), 'no-store')
  })

  it('rejects state-changing requests without the CSRF header', async () => {
    const r = await client().call('POST', '/teacher/login', { email: 'a@b.se', password: 'x' }, { noCsrf: true })
    assert.equal(r.status, 403)
  })

  it('rejects requests from a foreign origin', async () => {
    const r = await client('https://evil.example').call('POST', '/teacher/login', { email: 'a@b.se', password: 'x' })
    assert.equal(r.status, 403)
  })

  it('rejects oversized bodies', async () => {
    const r = await client().call('POST', '/teacher/login', { email: 'a@b.se', password: 'x'.repeat(300_000) })
    assert.equal(r.status, 413)
  })
})

describe('teachers', () => {
  const a = client()
  const b = client()
  let classA = ''

  it('signs up and stays logged in with an httpOnly cookie', async () => {
    const r = await a.call('POST', '/teacher/signup', { email: 'anna@skola.se', password: 'langt-losenord-1', name: 'Anna' })
    assert.equal(r.status, 201)
    assert.match(r.headers.get('set-cookie') ?? '', /HttpOnly/i)
    assert.match(r.headers.get('set-cookie') ?? '', /SameSite=Lax/i)
    const me = await a.call('GET', '/me')
    assert.equal(me.json.me.role, 'teacher')
  })

  it('stores only a hash of the session token and of the password', async () => {
    const token = a.cookie.split('=')[1]
    const s = await pool.query('select token_hash from sessions')
    assert.ok(s.rows.every((r) => r.token_hash !== token))
    const t = await pool.query('select password_hash from teachers')
    assert.match(t.rows[0].password_hash, /^scrypt\$/)
  })

  it('refuses short passwords and duplicate emails', async () => {
    assert.equal((await client().call('POST', '/teacher/signup', { email: 'x@skola.se', password: 'kort', name: 'X' })).status, 400)
    assert.equal((await client().call('POST', '/teacher/signup', { email: 'ANNA@skola.se', password: 'langt-losenord-2', name: 'A2' })).status, 409)
  })

  it('locks the account after repeated wrong passwords', async () => {
    resetAllLimits()
    const c = client()
    for (let i = 0; i < 5; i++) assert.equal((await c.call('POST', '/teacher/login', { email: 'anna@skola.se', password: 'fel' })).status, 401)
    assert.equal((await c.call('POST', '/teacher/login', { email: 'anna@skola.se', password: 'langt-losenord-1' })).status, 429)
    resetAllLimits()
  })

  it('creates a class with a 6-character code', async () => {
    const r = await a.call('POST', '/classes', { name: '2B' })
    assert.equal(r.status, 201)
    assert.match(r.json.class.code, /^[A-Z0-9]{6}$/)
    classA = r.json.class.id
  })

  it("does not let another teacher see or change someone else's class", async () => {
    await b.call('POST', '/teacher/signup', { email: 'bo@skola.se', password: 'langt-losenord-3', name: 'Bo' })
    assert.equal((await b.call('GET', `/classes/${classA}/students`)).status, 404)
    assert.equal((await b.call('POST', `/classes/${classA}/students`, { nickname: 'X', avatar: 'cat' })).status, 404)
    assert.equal((await b.call('DELETE', `/classes/${classA}`)).status, 404)
    assert.deepEqual((await b.call('GET', '/classes')).json.classes, [])
  })

  it('requires login for teacher endpoints', async () => {
    assert.equal((await client().call('GET', '/classes')).status, 401)
  })

  it('rejects malformed ids without touching the database', async () => {
    assert.equal((await a.call('GET', "/classes/1' or '1'='1/students")).status, 404)
  })
})

describe('students', () => {
  const teacher = client()
  const other = client()
  const s1 = client()
  const s2 = client()
  let code = ''
  let pin1: string[] = []
  let pin2: string[] = []
  let student1 = ''

  before(async () => {
    resetAllLimits()
    await teacher.call('POST', '/teacher/signup', { email: 'cia@skola.se', password: 'langt-losenord-4', name: 'Cia' })
    const cl = await teacher.call('POST', '/classes', { name: '1A' })
    code = cl.json.class.code
    const a = await teacher.call('POST', `/classes/${cl.json.class.id}/students`, { nickname: 'Alva', avatar: 'fox' })
    const b = await teacher.call('POST', `/classes/${cl.json.class.id}/students`, { nickname: 'Omar', avatar: 'robot' })
    pin1 = a.json.pin
    pin2 = b.json.pin
    student1 = a.json.student.id
    await other.call('POST', '/teacher/signup', { email: 'dan@skola.se', password: 'langt-losenord-5', name: 'Dan' })
  })

  it('gives each student a one-time picture PIN and never returns its hash', async () => {
    assert.equal(pin1.length, 4)
    const list = await teacher.call('GET', `/classes/${(await teacher.call('GET', '/classes')).json.classes[0].id}/students`)
    assert.ok(!JSON.stringify(list.json).includes('scrypt'))
  })

  it('refuses a second student with the same avatar in the class', async () => {
    const id = (await teacher.call('GET', '/classes')).json.classes[0].id
    assert.equal((await teacher.call('POST', `/classes/${id}/students`, { nickname: 'Ny', avatar: 'fox' })).status, 409)
  })

  it('logs in with class code + avatar + picture PIN', async () => {
    const wrong = pin1.map((p) => (p === 'sun' ? 'moon' : 'sun'))
    assert.equal((await s1.call('POST', '/student/login', { code, avatar: 'fox', pin: wrong })).status, 401)
    assert.equal((await s1.call('POST', '/student/login', { code: code.toLowerCase(), avatar: 'fox', pin: pin1 })).status, 200)
    assert.equal((await s1.call('GET', '/me')).json.me.role, 'student')
    assert.equal((await s2.call('POST', '/student/login', { code, avatar: 'robot', pin: pin2 })).status, 200)
  })

  it('locks a student account after 5 wrong PINs', async () => {
    const c = client()
    const wrong = ['sun', 'sun', 'sun', 'sun'].join() === pin2.join() ? ['moon', 'moon', 'moon', 'moon'] : ['sun', 'sun', 'sun', 'sun']
    for (let i = 0; i < 5; i++) await c.call('POST', '/student/login', { code, avatar: 'robot', pin: wrong })
    assert.equal((await c.call('POST', '/student/login', { code, avatar: 'robot', pin: pin2 })).status, 429)
    resetAllLimits()
  })

  it('saves books only for the logged-in student', async () => {
    assert.equal((await s1.call('PUT', '/books/b1', book('b1', 'Alvas bok'))).status, 200)
    const mine = await s1.call('GET', '/books')
    assert.equal(mine.json.books.length, 1)
    const theirs = await s2.call('GET', '/books')
    assert.equal(theirs.json.books.length, 0, "student 2 must not see student 1's book")
    // Same book id from another student creates *their own* book, never overwrites.
    await s2.call('PUT', '/books/b1', book('b1', 'Omars bok'))
    assert.equal((await s1.call('GET', '/books')).json.books[0].title, 'Alvas bok')
    // Deleting is scoped too.
    await s2.call('DELETE', '/books/b1')
    assert.equal((await s1.call('GET', '/books')).json.books.length, 1)
  })

  it('validates book content', async () => {
    const evil = { ...book('b2'), cover: { color: 'red;background:url(x)', sticker: 'rocket', pattern: 'stars' } }
    assert.equal((await s1.call('PUT', '/books/b2', evil)).status, 400)
    const tooLong = { ...book('b3'), pages: Array.from({ length: 13 }, () => book('x').pages[0]) }
    assert.equal((await s1.call('PUT', '/books/b3', tooLong)).status, 400)
    assert.equal((await s1.call('PUT', '/books/other-id', book('b4'))).status, 400)
  })

  it('separates student and teacher endpoints', async () => {
    assert.equal((await s1.call('GET', '/classes')).status, 401)
    assert.equal((await teacher.call('GET', '/books')).status, 401)
    assert.equal((await client().call('GET', '/books')).status, 401)
  })

  it('records progress and shows it to the teacher', async () => {
    assert.equal((await s1.call('POST', '/progress', { kind: 'sentences', exerciseId: 'b1' })).status, 201)
    assert.equal((await s1.call('POST', '/progress', { kind: 'sentences', exerciseId: '<script>' })).status, 400)
    const id = (await teacher.call('GET', '/classes')).json.classes[0].id
    const list = await teacher.call('GET', `/classes/${id}/students`)
    const alva = list.json.students.find((s: { nickname: string }) => s.nickname === 'Alva')
    assert.equal(alva.sentences, 1)
    assert.equal(alva.books, 1)
  })

  it("does not let another teacher export or delete someone else's student", async () => {
    assert.equal((await other.call('GET', `/students/${student1}/export`)).status, 404)
    assert.equal((await other.call('DELETE', `/students/${student1}`)).status, 404)
    assert.equal((await other.call('POST', `/students/${student1}/reset-pin`)).status, 404)
  })

  it('exports and then fully deletes a student (GDPR)', async () => {
    const ex = await teacher.call('GET', `/students/${student1}/export`)
    assert.equal(ex.status, 200)
    assert.equal(ex.json.books.length, 1)
    assert.equal((await teacher.call('DELETE', `/students/${student1}`)).status, 200)
    const left = await pool.query('select (select count(*) from books where student_id = $1)::int b, (select count(*) from progress where student_id = $1)::int p, (select count(*) from sessions where student_id = $1)::int s', [student1])
    assert.deepEqual(left.rows[0], { b: 0, p: 0, s: 0 })
    assert.equal((await s1.call('GET', '/me')).json.me, null, 'the deleted student is logged out')
  })

  it('logs out by deleting the session server-side', async () => {
    await s2.call('POST', '/logout')
    assert.equal((await s2.call('GET', '/me')).json.me, null)
  })

  it('keeps an audit log without any content', async () => {
    const r = await pool.query('select action from audit_log')
    const actions = r.rows.map((x) => x.action)
    assert.ok(actions.includes('student.delete') && actions.includes('student.export'))
    const all = JSON.stringify((await pool.query('select * from audit_log')).rows)
    assert.ok(!all.includes('Alvas bok'))
  })
})

describe('pilot sign-ups', () => {
  const ok = { name: 'Anna Andersson', email: 'anna@skola.se', school: 'Ekskolan', municipality: 'Lund', role: 'specialpedagog', grade: '2', message: 'Vi vill gärna vara med!', consent: true }

  it('stores a valid sign-up', async () => {
    resetAllLimits()
    assert.equal((await client().call('POST', '/pilot', ok)).status, 201)
    const r = await pool.query('select school, consent_at from pilot_signups')
    assert.equal(r.rows[0].school, 'Ekskolan')
    assert.ok(r.rows[0].consent_at)
  })

  it('requires consent and valid fields', async () => {
    assert.equal((await client().call('POST', '/pilot', { ...ok, consent: false })).status, 400)
    assert.equal((await client().call('POST', '/pilot', { ...ok, email: 'inte-en-epost' })).status, 400)
    assert.equal((await client().call('POST', '/pilot', { ...ok, role: 'hacker' })).status, 400)
  })

  it('rejects bots that fill the hidden field', async () => {
    assert.equal((await client().call('POST', '/pilot', { ...ok, website: 'http://spam' })).status, 400)
  })

  it('limits sign-ups per visitor', async () => {
    resetAllLimits()
    for (let i = 0; i < 5; i++) await client().call('POST', '/pilot', ok)
    assert.equal((await client().call('POST', '/pilot', ok)).status, 429)
    resetAllLimits()
  })
})

describe('teacher-made exercises', () => {
  const t1 = client()
  const t2 = client()
  const kid = client()
  const kidOther = client()
  let classA = ''
  let classB = ''
  const ex = { id: 'cabc12345', sentence: 'Kalle har en röd cykel.', bg: 'city', stickers: ['boy'], extra: ['blå'], createdAt: 1 }

  before(async () => {
    resetAllLimits()
    await t1.call('POST', '/teacher/signup', { email: 'eva@skola.se', password: 'langt-losenord-6', name: 'Eva' })
    await t2.call('POST', '/teacher/signup', { email: 'fia@skola.se', password: 'langt-losenord-7', name: 'Fia' })
    const a = await t1.call('POST', '/classes', { name: '3A' })
    const b = await t2.call('POST', '/classes', { name: '3B' })
    classA = a.json.class.id
    classB = b.json.class.id
    const s1 = await t1.call('POST', `/classes/${classA}/students`, { nickname: 'Kim', avatar: 'cat' })
    const s2 = await t2.call('POST', `/classes/${classB}/students`, { nickname: 'Lo', avatar: 'cat' })
    await kid.call('POST', '/student/login', { code: a.json.class.code, avatar: 'cat', pin: s1.json.pin })
    await kidOther.call('POST', '/student/login', { code: b.json.class.code, avatar: 'cat', pin: s2.json.pin })
  })

  it('lets a teacher save exercises for their own class only', async () => {
    assert.equal((await t1.call('PUT', `/classes/${classA}/exercises/${ex.id}`, ex)).status, 200)
    assert.equal((await t2.call('PUT', `/classes/${classA}/exercises/${ex.id}`, ex)).status, 404)
    assert.equal((await t2.call('GET', `/classes/${classA}/exercises`)).status, 404)
    assert.equal((await t2.call('DELETE', `/classes/${classA}/exercises/${ex.id}`)).status, 404)
  })

  it('validates exercises', async () => {
    assert.equal((await t1.call('PUT', `/classes/${classA}/exercises/cbad`, { ...ex, id: 'cbad' })).status, 400)
    assert.equal((await t1.call('PUT', `/classes/${classA}/exercises/${ex.id}`, { ...ex, extra: ['a', 'b', 'c', 'd', 'e'] })).status, 400)
  })

  it('shows exercises only to students in that class', async () => {
    assert.equal((await kid.call('GET', '/my-exercises')).json.exercises.length, 1)
    assert.equal((await kidOther.call('GET', '/my-exercises')).json.exercises.length, 0)
    assert.equal((await t1.call('GET', '/my-exercises')).status, 401)
  })

  it('deletes with the class', async () => {
    await t1.call('DELETE', `/classes/${classA}`)
    const r = await pool.query('select count(*)::int n from class_exercises')
    assert.equal(r.rows[0].n, 0)
  })
})

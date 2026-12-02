import { Hono, type Context } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { z } from 'zod'
import { config } from './config.ts'
import { q } from './db.ts'
import {
  AVATARS,
  PIN_PICTURES,
  clearHits,
  csrf,
  dummyHash,
  hashSecret,
  hit,
  newClassCode,
  newPin,
  newToken,
  securityHeaders,
  sha256,
  verifySecret,
} from './security.ts'

type Me = { role: 'teacher'; id: string; name: string } | { role: 'student'; id: string; name: string; avatar: string; classId: string }
type Env = { Variables: { me: Me | null } }

const COOKIE = config.cookieSecure ? '__Host-sb_session' : 'sb_session'
const MINUTE = 60_000

/* ------------------------------------------------------------------ */
/*  Validation schemas – every input is checked before it is used       */
/* ------------------------------------------------------------------ */

const id = z.string().regex(/^[a-zA-Z0-9_-]{1,40}$/)
const uuid = z.uuid()
const sticker = z.string().regex(/^[a-z]{2,20}$/)
const shortText = (max: number) => z.string().trim().max(max)

const TeacherSignup = z.object({ email: z.email().max(200), password: z.string().min(10).max(200), name: shortText(60).min(1) })
const TeacherLogin = z.object({ email: z.email().max(200), password: z.string().min(1).max(200) })
const ClassIn = z.object({ name: shortText(60).min(1) })
const StudentIn = z.object({ nickname: shortText(30).min(1), avatar: z.enum(AVATARS) })
const StudentLogin = z.object({ code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{6}$/), avatar: z.enum(AVATARS), pin: z.array(z.enum(PIN_PICTURES)).length(4) })

const Actor = z.object({
  s: sticker,
  x: z.number().min(-200).max(1000),
  y: z.number().min(-200).max(700),
  size: z.number().min(10).max(600),
  rot: z.number().min(-3600).max(3600).optional(),
  flip: z.boolean().optional(),
  key: z.string().max(40).optional(),
  anim: z.string().max(20).optional(),
})
const Book = z.object({
  id,
  title: shortText(60),
  author: shortText(40),
  theme: z.string().max(20),
  cover: z.object({ color: z.string().regex(/^#[0-9a-fA-F]{6}$/), sticker, pattern: z.enum(['dots', 'stars', 'stripes', 'none']) }),
  pages: z
    .array(
      z.object({
        scene: z.object({ bg: z.string().regex(/^[a-z]{2,20}$/), actors: z.array(Actor).max(40) }),
        text: shortText(400),
        tokens: z.array(z.string().max(40)).max(60).optional(),
        mode: z.enum(['blocks', 'write']).optional(),
      }),
    )
    .min(1)
    .max(12),
  createdAt: z.number(),
  updatedAt: z.number(),
})
const PilotIn = z.object({
  name: shortText(80).min(2),
  email: z.email().max(200),
  school: shortText(120).min(2),
  municipality: shortText(80).min(2),
  role: z.enum(['larare', 'specialpedagog', 'rektor', 'annan']),
  grade: z.enum(['F', '1', '2', '3', 'flera']),
  message: shortText(1000).default(''),
  consent: z.literal(true),
  // Honeypot: real people never fill this hidden field.
  website: z.string().max(0).optional(),
})
const CustomExercise = z.object({
  id: z.string().regex(/^c[a-z0-9]{8}$/),
  sentence: shortText(160).min(3),
  bg: z.string().regex(/^[a-z]{2,20}$/),
  stickers: z.array(sticker).max(3),
  extra: z.array(shortText(20).min(1)).max(4),
  createdAt: z.number(),
})
const ProgressIn = z.object({ kind: z.enum(['sentences', 'words']), exerciseId: z.string().regex(/^[a-z0-9]{1,12}$/) })

async function body<T>(c: Context, schema: z.ZodType<T>): Promise<T | null> {
  try {
    const r = schema.safeParse(await c.req.json())
    return r.success ? r.data : null
  } catch {
    return null
  }
}

const bad = (c: Context) => c.json({ error: 'invalid_input' }, 400)
const audit = (actor: string, action: string, target?: string) => q('insert into audit_log(actor, action, target) values ($1,$2,$3)', [actor, action, target ?? null])

/* ------------------------------------------------------------------ */
/*  Sessions                                                            */
/* ------------------------------------------------------------------ */

async function startSession(c: Context, who: { teacherId?: string; studentId?: string }) {
  const token = newToken()
  const hours = who.teacherId ? config.teacherSessionHours : config.studentSessionHours
  await q('insert into sessions(token_hash, teacher_id, student_id, expires_at) values ($1,$2,$3, now() + make_interval(hours => $4))', [
    sha256(token),
    who.teacherId ?? null,
    who.studentId ?? null,
    hours,
  ])
  setCookie(c, COOKIE, token, { httpOnly: true, secure: config.cookieSecure, sameSite: 'Lax', path: '/', maxAge: hours * 3600 })
}

async function loadMe(token: string | undefined): Promise<Me | null> {
  if (!token || token.length > 100) return null
  const r = await q(
    `select s.teacher_id, s.student_id, t.display_name as t_name, st.nickname, st.avatar, st.class_id
       from sessions s
       left join teachers t on t.id = s.teacher_id
       left join students st on st.id = s.student_id
      where s.token_hash = $1 and s.expires_at > now()`,
    [sha256(token)],
  )
  const row = r.rows[0]
  if (!row) return null
  if (row.teacher_id) return { role: 'teacher', id: row.teacher_id, name: row.t_name }
  return { role: 'student', id: row.student_id, name: row.nickname, avatar: row.avatar, classId: row.class_id }
}

function ipOf(c: Context) {
  // Only trust proxy headers when explicitly told we're behind a proxy.
  if (process.env.TRUST_PROXY === 'true') return c.req.header('x-forwarded-for')?.split(',')[0].trim() || 'unknown'
  return (c.env as { incoming?: { socket?: { remoteAddress?: string } } } | undefined)?.incoming?.socket?.remoteAddress ?? 'local'
}

function tooMany(c: Context, wait: number) {
  c.header('Retry-After', String(wait))
  return c.json({ error: 'too_many_attempts', retryAfter: wait }, 429)
}

/* ------------------------------------------------------------------ */
/*  App                                                                 */
/* ------------------------------------------------------------------ */

export function createApp() {
  const app = new Hono<Env>()

  app.use('*', securityHeaders)

  const api = new Hono<Env>()
  api.use('*', async (c, next) => {
    c.header('Cache-Control', 'no-store')
    await next()
  })
  api.use('*', bodyLimit({ maxSize: 256 * 1024, onError: (c) => c.json({ error: 'too_large' }, 413) }))
  api.use('*', csrf)
  api.use('*', async (c, next) => {
    c.set('me', await loadMe(getCookie(c, COOKIE)))
    await next()
  })

  const teacherOnly = (c: Context<Env>) => {
    const me = c.get('me')
    return me?.role === 'teacher' ? me : null
  }
  const studentOnly = (c: Context<Env>) => {
    const me = c.get('me')
    return me?.role === 'student' ? me : null
  }
  /** A teacher may only touch their own classes – checked in SQL on every request. */
  const ownClass = async (teacherId: string, classId: string) =>
    !!(await q('select 1 from classes where id = $1 and teacher_id = $2', [classId, teacherId])).rowCount
  const ownStudent = async (teacherId: string, studentId: string) =>
    !!(await q('select 1 from students s join classes c on c.id = s.class_id where s.id = $1 and c.teacher_id = $2', [studentId, teacherId])).rowCount

  api.get('/health', (c) => c.json({ ok: true, signup: config.allowTeacherSignup }))

  api.get('/me', (c) => c.json({ me: c.get('me') }))

  api.post('/logout', async (c) => {
    const token = getCookie(c, COOKIE)
    if (token) await q('delete from sessions where token_hash = $1', [sha256(token)])
    deleteCookie(c, COOKIE, { path: '/', secure: config.cookieSecure })
    return c.json({ ok: true })
  })

  /* ---------------- pilot sign-ups (landing page) ---------------- */

  api.post('/pilot', async (c) => {
    const wait = hit(`pilot:${ipOf(c)}`, 5, 60 * MINUTE)
    if (wait) return tooMany(c, wait)
    const b = await body(c, PilotIn)
    if (!b) return bad(c)
    await q(
      'insert into pilot_signups(name, email, school, municipality, role, grade, message, consent_at) values ($1,$2,$3,$4,$5,$6,$7, now())',
      [b.name, b.email, b.school, b.municipality, b.role, b.grade, b.message],
    )
    await audit('public', 'pilot.signup')
    return c.json({ ok: true }, 201)
  })

  /* ---------------- teacher auth ---------------- */

  api.post('/teacher/signup', async (c) => {
    if (!config.allowTeacherSignup) return c.json({ error: 'signup_disabled' }, 403)
    const wait = hit(`signup:${ipOf(c)}`, 10, 60 * MINUTE)
    if (wait) return tooMany(c, wait)
    const b = await body(c, TeacherSignup)
    if (!b) return bad(c)
    const exists = await q('select 1 from teachers where email = $1', [b.email])
    if (exists.rowCount) return c.json({ error: 'email_taken' }, 409)
    const r = await q<{ id: string }>('insert into teachers(email, password_hash, display_name) values ($1,$2,$3) returning id', [
      b.email,
      await hashSecret(b.password),
      b.name,
    ])
    await audit(`teacher:${r.rows[0].id}`, 'signup')
    await startSession(c, { teacherId: r.rows[0].id })
    return c.json({ ok: true }, 201)
  })

  api.post('/teacher/login', async (c) => {
    const b = await body(c, TeacherLogin)
    if (!b) return bad(c)
    const ipWait = hit(`tlogin-ip:${ipOf(c)}`, 20, 15 * MINUTE)
    const acctWait = hit(`tlogin:${b.email.toLowerCase()}`, 5, 15 * MINUTE)
    if (ipWait || acctWait) return tooMany(c, Math.max(ipWait, acctWait))
    const r = await q<{ id: string; password_hash: string }>('select id, password_hash from teachers where email = $1', [b.email])
    const row = r.rows[0]
    const ok = await verifySecret(b.password, row?.password_hash ?? (await dummyHash()))
    if (!row || !ok) return c.json({ error: 'wrong_credentials' }, 401)
    clearHits(`tlogin:${b.email.toLowerCase()}`)
    await startSession(c, { teacherId: row.id })
    await audit(`teacher:${row.id}`, 'login')
    return c.json({ ok: true })
  })

  /* ---------------- classes & students (teacher) ---------------- */

  api.get('/classes', async (c) => {
    const me = teacherOnly(c)
    if (!me) return c.json({ error: 'unauthorized' }, 401)
    const r = await q(
      `select c.id, c.name, c.code, count(s.id)::int as students
         from classes c left join students s on s.class_id = c.id
        where c.teacher_id = $1 group by c.id order by c.created_at`,
      [me.id],
    )
    return c.json({ classes: r.rows })
  })

  api.post('/classes', async (c) => {
    const me = teacherOnly(c)
    if (!me) return c.json({ error: 'unauthorized' }, 401)
    const b = await body(c, ClassIn)
    if (!b) return bad(c)
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        const r = await q('insert into classes(teacher_id, name, code) values ($1,$2,$3) returning id, name, code', [me.id, b.name, newClassCode()])
        await audit(`teacher:${me.id}`, 'class.create', r.rows[0].id)
        return c.json({ class: { ...r.rows[0], students: 0 } }, 201)
      } catch (e) {
        if ((e as { code?: string }).code !== '23505') throw e // retry only on code collision
      }
    }
    return c.json({ error: 'try_again' }, 503)
  })

  api.delete('/classes/:id', async (c) => {
    const me = teacherOnly(c)
    if (!me) return c.json({ error: 'unauthorized' }, 401)
    const classId = uuid.safeParse(c.req.param('id'))
    if (!classId.success || !(await ownClass(me.id, classId.data))) return c.json({ error: 'not_found' }, 404)
    await q('delete from classes where id = $1', [classId.data])
    await audit(`teacher:${me.id}`, 'class.delete', classId.data)
    return c.json({ ok: true })
  })

  api.get('/classes/:id/students', async (c) => {
    const me = teacherOnly(c)
    if (!me) return c.json({ error: 'unauthorized' }, 401)
    const classId = uuid.safeParse(c.req.param('id'))
    if (!classId.success || !(await ownClass(me.id, classId.data))) return c.json({ error: 'not_found' }, 404)
    const r = await q(
      `select s.id, s.nickname, s.avatar,
              (select count(distinct exercise_id)::int from progress p where p.student_id = s.id and p.kind = 'sentences') as sentences,
              (select count(distinct exercise_id)::int from progress p where p.student_id = s.id and p.kind = 'words') as words,
              (select count(*)::int from books b where b.student_id = s.id) as books,
              (select max(created_at) from progress p where p.student_id = s.id) as last_active
         from students s where s.class_id = $1 order by s.created_at`,
      [classId.data],
    )
    return c.json({ students: r.rows })
  })

  api.post('/classes/:id/students', async (c) => {
    const me = teacherOnly(c)
    if (!me) return c.json({ error: 'unauthorized' }, 401)
    const classId = uuid.safeParse(c.req.param('id'))
    if (!classId.success || !(await ownClass(me.id, classId.data))) return c.json({ error: 'not_found' }, 404)
    const b = await body(c, StudentIn)
    if (!b) return bad(c)
    const pin = newPin()
    try {
      const r = await q('insert into students(class_id, nickname, avatar, pin_hash) values ($1,$2,$3,$4) returning id, nickname, avatar', [
        classId.data,
        b.nickname,
        b.avatar,
        await hashSecret(pin.join('-')),
      ])
      await audit(`teacher:${me.id}`, 'student.create', r.rows[0].id)
      // The PIN is shown to the teacher exactly once; only its hash is stored.
      return c.json({ student: r.rows[0], pin }, 201)
    } catch (e) {
      if ((e as { code?: string }).code === '23505') return c.json({ error: 'avatar_taken' }, 409)
      throw e
    }
  })

  api.post('/students/:id/reset-pin', async (c) => {
    const me = teacherOnly(c)
    if (!me) return c.json({ error: 'unauthorized' }, 401)
    const sid = uuid.safeParse(c.req.param('id'))
    if (!sid.success || !(await ownStudent(me.id, sid.data))) return c.json({ error: 'not_found' }, 404)
    const pin = newPin()
    await q('update students set pin_hash = $1 where id = $2', [await hashSecret(pin.join('-')), sid.data])
    await q('delete from sessions where student_id = $1', [sid.data])
    await audit(`teacher:${me.id}`, 'student.reset_pin', sid.data)
    return c.json({ pin })
  })

  api.get('/students/:id/export', async (c) => {
    const me = teacherOnly(c)
    if (!me) return c.json({ error: 'unauthorized' }, 401)
    const sid = uuid.safeParse(c.req.param('id'))
    if (!sid.success || !(await ownStudent(me.id, sid.data))) return c.json({ error: 'not_found' }, 404)
    const [s, b, p] = await Promise.all([
      q('select nickname, avatar, created_at from students where id = $1', [sid.data]),
      q('select data, updated_at from books where student_id = $1', [sid.data]),
      q('select kind, exercise_id, created_at from progress where student_id = $1 order by created_at', [sid.data]),
    ])
    await audit(`teacher:${me.id}`, 'student.export', sid.data)
    return c.json({ exportedAt: new Date().toISOString(), student: s.rows[0], books: b.rows.map((r) => r.data), progress: p.rows })
  })

  api.delete('/students/:id', async (c) => {
    const me = teacherOnly(c)
    if (!me) return c.json({ error: 'unauthorized' }, 401)
    const sid = uuid.safeParse(c.req.param('id'))
    if (!sid.success || !(await ownStudent(me.id, sid.data))) return c.json({ error: 'not_found' }, 404)
    await q('delete from students where id = $1', [sid.data]) // cascades to books, progress, sessions
    await audit(`teacher:${me.id}`, 'student.delete', sid.data)
    return c.json({ ok: true })
  })

  /* ---------------- teacher-made exercises (per class) ---------------- */

  api.get('/classes/:id/exercises', async (c) => {
    const me = teacherOnly(c)
    if (!me) return c.json({ error: 'unauthorized' }, 401)
    const classId = uuid.safeParse(c.req.param('id'))
    if (!classId.success || !(await ownClass(me.id, classId.data))) return c.json({ error: 'not_found' }, 404)
    const r = await q('select data from class_exercises where class_id = $1 order by created_at', [classId.data])
    return c.json({ exercises: r.rows.map((x) => x.data) })
  })

  api.put('/classes/:id/exercises/:eid', async (c) => {
    const me = teacherOnly(c)
    if (!me) return c.json({ error: 'unauthorized' }, 401)
    const classId = uuid.safeParse(c.req.param('id'))
    if (!classId.success || !(await ownClass(me.id, classId.data))) return c.json({ error: 'not_found' }, 404)
    const b = await body(c, CustomExercise)
    if (!b || b.id !== c.req.param('eid')) return bad(c)
    const n = await q<{ n: number }>('select count(*)::int as n from class_exercises where class_id = $1', [classId.data])
    if (n.rows[0].n >= 300) return c.json({ error: 'too_many_exercises' }, 409)
    await q(
      `insert into class_exercises(class_id, id, data) values ($1,$2,$3)
       on conflict (class_id, id) do update set data = excluded.data`,
      [classId.data, b.id, b],
    )
    await audit(`teacher:${me.id}`, 'exercise.save', classId.data)
    return c.json({ ok: true })
  })

  api.delete('/classes/:id/exercises/:eid', async (c) => {
    const me = teacherOnly(c)
    if (!me) return c.json({ error: 'unauthorized' }, 401)
    const classId = uuid.safeParse(c.req.param('id'))
    if (!classId.success || !(await ownClass(me.id, classId.data))) return c.json({ error: 'not_found' }, 404)
    await q('delete from class_exercises where class_id = $1 and id = $2', [classId.data, c.req.param('eid')])
    return c.json({ ok: true })
  })

  /** A student sees the exercises their own teacher made for their class – nothing else. */
  api.get('/my-exercises', async (c) => {
    const me = studentOnly(c)
    if (!me) return c.json({ error: 'unauthorized' }, 401)
    const r = await q('select data from class_exercises where class_id = $1 order by created_at', [me.classId])
    return c.json({ exercises: r.rows.map((x) => x.data) })
  })

  /* ---------------- student login ---------------- */

  /** Shows which avatars exist in a class so a child can find themselves. Knowing the code is required. */
  api.get('/class-login/:code', async (c) => {
    const code = z.string().toUpperCase().regex(/^[A-Z0-9]{6}$/).safeParse(c.req.param('code'))
    if (!code.success) return bad(c)
    const wait = hit(`classcode:${ipOf(c)}`, 30, 10 * MINUTE)
    if (wait) return tooMany(c, wait)
    const cl = await q<{ id: string; name: string }>('select id, name from classes where code = $1', [code.data])
    if (!cl.rowCount) return c.json({ error: 'not_found' }, 404)
    const st = await q('select nickname, avatar from students where class_id = $1 order by nickname', [cl.rows[0].id])
    return c.json({ className: cl.rows[0].name, students: st.rows })
  })

  api.post('/student/login', async (c) => {
    const b = await body(c, StudentLogin)
    if (!b) return bad(c)
    const ipWait = hit(`slogin-ip:${ipOf(c)}`, 60, 10 * MINUTE)
    const acctWait = hit(`slogin:${b.code}:${b.avatar}`, 5, 10 * MINUTE)
    if (ipWait || acctWait) return tooMany(c, Math.max(ipWait, acctWait))
    const r = await q<{ id: string; pin_hash: string }>(
      'select s.id, s.pin_hash from students s join classes c on c.id = s.class_id where c.code = $1 and s.avatar = $2',
      [b.code, b.avatar],
    )
    const row = r.rows[0]
    const ok = await verifySecret(b.pin.join('-'), row?.pin_hash ?? (await dummyHash()))
    if (!row || !ok) return c.json({ error: 'wrong_credentials' }, 401)
    clearHits(`slogin:${b.code}:${b.avatar}`)
    await startSession(c, { studentId: row.id })
    return c.json({ ok: true })
  })

  /* ---------------- student data (always scoped to the logged-in student) ---------------- */

  api.get('/books', async (c) => {
    const me = studentOnly(c)
    if (!me) return c.json({ error: 'unauthorized' }, 401)
    const r = await q('select data from books where student_id = $1 order by updated_at desc', [me.id])
    return c.json({ books: r.rows.map((x) => x.data) })
  })

  api.put('/books/:id', async (c) => {
    const me = studentOnly(c)
    if (!me) return c.json({ error: 'unauthorized' }, 401)
    const b = await body(c, Book)
    if (!b || b.id !== c.req.param('id')) return bad(c)
    const count = await q<{ n: number }>('select count(*)::int as n from books where student_id = $1', [me.id])
    const exists = await q('select 1 from books where student_id = $1 and id = $2', [me.id, b.id])
    if (!exists.rowCount && count.rows[0].n >= 200) return c.json({ error: 'too_many_books' }, 409)
    await q(
      `insert into books(student_id, id, data, updated_at) values ($1,$2,$3, now())
       on conflict (student_id, id) do update set data = excluded.data, updated_at = now()`,
      [me.id, b.id, b],
    )
    return c.json({ ok: true })
  })

  api.delete('/books/:id', async (c) => {
    const me = studentOnly(c)
    if (!me) return c.json({ error: 'unauthorized' }, 401)
    const bid = id.safeParse(c.req.param('id'))
    if (!bid.success) return bad(c)
    await q('delete from books where student_id = $1 and id = $2', [me.id, bid.data])
    return c.json({ ok: true })
  })

  api.get('/progress', async (c) => {
    const me = studentOnly(c)
    if (!me) return c.json({ error: 'unauthorized' }, 401)
    const r = await q('select distinct kind, exercise_id from progress where student_id = $1', [me.id])
    return c.json({ progress: r.rows })
  })

  api.post('/progress', async (c) => {
    const me = studentOnly(c)
    if (!me) return c.json({ error: 'unauthorized' }, 401)
    const b = await body(c, ProgressIn)
    if (!b) return bad(c)
    const wait = hit(`progress:${me.id}`, 120, 10 * MINUTE)
    if (wait) return tooMany(c, wait)
    await q('insert into progress(student_id, kind, exercise_id) values ($1,$2,$3)', [me.id, b.kind, b.exerciseId])
    return c.json({ ok: true }, 201)
  })

  api.notFound((c) => c.json({ error: 'not_found' }, 404))
  api.onError((err, c) => {
    // Log the error, never the request body (it may contain children's text).
    console.error('[api]', c.req.method, c.req.path, err.message)
    return c.json({ error: 'server_error' }, 500)
  })

  app.route('/api', api)
  return app
}

/** Removes expired sessions. Run on an interval by the server. */
export const cleanupSessions = () => q('delete from sessions where expires_at < now()')

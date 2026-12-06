import { useEffect, useState } from 'react'
import { Sticker } from '../art/Scene'
import { STICKER_MAP } from '../art/stickers'
import { Btn, Dialog, Icon } from '../components/ui'
import { api, ApiError, AVATARS, type ClassRow, type StudentRow } from '../lib/api'
import { useAccount } from '../lib/account'
import { SENTENCES } from '../data/sentences'
import { WORDS } from '../data/words'
import { ExerciseEditor } from './ExerciseEditor'
import type { CustomExercise } from '../lib/custom'

const ERR: Record<string, string> = {
  wrong_credentials: 'Fel e-post eller lösenord.',
  email_taken: 'Det finns redan ett konto med den e-posten.',
  invalid_input: 'Kontrollera fälten. Lösenordet måste ha minst 10 tecken.',
  too_many_attempts: 'För många försök. Vänta en stund och försök igen.',
  signup_disabled: 'Nya konton skapas av skolans administratör.',
  avatar_taken: 'Den figuren används redan i klassen.',
}
const errText = (e: unknown) => (e instanceof ApiError ? ERR[e.code] ?? 'Något gick fel. Försök igen.' : 'Kunde inte nå servern.')

const field = 'w-full rounded-xl border border-[#d8dcea] bg-white px-3 py-2.5 text-base outline-none focus:border-[#2b2f4a] focus:ring-2 focus:ring-[#2b2f4a]/20'

export function TeacherAccount() {
  const { server, signup, me, logout, refresh } = useAccount()
  if (!server)
    return (
      <section className="rounded-3xl bg-white p-6 shadow-sm">
        <h2 className="font-display text-2xl font-bold">Lärarkonto och klasser</h2>
        <p className="mt-1 text-ink-soft">
          Appen körs just nu utan server – allt sparas bara på den här datorn. Starta Storyblocks-servern (se README) för att skapa klasser, elevinloggningar och se framsteg.
        </p>
      </section>
    )
  if (me?.role !== 'teacher') return <TeacherAuth signup={signup} onDone={refresh} />
  return <ClassManager name={me.name} onLogout={logout} />
}

function TeacherAuth({ signup, onDone }: { signup: boolean; onDone: () => Promise<void> }) {
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      if (mode === 'login') await api.teacherLogin({ email, password })
      else await api.teacherSignup({ email, password, name })
      setPassword('')
      await onDone()
    } catch (err) {
      setError(errText(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="rounded-3xl bg-white p-6 shadow-sm">
      <h2 className="font-display text-2xl font-bold">Logga in som lärare</h2>
      <p className="mt-1 text-ink-soft">Skapa klasser och elevinloggningar och följ elevernas framsteg.</p>
      {signup && (
        <div className="mt-4 inline-flex rounded-xl bg-[#eef1f7] p-1">
          {(
            [
              ['login', 'Logga in'],
              ['signup', 'Skapa konto'],
            ] as const
          ).map(([k, l]) => (
            <button key={k} onClick={() => setMode(k)} className={`rounded-lg px-4 py-1.5 font-semibold ${mode === k ? 'bg-white shadow' : 'text-ink-soft'}`}>
              {l}
            </button>
          ))}
        </div>
      )}
      <form onSubmit={submit} className="mt-4 grid max-w-md gap-3">
        {mode === 'signup' && (
          <label className="grid gap-1">
            <span className="text-sm font-semibold">Namn</span>
            <input id="t-name" className={field} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required maxLength={60} />
          </label>
        )}
        <label className="grid gap-1">
          <span className="text-sm font-semibold">E-post</span>
          <input id="t-email" type="email" className={field} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required />
        </label>
        <label className="grid gap-1">
          <span className="text-sm font-semibold">Lösenord {mode === 'signup' && <span className="font-normal text-ink-soft">(minst 10 tecken)</span>}</span>
          <input
            id="t-password"
            type="password"
            className={field}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            minLength={mode === 'signup' ? 10 : 1}
            required
          />
        </label>
        {error && (
          <p role="alert" className="rounded-xl bg-[#fff0f0] px-3 py-2 text-[#b3261e]">
            {error}
          </p>
        )}
        <div>
          <Btn tone="green" type="submit" disabled={busy}>
            {mode === 'login' ? 'Logga in' : 'Skapa konto'}
          </Btn>
        </div>
      </form>
    </section>
  )
}

function PinCard({ data, onClose }: { data: { nickname: string; avatar: string; pin: string[]; code: string } | null; onClose: () => void }) {
  return (
    <Dialog open={!!data} onClose={onClose} title="Inloggningskort">
      {data && (
        <div className="flex flex-col items-center gap-4 text-center">
          <p className="text-ink-soft">Visas bara nu. Skriv ut, fota eller skriv av kortet och ge det till eleven.</p>
          <div className="w-full rounded-3xl border-4 border-dashed border-[#c7cde0] bg-white p-5">
            <div className="flex items-center justify-center gap-3">
              <Sticker id={data.avatar} size={64} />
              <span className="font-display text-3xl font-bold">{data.nickname}</span>
            </div>
            <div className="mt-3 font-display text-lg text-ink-soft">Klasskod</div>
            <div className="font-display text-4xl font-bold tracking-[0.25em]">{data.code}</div>
            <div className="mt-3 font-display text-lg text-ink-soft">Mina bilder</div>
            <div className="mt-1 flex justify-center gap-2">
              {data.pin.map((p, i) => (
                <div key={i} className="flex flex-col items-center rounded-2xl bg-[#f4f6fb] p-2">
                  <span className="text-xs font-bold text-ink-soft">{i + 1}</span>
                  <Sticker id={p} size={52} />
                  <span className="text-xs">{STICKER_MAP[p]?.label}</span>
                </div>
              ))}
            </div>
          </div>
          <Btn tone="green" onClick={onClose}>
            Klart
          </Btn>
        </div>
      )}
    </Dialog>
  )
}

function ClassManager({ name, onLogout }: { name: string; onLogout: () => Promise<void> }) {
  const [classes, setClasses] = useState<ClassRow[]>([])
  const [active, setActive] = useState<string | null>(null)
  const [students, setStudents] = useState<StudentRow[]>([])
  const [newClass, setNewClass] = useState('')
  const [nick, setNick] = useState('')
  const [avatar, setAvatar] = useState<string | null>(null)
  const [pinCard, setPinCard] = useState<{ nickname: string; avatar: string; pin: string[]; code: string } | null>(null)
  const [confirm, setConfirm] = useState<{ text: string; run: () => Promise<void> } | null>(null)
  const [error, setError] = useState('')
  const [exercises, setExercises] = useState<CustomExercise[]>([])

  const cls = classes.find((c) => c.id === active)
  const taken = new Set(students.map((s) => s.avatar))

  const loadClasses = async () => {
    const r = await api.classes()
    setClasses(r.classes)
    if (!active && r.classes[0]) setActive(r.classes[0].id)
  }
  const loadStudents = async (id: string) => setStudents((await api.students(id)).students)

  useEffect(() => {
    void loadClasses().catch((e) => setError(errText(e)))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => {
    if (!active) return
    void loadStudents(active).catch((e) => setError(errText(e)))
    void api
      .classExercises(active)
      .then((r) => setExercises(r.exercises))
      .catch((e) => setError(errText(e)))
  }, [active])

  const run = async (fn: () => Promise<void>) => {
    setError('')
    try {
      await fn()
    } catch (e) {
      setError(errText(e))
    }
  }

  return (
    <section className="rounded-3xl bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold">Mina klasser</h2>
          <p className="text-ink-soft">Inloggad som {name}</p>
        </div>
        <Btn tone="white" size="sm" onClick={() => void onLogout()}>
          Logga ut
        </Btn>
      </div>

      {error && (
        <p role="alert" className="mt-3 rounded-xl bg-[#fff0f0] px-3 py-2 text-[#b3261e]">
          {error}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {classes.map((c) => (
          <button
            key={c.id}
            onClick={() => setActive(c.id)}
            className={`rounded-xl px-4 py-2 font-semibold ${active === c.id ? 'bg-[#2b2f4a] text-white' : 'bg-[#eef1f7] text-ink hover:bg-[#e3e7f1]'}`}
          >
            {c.name} <span className="opacity-70">({c.students})</span>
          </button>
        ))}
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (!newClass.trim()) return
            void run(async () => {
              const r = await api.createClass(newClass.trim())
              setNewClass('')
              setClasses((x) => [...x, r.class])
              setActive(r.class.id)
            })
          }}
        >
          <input className={`${field} w-40`} placeholder="Ny klass, t.ex. 2B" value={newClass} onChange={(e) => setNewClass(e.target.value)} maxLength={60} aria-label="Namn på ny klass" />
          <Btn tone="white" size="sm" type="submit">
            <Icon name="plus" size={18} /> Skapa
          </Btn>
        </form>
      </div>

      {cls && (
        <div className="mt-6 grid gap-6">
          <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-[#f6f7fb] p-4">
            <div>
              <div className="text-sm text-ink-soft">Klasskod – eleverna skriver den när de loggar in</div>
              <div className="font-display text-4xl font-bold tracking-[0.25em]">{cls.code}</div>
            </div>
            <button
              className="ml-auto text-sm text-[#b3261e] hover:underline"
              onClick={() =>
                setConfirm({
                  text: `Ta bort klassen ${cls.name} och alla elevers böcker och framsteg? Det går inte att ångra.`,
                  run: async () => {
                    await api.deleteClass(cls.id)
                    setClasses((x) => x.filter((c) => c.id !== cls.id))
                    setActive(null)
                    setStudents([])
                  },
                })
              }
            >
              Ta bort klassen
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-[15px]">
              <thead>
                <tr className="border-b border-[#e6e8f0] text-ink-soft">
                  <th className="py-2 pr-3">Elev</th>
                  <th className="py-2 pr-3">Meningar</th>
                  <th className="py-2 pr-3">Ord</th>
                  <th className="py-2 pr-3">Böcker</th>
                  <th className="py-2 pr-3">Senast aktiv</th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody>
                {students.map((s) => (
                  <tr key={s.id} className="border-b border-[#f0f1f6]">
                    <td className="py-2 pr-3">
                      <span className="flex items-center gap-2 font-semibold">
                        <Sticker id={s.avatar} size={32} /> {s.nickname}
                      </span>
                    </td>
                    <td className="py-2 pr-3 tabular-nums">
                      {s.sentences ?? 0} / {SENTENCES.length}
                    </td>
                    <td className="py-2 pr-3 tabular-nums">
                      {s.words ?? 0} / {WORDS.length}
                    </td>
                    <td className="py-2 pr-3 tabular-nums">{s.books ?? 0}</td>
                    <td className="py-2 pr-3 text-ink-soft">{s.last_active ? new Date(s.last_active).toLocaleDateString('sv-SE') : '–'}</td>
                    <td className="whitespace-nowrap py-2 text-right">
                      <button
                        className="rounded-lg px-2 py-1 text-sm hover:bg-[#eef1f7]"
                        onClick={() =>
                          void run(async () => {
                            const r = await api.resetPin(s.id)
                            setPinCard({ nickname: s.nickname, avatar: s.avatar, pin: r.pin, code: cls.code })
                          })
                        }
                      >
                        Ny bildkod
                      </button>
                      <button
                        className="rounded-lg px-2 py-1 text-sm hover:bg-[#eef1f7]"
                        onClick={() =>
                          void run(async () => {
                            const data = await api.exportStudent(s.id)
                            const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
                            const a = document.createElement('a')
                            a.href = url
                            a.download = `storyblocks-${s.nickname}.json`
                            a.click()
                            URL.revokeObjectURL(url)
                          })
                        }
                      >
                        Exportera
                      </button>
                      <button
                        className="rounded-lg px-2 py-1 text-sm text-[#b3261e] hover:bg-[#fff0f0]"
                        onClick={() =>
                          setConfirm({
                            text: `Ta bort ${s.nickname} och alla böcker och framsteg? Det går inte att ångra.`,
                            run: async () => {
                              await api.deleteStudent(s.id)
                              await loadStudents(cls.id)
                            },
                          })
                        }
                      >
                        Ta bort
                      </button>
                    </td>
                  </tr>
                ))}
                {students.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-4 text-ink-soft">
                      Inga elever än. Lägg till den första nedan.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <form
            className="grid gap-3 rounded-2xl border border-[#e6e8f0] p-4"
            onSubmit={(e) => {
              e.preventDefault()
              if (!nick.trim() || !avatar) return
              void run(async () => {
                const r = await api.addStudent(cls.id, { nickname: nick.trim(), avatar })
                setPinCard({ nickname: r.student.nickname, avatar: r.student.avatar, pin: r.pin, code: cls.code })
                setNick('')
                setAvatar(null)
                await loadStudents(cls.id)
              })
            }}
          >
            <h3 className="font-display text-lg font-bold">Lägg till elev</h3>
            <label className="grid max-w-xs gap-1">
              <span className="text-sm font-semibold">Förnamn eller smeknamn</span>
              <input className={field} value={nick} onChange={(e) => setNick(e.target.value)} maxLength={30} required />
              <span className="text-xs text-ink-soft">Använd inte efternamn. Ett smeknamn fungerar bra.</span>
            </label>
            <div>
              <span className="text-sm font-semibold">Figur (eleven trycker på den när hen loggar in)</span>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {AVATARS.map((a) => (
                  <button
                    type="button"
                    key={a}
                    disabled={taken.has(a)}
                    onClick={() => setAvatar(a)}
                    aria-label={STICKER_MAP[a]?.label ?? a}
                    aria-pressed={avatar === a}
                    className={`grid h-12 w-12 place-items-center rounded-xl disabled:opacity-20 ${avatar === a ? 'bg-[#ffe58f] ring-2 ring-[#2b2f4a]' : 'bg-[#f4f6fb] hover:bg-[#e8ecf5]'}`}
                  >
                    <Sticker id={a} size={36} />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <Btn tone="green" size="sm" type="submit" disabled={!nick.trim() || !avatar}>
                <Icon name="plus" size={18} /> Lägg till och visa inloggningskort
              </Btn>
            </div>
          </form>

          <div className="rounded-2xl border border-[#e6e8f0] p-4">
            <h3 className="font-display text-lg font-bold">Egna övningar för {cls.name}</h3>
            <p className="mb-4 text-ink-soft">Skriv meningar med klassens egna ord. Eleverna hittar dem under ”Från din lärare” i Bygg meningar.</p>
            <ExerciseEditor
              where={cls.name}
              exercises={exercises}
              onSave={(e) =>
                run(async () => {
                  await api.saveClassExercise(cls.id, e)
                  setExercises((x) => [...x, e])
                })
              }
              onDelete={(id) =>
                run(async () => {
                  await api.deleteClassExercise(cls.id, id)
                  setExercises((x) => x.filter((e) => e.id !== id))
                })
              }
            />
          </div>
        </div>
      )}

      <PinCard data={pinCard} onClose={() => setPinCard(null)} />
      <Dialog open={!!confirm} onClose={() => setConfirm(null)} title="Är du säker?">
        <p className="mb-4">{confirm?.text}</p>
        <div className="flex gap-3">
          <Btn tone="white" onClick={() => setConfirm(null)}>
            Avbryt
          </Btn>
          <Btn
            tone="pink"
            onClick={() => {
              const c = confirm
              setConfirm(null)
              if (c) void run(c.run)
            }}
          >
            Ta bort
          </Btn>
        </div>
      </Dialog>
    </section>
  )
}

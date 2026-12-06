import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Sticker } from '../art/Scene'
import { STICKER_MAP } from '../art/stickers'
import { Btn, Icon, Mascot, TopBar } from '../components/ui'
import { api, ApiError, PIN_PICTURES } from '../lib/api'
import { useAccount } from '../lib/account'
import { go } from '../lib/router'
import { sfx } from '../lib/sound'
import { speak } from '../lib/speech'

/** Small account chip for the home header: "Logga in" or the student's avatar. */
export function AccountChip() {
  const { server, me, logout } = useAccount()
  const [open, setOpen] = useState(false)
  if (!server) return null
  if (!me)
    return (
      <Btn tone="white" size="sm" onClick={() => go('logga-in')}>
        <Icon name="lock" size={18} /> Logga in
      </Btn>
    )
  if (me.role === 'teacher')
    return (
      <Btn tone="white" size="sm" onClick={() => go('larare')}>
        Lärare: {me.name}
      </Btn>
    )
  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="btn-3d flex items-center gap-2 rounded-2xl bg-white py-1.5 pl-1.5 pr-4 font-display text-lg font-semibold"
        aria-expanded={open}
      >
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#eef4ff]">
          <Sticker id={me.avatar} size={36} />
        </span>
        {me.name}
      </button>
      {open && (
        <div className="paper-card absolute right-0 top-14 z-30 w-56 rounded-2xl p-3">
          <p className="mb-2 text-sm text-ink-soft">Dina böcker sparas på ditt konto.</p>
          <Btn tone="white" size="sm" className="w-full" onClick={() => void logout()}>
            Logga ut
          </Btn>
        </div>
      )}
    </div>
  )
}

type Step = 'code' | 'who' | 'pin'

export function StudentLogin() {
  const { server, afterLogin } = useAccount()
  const [step, setStep] = useState<Step>('code')
  const [code, setCode] = useState('')
  const [cls, setCls] = useState<{ className: string; students: { nickname: string; avatar: string }[] } | null>(null)
  const [who, setWho] = useState<{ nickname: string; avatar: string } | null>(null)
  const [pin, setPin] = useState<string[]>([])
  const [msg, setMsg] = useState('Skriv koden som din lärare har gett dig.')
  const [mood, setMood] = useState<'idle' | 'happy' | 'think'>('idle')
  const [busy, setBusy] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => input.current?.focus(), [])

  if (!server)
    return (
      <div className="min-h-full">
        <TopBar title="Logga in" onBack={() => go('')} />
        <div className="mx-auto max-w-lg p-6 text-center">
          <Mascot text="Inloggning finns när appen körs på skolans server. Du kan spela ändå!" side="top" />
        </div>
      </div>
    )

  const fail = (e: unknown) => {
    sfx.hmm()
    setMood('think')
    if (e instanceof ApiError && e.status === 429) setMsg(`Vänta lite och försök igen om ${Math.ceil((e.retryAfter ?? 60) / 60)} minuter.`)
    else if (e instanceof ApiError && e.status === 404) setMsg('Den koden hittar jag inte. Titta noga och prova igen.')
    else if (e instanceof ApiError && e.status === 401) setMsg('Hoppsan, det var inte rätt bilder. Prova igen!')
    else setMsg('Något gick fel. Prova igen om en liten stund.')
  }

  const submitCode = async () => {
    if (code.length !== 6) return
    setBusy(true)
    try {
      const r = await api.classLogin(code)
      setCls(r)
      setStep('who')
      setMood('happy')
      setMsg(`Hej ${r.className}! Tryck på din figur.`)
    } catch (e) {
      fail(e)
    } finally {
      setBusy(false)
    }
  }

  const addPin = async (p: string) => {
    if (busy || pin.length >= 4) return
    sfx.pop()
    const next = [...pin, p]
    setPin(next)
    if (next.length < 4) return
    setBusy(true)
    try {
      await api.studentLogin({ code, avatar: who!.avatar, pin: next })
      sfx.success()
      setMood('happy')
      setMsg(`Välkommen, ${who!.nickname}!`)
      setTimeout(afterLogin, 900)
    } catch (e) {
      fail(e)
      setTimeout(() => setPin([]), 700)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-full">
      <TopBar title="Logga in" onBack={() => (step === 'code' ? go('') : step === 'who' ? setStep('code') : (setStep('who'), setPin([])))} />
      <main className="mx-auto flex max-w-3xl flex-col items-center gap-6 px-4 pb-16">
        <Mascot text={msg} mood={mood} side="top" size={110} />
        <AnimatePresence mode="wait">
          {step === 'code' && (
            <motion.form
              key="code"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              onSubmit={(e) => {
                e.preventDefault()
                void submitCode()
              }}
              className="paper-card flex w-full max-w-md flex-col items-center gap-4 rounded-[32px] p-6"
            >
              <label htmlFor="classcode" className="font-display text-2xl font-bold">
                Klasskod
              </label>
              <input
                id="classcode"
                ref={input}
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                inputMode="text"
                className="w-full rounded-2xl bg-white px-4 py-3 text-center font-display text-5xl tracking-[0.3em] text-ink shadow-inner outline-none ring-[#ffcf3f] focus:ring-4"
                aria-describedby="codehelp"
              />
              <p id="codehelp" className="text-ink-soft">
                6 tecken, till exempel K7M2QX
              </p>
              <Btn tone="green" size="lg" type="submit" disabled={code.length !== 6 || busy}>
                Fortsätt <Icon name="arrow" />
              </Btn>
            </motion.form>
          )}

          {step === 'who' && cls && (
            <motion.div key="who" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex w-full flex-wrap justify-center gap-4">
              {cls.students.map((s) => (
                <button
                  key={s.avatar}
                  onClick={() => {
                    sfx.pop()
                    speak(s.nickname)
                    setWho(s)
                    setPin([])
                    setStep('pin')
                    setMood('idle')
                    setMsg(`Hej ${s.nickname}! Tryck på dina fyra bilder.`)
                  }}
                  className="btn-3d flex w-32 flex-col items-center gap-1 rounded-[24px] bg-white p-3"
                >
                  <Sticker id={s.avatar} size={72} />
                  <span className="font-display text-lg font-semibold">{s.nickname}</span>
                </button>
              ))}
              {cls.students.length === 0 && <p className="col-span-full text-center text-ink-soft">Klassen har inga elever än. Be din lärare lägga till dig.</p>}
            </motion.div>
          )}

          {step === 'pin' && who && (
            <motion.div key="pin" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex w-full max-w-md flex-col items-center gap-5">
              <div className="flex items-center gap-3 rounded-2xl bg-white/80 px-4 py-2">
                <Sticker id={who.avatar} size={44} />
                <span className="font-display text-xl font-bold">{who.nickname}</span>
              </div>
              <div className="flex gap-3" aria-label={`${pin.length} av 4 bilder valda`}>
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className={`grid h-16 w-16 place-items-center rounded-2xl ${pin[i] ? 'bg-white shadow' : 'dashed-slot bg-white/50'}`}>
                    {pin[i] && <Sticker id={pin[i]} size={48} />}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-3">
                {PIN_PICTURES.map((p) => (
                  <button key={p} onClick={() => void addPin(p)} disabled={busy} className="btn-3d grid h-24 w-24 place-items-center rounded-[22px] bg-white" aria-label={STICKER_MAP[p]?.label ?? p}>
                    <Sticker id={p} size={70} />
                  </button>
                ))}
              </div>
              <button onClick={() => setPin((x) => x.slice(0, -1))} className="font-display text-ink-soft underline-offset-4 hover:underline" disabled={!pin.length}>
                Ta bort sista bilden
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  )
}

import { useState, type FormEvent, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { SceneSvg, Sticker, type SceneSpec } from '../art/Scene'
import { SentenceBuilder } from '../components/SentenceBuilder'
import { WordWorld, WorldScene } from '../components/WordWorld'
import { FilmPlayer } from '../components/WordFilm'
import { makeRiddle, sentence, type WorldState } from '../lib/wordworld'
import { sfx } from '../lib/sound'
import { WordLangContext, type Lang } from '../lib/wordworld-lang'
import { LangPicker } from '../components/LangPicker'
import { BlockLook } from '../components/WordBlock'
import { Btn, Icon } from '../components/ui'
import { SENTENCE_MAP } from '../data/sentences'
import { SENTENCES } from '../data/sentences'
import { WORDS } from '../data/words'
import { tokenize, wordClass } from '../lib/words'

/** Where the "open the app" links go. Set at build time for hosted demos. */
const REPO_URL = 'https://github.com/DannyNagyAI/enok'
const APP_URL = (import.meta.env.VITE_APP_URL as string | undefined) ?? './index.html'
const DEMO = ['b2', 'k1', 'b8', 'b1']

/* ------------------------------------------------------------------ */
/*  Small building blocks                                               */
/* ------------------------------------------------------------------ */

function Wordmark() {
  return (
    <a href="#top" className="flex items-center gap-2" aria-label="Storyblocks – till toppen">
      <svg viewBox="0 0 64 64" width={38} height={38} aria-hidden>
        <rect x="4" y="26" width="26" height="24" rx="7" fill="#2a64d0" />
        <rect x="34" y="26" width="26" height="24" rx="7" fill="#c95f00" />
        <rect x="19" y="4" width="26" height="22" rx="7" fill="#168552" />
        <rect x="4" y="52" width="56" height="9" rx="4.5" fill="#8448cc" />
        <circle cx="25" cy="13" r="2.4" fill="#fff" />
        <circle cx="38" cy="13" r="2.4" fill="#fff" />
      </svg>
      <span className="font-display text-2xl font-bold tracking-tight text-ink">
        Story<span className="text-[#c95f00]">blocks</span>
      </span>
    </a>
  )
}

function Section({ id, children, className = '', inner = '' }: { id?: string; children: ReactNode; className?: string; inner?: string }) {
  return (
    <section id={id} className={`scroll-mt-20 px-4 py-16 sm:px-6 md:py-24 ${className}`}>
      <div className={`mx-auto max-w-6xl ${inner}`}>{children}</div>
    </section>
  )
}

function H2({ children, light }: { children: ReactNode; light?: boolean }) {
  return <h2 className={`font-display text-[clamp(2rem,4.2vw,3.25rem)] font-bold leading-[1.05] tracking-[-0.02em] ${light ? 'text-white' : 'text-ink'}`}>{children}</h2>
}

/** Layout wrapper. Content is always visible – nothing waits for scrolling to appear. */
function Reveal({ children, className = '' }: { children: ReactNode; delay?: number; className?: string }) {
  return <div className={className}>{children}</div>
}

function Sentence({ text, size = 'md' }: { text: string; size?: 'md' | 'lg' }) {
  return (
    <div className="flex flex-wrap gap-2">
      {tokenize(text).map((t, i) => (
        <BlockLook key={i} text={t} cls={wordClass(t)} size={size} />
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Live demo – the real Sentence Builder                               */
/* ------------------------------------------------------------------ */

function LiveDemo() {
  const [i, setI] = useState(0)
  const ex = SENTENCE_MAP[DEMO[i % DEMO.length]]
  return (
    <div className="relative">
      <div className="absolute -top-4 left-4 z-10 whitespace-nowrap rounded-full bg-[#2b2f4a] px-3 py-1 font-display text-[13px] font-semibold text-white shadow-lg sm:left-6 sm:text-sm">
        Prova! <span className="hidden min-[400px]:inline">Bygg meningen – </span>det här är riktiga appen
      </div>
      <div className="paper-card relative overflow-hidden rounded-[32px] p-3 pt-7 [--scene-cap:250px] sm:p-4 sm:pt-7 sm:[--scene-cap:420px] lg:[--scene-cap:400px] lg:[--scene-chrome:540px]">
        <AnimatePresence mode="wait">
          <motion.div key={ex.id} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.3 }}>
            <SentenceBuilder embedded ex={ex} level={1} onLevel={() => {}} onNext={() => setI((x) => x + 1)} nextLabel="En till!" />
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Pilot form                                                          */
/* ------------------------------------------------------------------ */

type Claude = { use?: (n: string) => Promise<unknown> }
type DbApi = { collection: (p: string) => { doc: (id?: string) => { set: (d: Record<string, unknown>) => Promise<void> } } }
type UserApi = { id: () => Promise<string | null> }

/** In the hosted preview, sign-ups go to the page's private store; on our own server, to the API. */
async function submitPilot(data: Record<string, unknown>): Promise<'ok' | 'error'> {
  const c = (window as unknown as { claude?: Claude }).claude
  if (c?.use) {
    try {
      const [db, user] = (await Promise.all([c.use('db'), c.use('user')])) as [DbApi | null, UserApi | null]
      const uid = await user?.id()
      if (db && uid) {
        await db.collection('pilot').doc(uid).set({ ...data, consent: true, createdAt: new Date().toISOString() })
        return 'ok'
      }
    } catch {
      /* fall through to the API */
    }
  }
  try {
    const res = await fetch('/api/pilot', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-storyblocks': '1' },
      body: JSON.stringify(data),
    })
    return res.ok ? 'ok' : 'error'
  } catch {
    return 'error'
  }
}

const input =
  'w-full rounded-xl border border-white/15 bg-white/10 px-3.5 py-3 text-base text-white placeholder:text-white/45 outline-none transition focus:border-[#ffd24d] focus:bg-white/15 focus:ring-2 focus:ring-[#ffd24d]/40'

function PilotForm() {
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const [f, setF] = useState({ name: '', email: '', school: '', municipality: '', role: 'larare', grade: '2', message: '', consent: false, website: '' })
  const set = (k: keyof typeof f) => (e: { target: { value: string; checked?: boolean; type?: string } }) =>
    setF((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? !!e.target.checked : e.target.value }))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!f.consent) return
    setState('sending')
    const r = await submitPilot({ ...f, website: f.website || undefined })
    setState(r === 'ok' ? 'done' : 'error')
  }

  if (state === 'done')
    return (
      <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex flex-col items-center gap-3 rounded-3xl bg-white/10 p-8 text-center">
        <Sticker id="fox" size={110} />
        <div className="font-display text-3xl font-bold text-white">Tack, {f.name.split(' ')[0]}!</div>
        <p className="max-w-sm text-lg text-white/80">Vi hör av oss inom en vecka med nästa steg för {f.school}.</p>
      </motion.div>
    )

  return (
    <form onSubmit={submit} className="grid gap-3 rounded-3xl bg-white/[0.06] p-5 ring-1 ring-white/10 sm:grid-cols-2 sm:p-6">
      <label className="grid gap-1.5">
        <span className="text-sm font-semibold text-white/80">Namn</span>
        <input id="p-name" className={input} value={f.name} onChange={set('name')} required minLength={2} maxLength={80} autoComplete="name" />
      </label>
      <label className="grid gap-1.5">
        <span className="text-sm font-semibold text-white/80">E-post i jobbet</span>
        <input id="p-email" type="email" className={input} value={f.email} onChange={set('email')} required maxLength={200} autoComplete="email" />
      </label>
      <label className="grid gap-1.5">
        <span className="text-sm font-semibold text-white/80">Skola</span>
        <input id="p-school" className={input} value={f.school} onChange={set('school')} required minLength={2} maxLength={120} autoComplete="organization" />
      </label>
      <label className="grid gap-1.5">
        <span className="text-sm font-semibold text-white/80">Kommun</span>
        <input id="p-municipality" className={input} value={f.municipality} onChange={set('municipality')} required minLength={2} maxLength={80} />
      </label>
      <label className="grid gap-1.5">
        <span className="text-sm font-semibold text-white/80">Jag är</span>
        <select id="p-role" className={input} value={f.role} onChange={set('role')}>
          <option value="larare">Lärare</option>
          <option value="specialpedagog">Specialpedagog</option>
          <option value="rektor">Rektor</option>
          <option value="annan">Annat</option>
        </select>
      </label>
      <label className="grid gap-1.5">
        <span className="text-sm font-semibold text-white/80">Årskurs</span>
        <select id="p-grade" className={input} value={f.grade} onChange={set('grade')}>
          <option value="F">Förskoleklass</option>
          <option value="1">Årskurs 1</option>
          <option value="2">Årskurs 2</option>
          <option value="3">Årskurs 3</option>
          <option value="flera">Flera årskurser</option>
        </select>
      </label>
      <label className="grid gap-1.5 sm:col-span-2">
        <span className="text-sm font-semibold text-white/80">Något vi bör veta? (valfritt)</span>
        <textarea id="p-message" rows={3} className={`${input} resize-none`} value={f.message} onChange={set('message')} maxLength={1000} placeholder="T.ex. hur många elever som behöver extra stöd i skrivandet" />
      </label>
      {/* Honeypot – hidden from people, tempting for bots */}
      <input tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-0 w-0 opacity-0" value={f.website} onChange={set('website')} name="website" />
      <label className="flex items-start gap-3 sm:col-span-2">
        <input id="p-consent" type="checkbox" checked={f.consent} onChange={set('consent')} className="mt-1 h-5 w-5 shrink-0 accent-[#ffd24d]" required />
        <span className="text-sm leading-relaxed text-white/75">
          Ni får spara uppgifterna för att kontakta mig om testperioden. De raderas när testperioden är slut och delas inte med någon annan.{' '}
          <a href="integritet.html" className="underline underline-offset-2">
            Läs integritetspolicyn
          </a>
          .
        </span>
      </label>
      {state === 'error' && (
        <p role="alert" className="rounded-xl bg-[#ff6b6b]/15 px-3 py-2 text-sm text-[#ffb3b3] sm:col-span-2">
          Anmälan kunde inte skickas härifrån just nu. Försök igen om en stund.
        </p>
      )}
      <div className="sm:col-span-2">
        <button
          type="submit"
          disabled={state === 'sending' || !f.consent}
          className="btn-3d w-full rounded-2xl bg-gradient-to-b from-[#ffe58f] to-[#ffd24d] px-6 py-4 font-display text-xl font-bold text-ink disabled:opacity-60 sm:w-auto"
        >
          {state === 'sending' ? 'Skickar…' : 'Anmäl vår klass'}
        </button>
      </div>
    </form>
  )
}

/* ------------------------------------------------------------------ */
/*  Page                                                                */
/* ------------------------------------------------------------------ */

const steps: { title: string; text: string; scene: SceneSpec; extra: ReactNode }[] = [
  {
    title: 'Bygg meningar',
    text: 'Barnet ser en bild och pusslar ihop meningen med stora ordblock. Rätt mening – och bilden vaknar till liv.',
    scene: { bg: 'space', actors: [{ s: 'rocket', x: 260, y: 300, size: 220, rot: 30 }, { s: 'moon', x: 620, y: 130, size: 150 }] },
    extra: <Sentence text="Raketen flyger till månen." />,
  },
  {
    title: 'Lek med ord',
    text: 'Bokstäver, rim, sammansatta ord och stavning – med samma sköna block. Vokaler och konsonanter har egna färger.',
    scene: { bg: 'meadow', actors: [{ s: 'cat', x: 300, y: 330, size: 240 }, { s: 'hat', x: 560, y: 380, size: 150 }] },
    extra: (
      <div className="flex gap-2">
        {['k', 'a', 't', 't'].map((c, i) => (
          <BlockLook key={i} text={c} cls={c === 'a' ? 'vowel' : 'letter'} size="md" />
        ))}
      </div>
    ),
  },
  {
    title: 'Skapa en egen bok',
    text: 'Barnet väljer bakgrund, drar in figurer och skriver en mening per scen. Klart – en illustrerad bok att läsa, lyssna på och skriva ut.',
    scene: { bg: 'magic', actors: [{ s: 'dragon', x: 250, y: 250, size: 210 }, { s: 'castle', x: 580, y: 320, size: 250 }] },
    extra: <Sentence text="Det var en gång en drake." />,
  },
]

const npf: { icon: string; title: string; text: string }[] = [
  { icon: 'star', title: 'En sak i taget', text: 'En uppgift, en tydlig instruktion, inga sidopaneler under övningen.' },
  { icon: 'snowman', title: 'Ingen stress', text: 'Ingen tidspress, inga liv, poäng, topplistor eller streaks.' },
  { icon: 'bird', title: 'Allt kan läsas upp', text: 'Instruktioner, ord, meningar och knappar läses upp på svenska.' },
  { icon: 'frog', title: 'Fel är aldrig rött', text: 'Saga förklarar vänligt vad som är nästan rätt – och visar vägen.' },
  { icon: 'whale', title: 'Fokusläge', text: 'Lugn bakgrund och ingen rörelse med ett tryck. Ljud går att stänga av.' },
  { icon: 'robot', title: 'Fyra stödnivåer', text: 'Från färdiga ordblock till att skriva helt själv – byt mitt i övningen.' },
]

const faq: { q: string; a: string }[] = [
  { q: 'Vad kostar det?', a: 'Ingenting. Storyblocks är gratis för alla skolor, lärare och familjer – utan reklam, utan provperiod och utan dolda avgifter.' },
  { q: 'Varför är det gratis?', a: 'För att alla barn ska få hjälp att skriva, oavsett vilken skola de går i. Koden är öppen (AGPL-licens), så vem som helst kan granska hur appen fungerar och hur data hanteras – och skolor kan köra den själva om de vill.' },
  { q: 'Behöver eleverna konton eller e-post?', a: 'Nej. Eleverna loggar in med klasskod, sin egen figur och fyra bilder. Det går också att använda Storyblocks helt utan konto.' },
  { q: 'Vilka enheter fungerar?', a: 'Chromebook, iPad och vanliga datorer i webbläsaren. Inget att installera. Med mus, pekskärm eller tangentbord.' },
  { q: 'Vad händer med elevernas texter?', a: 'Vi sparar så lite som möjligt: smeknamn, figur, böcker och vilka övningar som är gjorda. Läraren kan exportera och radera varje elevs data. Ingen reklam, ingen spårning.' },
  { q: 'Hänger det ihop med Lgr22?', a: 'Övningarna är kopplade till centralt innehåll i svenska för åk 1–3: meningsbyggnad, stor bokstav och skiljetecken, stavning och berättande texter. Kopplingen granskas pedagogiskt tillsammans med testklasserna.' },
  { q: 'Passar det bara elever med NPF?', a: 'Nej. Vi designar för de elever som behöver mest stöd – och gör det så roligt att hela klassen vill vara med.' },
]

type DemoMode = 'fri' | 'gata' | 'film'

const DEMO_FILM: WorldState[] = [
  { subject: 'dragon', adjs: ['lilla'], verb: 'sover', prep: null, place: null, world: 'forest' },
  { subject: 'dragon', adjs: ['lilla'], verb: 'flyger', prep: 'över', place: 'castle', world: 'forest' },
  { subject: 'dragon', adjs: ['glada'], verb: 'dansar', prep: 'på', place: 'moon', world: 'space' },
]

function OrdmagiDemo({ mode, setMode }: { mode: DemoMode; setMode: (m: DemoMode) => void }) {
  const [riddle, setRiddle] = useState<WorldState>(() => makeRiddle(1))
  const [round, setRound] = useState(0)
  const [solved, setSolved] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [lang, setLang] = useState<Lang>('sv')
  const parts = { sv: ['Början', 'Mitten', 'Slut'], nb: ['Starten', 'Midten', 'Slutten'], en: ['Beginning', 'Middle', 'End'] }[lang]
  const tabs: [DemoMode, string][] = [
    ['fri', '✨ Fri lek'],
    ['gata', '🔍 Bildgåta'],
    ['film', '🎬 Ordfilm'],
  ]
  const nextRiddle = () => {
    sfx.tap()
    setSolved(false)
    setRiddle((r) => makeRiddle(1, Math.random, r))
    setRound((n) => n + 1)
  }
  return (
    <WordLangContext.Provider value={lang}>
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-3 gap-1 rounded-2xl bg-[#e9eefb] p-1" role="radiogroup" aria-label="Testa Ordmagi">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            role="radio"
            aria-checked={mode === id}
            onClick={() => mode !== id && (sfx.tap(), setMode(id))}
            className={`rounded-xl px-2 py-2 font-display text-[15px] font-semibold ${mode === id ? 'bg-white text-ink shadow-[0_3px_0_rgba(0,0,0,0.1)]' : 'text-ink-soft hover:bg-white/60'}`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
        <span className="font-display text-sm font-semibold text-ink-soft">Samma bild, tre språk:</span>
        <LangPicker lang={lang} onChange={setLang} label="Språk i demon" className="!bg-[#e9eefb]" />
      </div>
      {mode === 'fri' && <WordWorld embedded />}
      {mode === 'gata' && (
        <>
          <WordWorld key={`g${round}`} embedded riddle={riddle} onSolved={() => (sfx.fanfare(), setSolved(true))} />
          {solved && (
            <div role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#dff7e8] px-4 py-3 font-display font-semibold">
              <span>🎉 Rätt! Bilderna är likadana.</span>
              <Btn tone="green" size="sm" onClick={nextRiddle}>
                En gåta till <Icon name="arrow" />
              </Btn>
            </div>
          )}
        </>
      )}
      {mode === 'film' && (
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-3 gap-2">
            {DEMO_FILM.map((f, i) => (
              <figure key={i} className="overflow-hidden rounded-2xl bg-white shadow-[0_3px_0_rgba(0,0,0,0.08)]">
                <WorldScene state={f} still label={sentence(f, lang)} className="block aspect-[16/10] w-full" />
                <figcaption className="px-2 py-1.5 text-[13px] leading-snug">
                  <b className="font-display">{parts[i]}:</b> {sentence(f, lang)}
                </figcaption>
              </figure>
            ))}
          </div>
          <p className="text-[15px] text-ink-soft">Tre meningar – och barnet har gjort en film. Varje scen byts med ett enda ord.</p>
          <div>
            <Btn tone="green" onClick={() => (sfx.tap(), setPlaying(true))}>
              <Icon name="play" /> Spela filmen
            </Btn>
          </div>
          {playing && <FilmPlayer frames={DEMO_FILM} onClose={() => setPlaying(false)} />}
        </div>
      )}
    </div>
    </WordLangContext.Provider>
  )
}

export function Landing() {
  const [demo, setDemo] = useState<DemoMode>('fri')
  const showDemo = (m: DemoMode) => {
    sfx.tap()
    setDemo(m)
    const el = document.querySelector('[data-testid=landing-ordmagi]')
    const top = el?.getBoundingClientRect().top ?? 100
    if (el && (top < 64 || top > window.innerHeight * 0.6)) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  return (
    <div id="top" className="min-h-full bg-[#fffdf8] text-ink">
      {/* NAV */}
      <header className="sticky top-0 z-40 border-b border-black/5 bg-[#fffdf8]/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 sm:px-6">
          <Wordmark />
          <nav className="ml-auto hidden items-center gap-6 font-display text-[15px] font-semibold text-ink-soft md:flex" aria-label="Sidans delar">
            <a href="#sa-funkar-det" className="hover:text-ink">
              Så funkar det
            </a>
            <a href="#ordmagi" className="hover:text-ink">
              Ordmagi
            </a>
            <a href="#npf" className="hover:text-ink">
              NPF
            </a>
            <a href="#larare" className="hover:text-ink">
              För lärare
            </a>
            <a href="#trygghet" className="hover:text-ink">
              Trygghet
            </a>
          </nav>
          <a href={APP_URL} className="btn-3d ml-auto whitespace-nowrap rounded-xl bg-[#2b2f4a] px-3 py-2 font-display font-semibold text-white sm:px-4 md:ml-0">
            Börja gratis
          </a>
        </div>
      </header>

      {/* HERO – phone: headline → demo → copy; laptop: headline + copy left, demo right, all in the first screen */}
      <section className="world-bg relative overflow-hidden px-4 pb-12 pt-4 sm:px-6 sm:pt-6 md:pb-16 md:pt-8">
        <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-y-10 [grid-template-areas:'a''c''b'] sm:gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-x-12 lg:gap-y-6 lg:[grid-template-areas:'a_c''b_c']">
          <div className="[grid-area:a] lg:self-end">
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1.5 font-display text-[13px] font-semibold text-ink shadow-sm sm:mb-4 sm:text-sm">
              <span className="h-2 w-2 rounded-full bg-[#168552]" /> Gratis för alla skolor · Öppen källkod
            </motion.div>
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className="font-display text-[clamp(2.2rem,4.4vw,3.9rem)] font-bold leading-[1.03] tracking-[-0.025em]"
            >
              Här bygger barn meningar. <span className="text-[#c95f00]">Även de som brukar fastna.</span>
            </motion.h1>
          </div>

          <div className="[grid-area:b] lg:self-start">
            <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }} className="max-w-xl text-[17px] leading-relaxed text-ink-soft sm:text-[19px]">
              En svensk skrivapp för F–3. Barnen pusslar ihop meningar med magnetiska ordblock, får hjälp i små steg och gör egna sagoböcker. Byggd för elever med NPF och skrivsvårigheter.
            </motion.p>
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 }} className="mt-6 flex flex-wrap gap-3">
              <a href={APP_URL} className="btn-3d rounded-2xl bg-gradient-to-b from-[#454c7c] to-[#2b2f4a] px-6 py-3.5 font-display text-lg font-semibold text-white sm:px-7 sm:py-4 sm:text-xl">
                Börja gratis
              </a>
              <a href="#pilot" className="btn-3d rounded-2xl bg-white px-6 py-3.5 font-display text-lg font-semibold text-ink sm:px-7 sm:py-4 sm:text-xl">
                Bli testklass
              </a>
            </motion.div>
            <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-[15px] font-semibold text-ink-soft">
              <li className="flex items-center gap-2">
                <Icon name="check" size={18} className="text-[#168552]" /> Chromebook, iPad och dator
              </li>
              <li className="flex items-center gap-2">
                <Icon name="check" size={18} className="text-[#168552]" /> Uppläsning på svenska
              </li>
              <li className="flex items-center gap-2">
                <Icon name="check" size={18} className="text-[#168552]" /> Ingen elev-e-post
              </li>
            </ul>
          </div>

          <motion.div
            className="[grid-area:c] lg:self-center"
            initial={{ opacity: 0, y: 30, rotate: 1 }}
            animate={{ opacity: 1, y: 0, rotate: 0 }}
            transition={{ delay: 0.2, type: 'spring', stiffness: 120, damping: 18 }}
          >
            <LiveDemo />
          </motion.div>
        </div>
      </section>

      {/* PROBLEM */}
      <Section className="bg-[#fffdf8]" inner="grid grid-cols-[minmax(0,1fr)] items-center gap-10 md:grid-cols-[1.1fr_1fr]">
        <Reveal>
          <H2>Många barn har orden i huvudet. Det är vägen till papperet som tar stopp.</H2>
        </Reveal>
        <Reveal delay={0.1}>
          <p className="text-[19px] leading-relaxed text-ink-soft">
            Att stava, hålla ordningen, minnas stor bokstav och punkt – samtidigt. För elever med NPF eller skrivsvårigheter blir det lätt för mycket, och skrivglädjen försvinner innan första meningen är klar.
          </p>
          <p className="mt-4 text-[19px] leading-relaxed text-ink">
            <b>Storyblocks delar upp skrivandet i bitar som går att greppa</b> – bokstavligen. Ord blir block att flytta, och barnet får lyckas först och skriva själv sen.
          </p>
        </Reveal>
      </Section>

      {/* ORDMAGI – grammar you can see */}
      <section id="ordmagi" className="scroll-mt-16 bg-gradient-to-b from-[#2b2f4a] to-[#3d2f6b] px-4 py-16 text-white sm:px-6 md:py-24">
        <div className="mx-auto max-w-6xl">
          <div className="grid grid-cols-[minmax(0,1fr)] gap-8 [grid-template-areas:'a''c''b'] lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-12 lg:gap-y-6 lg:[grid-template-areas:'a_c''b_c']">
            <div className="[grid-area:a]">
              <span className="inline-block rounded-full bg-[#ffcf3f] px-3 py-1 font-display text-sm font-bold text-ink">Nytt: Ordmagi</span>
              <div className="mt-4">
                <H2 light>Orden styr världen.</H2>
              </div>
              <p className="mt-4 max-w-xl text-[17px] leading-relaxed text-white/80 sm:text-[19px]">
                Barnet bygger en mening – och bilden gör exakt det meningen säger. Byt <i>sover</i> mot <i>hoppar</i>, och katten hoppar. Lägg till <i>stora</i>, och den växer.
                Ingen behöver förklara vad ett adjektiv är. Barnet ser det.
              </p>
            </div>
            <div className="[grid-area:b]">
              <ul className="grid gap-3 text-[17px]">
                {(
                  [
                    ['verb', 'Verb', 'vad någon gör – rörelsen'],
                    ['adj', 'Adjektiv', 'hur något ser ut – storlek och färg'],
                    ['small', 'Småord', 'var något är – på, under, bakom'],
                    ['noun', 'Substantiv', 'vem det handlar om'],
                  ] as const
                ).map(([cls, name, what]) => (
                  <li key={cls} className="grid grid-cols-[100px_minmax(0,1fr)] items-center gap-2 sm:grid-cols-[112px_minmax(0,1fr)]">
                    <BlockLook text={name} cls={cls} size="md" className="!h-9 !min-w-0 justify-self-start !text-base" />
                    <span className="text-white/85">= {what}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <button onClick={() => showDemo('gata')} className="rounded-2xl bg-white/10 p-4 text-left transition hover:bg-white/20">
                  <div className="font-display text-lg font-bold">🔍 Bildgåtan <span className="text-sm font-semibold text-[#ffcf3f]">Testa →</span></div>
                  <p className="mt-1 text-[15px] text-white/75">Saga visar en bild som rör sig. Barnet skriver meningen som gör likadant – läsförståelse baklänges.</p>
                </button>
                <button onClick={() => showDemo('film')} className="rounded-2xl bg-white/10 p-4 text-left transition hover:bg-white/20">
                  <div className="font-display text-lg font-bold">🎬 Ordfilm <span className="text-sm font-semibold text-[#ffcf3f]">Se en →</span></div>
                  <p className="mt-1 text-[15px] text-white/75">Början, mitten och slut blir en liten film med ridå och uppläsning – och sedan en bok att skriva ut.</p>
                </button>
              </div>
              <p className="mt-6 max-w-xl text-[15px] text-white/60">Allt är förutsägbart: varje ord har en tydlig effekt, utan AI som hittar på. Även tokiga meningar blir rätt – &quot;Tårtan dansar på draken&quot; gör precis det. Och samma motor talar norska och engelska: byt språk i demon, bilden står kvar.</p>
            </div>
            <div className="paper-card scroll-mt-20 rounded-[32px] [grid-area:c] p-3 text-ink sm:p-4" data-testid="landing-ordmagi">
              <OrdmagiDemo mode={demo} setMode={setDemo} />
            </div>
          </div>
        </div>
      </section>

      {/* HOW */}
      <Section id="sa-funkar-det" className="bg-[#f1f7ff]">
        <Reveal>
          <H2>Från första ordet till egen bok</H2>
          <p className="mt-3 max-w-2xl text-[19px] text-ink-soft">Tre lägen som hänger ihop. Allt barnet gör går att höra, ångra och göra om.</p>
        </Reveal>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {steps.map((s, i) => (
            <Reveal key={s.title} delay={i * 0.08}>
              <article className="flex h-full flex-col overflow-hidden rounded-[28px] bg-white shadow-[var(--shadow-card)]">
                <div className="relative">
                  <SceneSvg scene={s.scene} animated={false} className="block aspect-[16/10] w-full" />
                  <span className="absolute left-4 top-4 grid h-9 w-9 place-items-center rounded-full bg-white font-display font-bold shadow">{i + 1}</span>
                </div>
                <div className="flex flex-1 flex-col gap-4 p-6">
                  <h3 className="font-display text-2xl font-bold">{s.title}</h3>
                  <p className="text-ink-soft">{s.text}</p>
                  <div className="mt-auto">{s.extra}</div>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </Section>

      {/* PEDAGOGY */}
      <Section className="bg-[#fffdf8]" inner="grid grid-cols-[minmax(0,1fr)] items-center gap-12 lg:grid-cols-2">
        <Reveal>
          <H2>Lyssna först. Rätta sen.</H2>
          <p className="mt-4 text-[19px] leading-relaxed text-ink-soft">
            När meningen är byggd läser Saga upp den och frågar om den låter rätt. Att höra sin egen text är ett av de bästa sätten att hitta det som är fel – och barnet får chansen att rätta själv.
          </p>
          <ul className="mt-6 grid gap-3 text-[17px]">
            <li className="flex gap-3">
              <span className="mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#ffe58f] font-display font-bold">1</span>
              <span>
                <b>Ledtrådar i steg:</b> först en fråga, sedan lyser rätt ord, sist läggs det in.
              </span>
            </li>
            <li className="flex gap-3">
              <span className="mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#ffe58f] font-display font-bold">2</span>
              <span>
                <b>Återkoppling som förklarar:</b> "Ordet som säger vad som händer ska komma som ord nummer två."
              </span>
            </li>
            <li className="flex gap-3">
              <span className="mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#ffe58f] font-display font-bold">3</span>
              <span>
                <b>Slå ihop meningar</b> – en beprövad metod för att utveckla meningsbyggnaden.
              </span>
            </li>
          </ul>
        </Reveal>
        <Reveal delay={0.1} className="grid gap-4">
          {[
            { bg: '#ffffff', edge: '#2b2f4a', icon: 'speaker', c: '#2b2f4a', t: 'Låter meningen rätt?', s: 'Lyssna en gång till om du vill.' },
            { bg: '#fff5d6', edge: '#ffcf3f', icon: 'bulb', c: '#9a6300', t: 'Nästan!', s: 'Punkten ska stå sist. Den visar att meningen är slut.' },
            { bg: '#e4f9e8', edge: '#34c47c', icon: 'check', c: '#178a50', t: 'Snyggt byggt!', s: 'Raketen flyger till månen.' },
          ].map((x, i) => (
            <div key={i} className="flex items-center gap-4 rounded-2xl px-5 py-4 shadow-[var(--shadow-soft)]" style={{ background: x.bg, borderTop: `4px solid ${x.edge}`, marginLeft: i * 18 }}>
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full text-white" style={{ background: x.edge === '#ffcf3f' ? '#ffb020' : x.edge }}>
                <Icon name={x.icon} size={24} />
              </span>
              <span>
                <span className="block font-display text-xl font-bold" style={{ color: x.c }}>
                  {x.t}
                </span>
                <span className="block text-ink">{x.s}</span>
              </span>
            </div>
          ))}
        </Reveal>
      </Section>

      {/* NPF */}
      <Section id="npf" className="bg-[#fff4e8]">
        <Reveal>
          <H2>Byggt för NPF. Inte anpassat i efterhand.</H2>
          <p className="mt-3 max-w-2xl text-[19px] text-ink-soft">Vi lånar det sköna i spel – klicket, plopp-ljudet, bilden som vaknar – men inte det som gör spel beroendeframkallande.</p>
        </Reveal>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {npf.map((n, i) => (
            <Reveal key={n.title} delay={(i % 3) * 0.06}>
              <div className="flex h-full gap-4 rounded-[24px] bg-white p-5 shadow-[var(--shadow-soft)]">
                <Sticker id={n.icon} size={64} />
                <div>
                  <h3 className="font-display text-xl font-bold">{n.title}</h3>
                  <p className="mt-1 text-ink-soft">{n.text}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </Section>

      {/* TEACHERS */}
      <Section id="larare" className="bg-[#fffdf8]" inner="grid grid-cols-[minmax(0,1fr)] items-center gap-12 lg:grid-cols-[1fr_1.2fr]">
        <Reveal>
          <H2>För dig som lärare</H2>
          <ul className="mt-6 grid gap-4 text-[17px]">
            {[
              ['Igång på en lektion', 'Skapa en klass, lägg till elever och skriv ut inloggningskorten.'],
              ['Se vem som behöver vad', 'Översikt per elev: meningar, ord, böcker och senaste aktivitet.'],
              ['Egna övningar på en minut', 'Skriv meningar med klassens egna ord – ”Kalle har en röd cykel.” Eleverna hittar dem under Från din lärare.'],
              ['Dagens uppdrag', 'Välj övningstyper, stödnivå och 3 eller 6 uppgifter för klassen.'],
              ['Böcker att skriva ut', 'Minibok eller A4-ark att klistra in i skrivboken.'],
            ].map(([t, d]) => (
              <li key={t} className="flex gap-3">
                <Icon name="check" size={24} className="mt-0.5 shrink-0 text-[#168552]" />
                <span>
                  <b>{t}.</b> <span className="text-ink-soft">{d}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-ink-soft">
            {SENTENCES.length} meningsövningar och {WORDS.length} ordövningar i dag – och obegränsat med egna meningar som du skriver själv.
          </p>
        </Reveal>
        <Reveal delay={0.1}>
          <div className="overflow-hidden rounded-[24px] bg-white shadow-[var(--shadow-card)] ring-1 ring-black/5">
            <div className="flex items-center justify-between border-b border-[#eef0f6] px-5 py-4">
              <div>
                <div className="font-display text-lg font-bold">Klass 2B</div>
                <div className="text-sm text-ink-soft">Klasskod K7M2QX</div>
              </div>
              <span className="rounded-full bg-[#f1f3f8] px-2.5 py-1 text-xs font-semibold text-ink-soft">Exempel</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[15px]">
                <thead>
                  <tr className="text-ink-soft">
                    <th className="px-3 py-2 font-semibold sm:px-5">Elev</th>
                    <th className="px-2 py-2 font-semibold sm:px-3">Meningar</th>
                    <th className="px-2 py-2 font-semibold sm:px-3">Ord</th>
                    <th className="px-2 py-2 font-semibold sm:px-3">Böcker</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ['fox', 'Alva', 14, 9, 2],
                    ['robot', 'Omar', 21, 12, 3],
                    ['unicorn', 'Elsa', 6, 15, 1],
                    ['dino', 'Noah', 9, 4, 0],
                  ].map(([a, n, s, w, b]) => (
                    <tr key={n as string} className="border-t border-[#f3f4f8]">
                      <td className="px-3 py-2.5 sm:px-5">
                        <span className="flex items-center gap-2 font-semibold">
                          <Sticker id={a as string} size={30} /> {n}
                        </span>
                      </td>
                      <td className="px-2 py-2.5 sm:px-3">
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-12 rounded-full bg-[#eef0f6] sm:w-20">
                            <div className="h-2 rounded-full bg-[#2a64d0]" style={{ width: `${((s as number) / SENTENCES.length) * 100}%` }} />
                          </div>
                          <span className="tabular-nums text-ink-soft">{s}</span>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 tabular-nums text-ink-soft">{w}</td>
                      <td className="px-3 py-2.5 tabular-nums text-ink-soft">{b}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </Reveal>
      </Section>

      {/* TRUST */}
      <Section id="trygghet" className="bg-[#eef6f1]">
        <Reveal>
          <H2>Tryggt för barnen. Enkelt för skolan.</H2>
        </Reveal>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ['Minsta möjliga data', 'Smeknamn och figur. Ingen e-post, inget efternamn, inget personnummer.'],
            ['Export och radering', 'Läraren kan exportera och radera varje elevs data med ett klick.'],
            ['Ingen reklam eller spårning', 'Inga annonser, inga analysverktyg från tredje part. Gratis för alltid.'],
            ['Ingen AI som hittar på', 'Alla facit är skrivna och granskade av människor.'],
          ].map(([t, d], i) => (
            <Reveal key={t} delay={i * 0.06}>
              <div className="h-full rounded-[24px] bg-white p-5 shadow-[var(--shadow-soft)] sm:p-6">
                <h3 className="flex items-center gap-2 font-display text-xl font-bold sm:flex-col sm:items-start sm:gap-3">
                  <Icon name="lock" size={24} className="shrink-0 text-[#168552]" />
                  {t}
                </h3>
                <p className="mt-1 text-ink-soft">{d}</p>
              </div>
            </Reveal>
          ))}
        </div>
        <p className="mt-6 text-ink-soft">Byggd för drift inom EU. Lösenord och bildkoder lagras krypterat (hashat), och sessioner kan inte läsas av andra webbplatser. All kod är{' '}
          <a href={REPO_URL} className="font-semibold text-ink underline underline-offset-2">
            öppen och går att granska
          </a>
          .
        </p>
      </Section>

      {/* PILOT */}
      <section id="pilot" className="scroll-mt-16 bg-[#2b2f4a] px-4 py-16 sm:px-6 md:py-24">
        <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-12 lg:grid-cols-[1fr_1.15fr]">
          <Reveal>
            <H2 light>Var med och forma Storyblocks</H2>
            <p className="mt-4 text-[19px] leading-relaxed text-white/75">Storyblocks är gratis för alla – för alltid. Till vårterminen 2027 söker vi 10 testklasser som vill bygga den tillsammans med oss: lärare och specialpedagoger som möter barnen varje dag.</p>
            <div className="mt-8 grid gap-6 sm:grid-cols-2">
              <div>
                <div className="font-display text-lg font-bold text-[#ffd24d]">Ni får</div>
                <ul className="mt-2 grid gap-2 text-white/85">
                  <li>Hjälp att komma igång</li>
                  <li>Direktkontakt med oss som bygger</li>
                  <li>Påverka vad vi bygger härnäst</li>
                  <li>Era önskemål först i kön</li>
                </ul>
              </div>
              <div>
                <div className="font-display text-lg font-bold text-[#ffd24d]">Vi ber om</div>
                <ul className="mt-2 grid gap-2 text-white/85">
                  <li>Att klassen använder appen några gånger i veckan</li>
                  <li>Ett par korta samtal om vad som funkar</li>
                  <li>Ärliga synpunkter – även de jobbiga</li>
                </ul>
              </div>
            </div>
            <div className="mt-10 hidden items-end gap-3 lg:flex">
              <Sticker id="fox" size={120} />
              <div className="mb-8 rounded-3xl bg-white px-4 py-3 font-display text-lg text-ink">Jag ser fram emot att träffa er klass!</div>
            </div>
          </Reveal>
          <Reveal delay={0.1}>
            <PilotForm />
          </Reveal>
        </div>
      </section>

      {/* FAQ */}
      <Section className="bg-[#fffdf8]" inner="max-w-3xl">
        <H2>Vanliga frågor</H2>
        <div className="mt-8 divide-y divide-black/5 rounded-[24px] bg-white shadow-[var(--shadow-soft)]">
          {faq.map((f) => (
            <details key={f.q} className="group px-6 py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-xl font-semibold">
                {f.q}
                <Icon name="plus" size={22} className="shrink-0 transition-transform group-open:rotate-45" />
              </summary>
              <p className="mt-3 text-[17px] leading-relaxed text-ink-soft">{f.a}</p>
            </details>
          ))}
        </div>
        <div className="mt-12 flex flex-col items-center gap-4 text-center">
          <Sticker id="book" size={90} />
          <p className="font-display text-2xl font-bold">Redo att prova? Det är gratis.</p>
          <a href={APP_URL}>
            <Btn tone="white" size="lg" tabIndex={-1}>
              Börja gratis <Icon name="arrow" />
            </Btn>
          </a>
        </div>
      </Section>

      <footer className="border-t border-black/5 bg-[#fffdf8] px-4 py-8 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 text-sm text-ink-soft sm:flex-row">
          <Wordmark />
          <span>
            Ett projekt av{' '}
            <a href="https://dannenagy.com" className="font-semibold hover:text-ink">
              Daniel (Danne) Nagy
            </a>{' '}
            · Play with words. Build worlds.
          </span>
          <a href={REPO_URL} className="hover:text-ink">
            Gratis · Öppen källkod
          </a>
          <a href="integritet.html" className="hover:text-ink">
            Integritetspolicy
          </a>
        </div>
      </footer>
    </div>
  )
}

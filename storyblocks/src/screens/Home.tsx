import { motion } from 'motion/react'
import { SceneSvg, Sticker, type SceneSpec } from '../art/Scene'
import { BlockLook } from '../components/WordBlock'
import { Icon, Logo, Mascot, SettingsButton, useSay } from '../components/ui'
import { AUTHORS } from '../data/authors'
import { go } from '../lib/router'
import { useSettings } from '../lib/settings'
import { sfx } from '../lib/sound'
import { getSession } from '../lib/session'
import { loadBooks } from '../lib/books'
import { AccountChip } from './Login'
import { currentStone, startStone } from './Path'
import { ALL_STONES, WORLDS } from '../data/path'
import { stonesDone } from '../lib/session'

interface GameCard {
  title: string
  desc: string
  route: string
  scene: SceneSpec
  color: string
  overlay: React.ReactNode
}

const CARDS: GameCard[] = [
  {
    title: 'Ordmagi',
    desc: 'Bygg en mening och se den hända. Lös bildgåtor och gör egna filmer!',
    route: 'ordmagi',
    color: '#8448cc',
    scene: {
      bg: 'magic',
      actors: [
        { s: 'castle', x: 590, y: 285, size: 190 },
        { s: 'dragon', x: 340, y: 225, size: 150, rot: -6 },
      ],
    },
    overlay: (
      <div className="flex gap-2">
        <BlockLook text="Draken" cls="noun" size="md" />
        <BlockLook text="flyger" cls="verb" size="md" />
        <BlockLook text="över" cls="small" size="md" />
        <BlockLook text="slottet" cls="noun" size="md" />
      </div>
    ),
  },
  {
    title: 'Bygg meningar',
    desc: 'Pussla, bygg och utveckla meningar.',
    route: 'meningar',
    color: '#4f8df5',
    scene: {
      bg: 'jungle',
      actors: [
        { s: 'dino', x: 300, y: 300, size: 280 },
        { s: 'banana', x: 520, y: 380, size: 130, rot: 10 },
      ],
    },
    overlay: (
      <div className="flex gap-2">
        <BlockLook text="Dinosaurien" cls="noun" size="md" />
        <BlockLook text="äter" cls="verb" size="md" />
        <BlockLook text="." cls="punct" size="md" />
      </div>
    ),
  },
  {
    title: 'Lek med ord',
    desc: 'Träna stavning, bokstäver och ord.',
    route: 'ord',
    color: '#ff6f91',
    scene: { bg: 'meadow', actors: [{ s: 'cat', x: 400, y: 300, size: 280 }] },
    overlay: (
      <div className="flex gap-2">
        {['k', 'a', 't', 't'].map((c, i) => (
          <BlockLook key={i} text={c} cls={c === 'a' ? 'vowel' : 'letter'} size="md" />
        ))}
      </div>
    ),
  },
  {
    title: 'Skapa en saga',
    desc: 'Bygg egna berättelser med bilder och ord.',
    route: 'saga',
    color: '#b072f0',
    scene: {
      bg: 'magic',
      actors: [
        { s: 'castle', x: 560, y: 320, size: 240 },
        { s: 'dragon', x: 230, y: 240, size: 190, rot: -8 },
        { s: 'star', x: 380, y: 90, size: 70 },
      ],
    },
    overlay: (
      <div className="flex gap-2">
        <BlockLook text="Det var en gång" cls="phrase" size="md" />
      </div>
    ),
  },
  {
    title: 'Mina böcker',
    desc: 'Läs, ändra och skriv ut dina sagor.',
    route: 'bocker',
    color: '#ff9f2e',
    scene: {
      bg: 'room',
      actors: [
        { s: 'book', x: 300, y: 330, size: 220, rot: -8 },
        { s: 'fox', x: 540, y: 330, size: 220 },
      ],
    },
    overlay: null,
  },
]

function useCardSay() {
  const sayers = {
    ordmagi: useSay('Ordmagi. Bygg en mening och se den hända. Lös bildgåtor och gör egna filmer!'),
    meningar: useSay('Bygg meningar. Pussla, bygg och utveckla meningar.'),
    ord: useSay('Lek med ord. Träna stavning, bokstäver och ord.'),
    saga: useSay('Skapa en saga. Bygg egna berättelser med bilder och ord.'),
    bocker: useSay('Mina böcker. Läs, ändra och skriv ut dina sagor.'),
  } as Record<string, ReturnType<typeof useSay>>
  return (c: GameCard) => sayers[c.route]
}

function PathCard() {
  const { settings, calm } = useSettings()
  const done = stonesDone()
  const cur = currentStone(done)
  const world = WORLDS.find((w) => w.stones.some((s) => s.id === cur?.id)) ?? WORLDS[WORLDS.length - 1]
  return (
    <section className="relative overflow-hidden rounded-[34px] bg-[#2b2f4a] p-3 text-white shadow-[var(--shadow-card)]" aria-label="Äventyrsstigen">
      <div className="grid items-center gap-4 md:grid-cols-[1.1fr_1fr]">
        <button onClick={() => go('stig')} className="relative overflow-hidden rounded-[26px] text-left" aria-label="Visa äventyrsstigen">
          <SceneSvg scene={{ bg: world.bg, actors: [{ s: world.hero, x: 560, y: 320, size: 250 }] }} animated={!calm} className="block aspect-[16/8] w-full" />
          <div className="absolute inset-x-0 bottom-0 flex gap-1.5 bg-gradient-to-t from-black/50 to-transparent p-4">
            {WORLDS.map((w) => (
              <div key={w.id} className="flex gap-1">
                {w.stones.map((s) => (
                  <span
                    key={s.id}
                    className={`h-3 w-3 rounded-full ${done.includes(s.id) ? 'bg-[#4fd18b]' : s.id === cur?.id ? 'bg-[#ffd24d] ring-2 ring-white' : 'bg-white/45'}`}
                  />
                ))}
                <span className="w-2" />
              </div>
            ))}
          </div>
        </button>
        <div className="flex flex-col gap-3 px-3 pb-3 md:px-4 md:pb-0">
          <div className="font-display text-sm font-semibold text-[#ffd24d]">Äventyrsstigen · {world.title}</div>
          <div className="font-display text-3xl font-bold leading-tight md:text-4xl">{cur ? cur.title : 'Hela stigen är klar!'}</div>
          <p className="text-white/75">
            {cur ? `Sten ${done.length + 1} av ${ALL_STONES.length} · 3 korta uppgifter` : 'Du kan spela vilken sten du vill igen.'}
          </p>
          <div className="flex flex-wrap gap-3">
            {cur && (
              <button
                onClick={() => startStone(cur, settings.supportLevel)}
                className="btn-3d flex items-center gap-2 rounded-2xl bg-gradient-to-b from-[#ffe58f] to-[#ffd24d] px-7 py-4 font-display text-2xl font-bold text-ink"
              >
                {done.length ? 'Fortsätt' : 'Börja'} <Icon name="arrow" size={26} />
              </button>
            )}
            <button onClick={() => go('stig')} className="rounded-2xl px-4 py-4 font-display text-lg font-semibold text-white/85 hover:bg-white/10">
              Visa stigen
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}

export function Home() {
  const sayCard = useCardSay()
  const { calm } = useSettings()
  const books = loadBooks()
  const paused = getSession('sentences') || getSession('words')
  return (
    <div className="min-h-full">
      <header className="flex items-center justify-between px-4 py-3 md:px-8">
        <Logo />
        <div className="flex items-center gap-2">
          <AccountChip />
          <SettingsButton />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 pb-10 md:px-8">
        <section className="mb-4 flex flex-col items-start justify-between gap-2 sm:mb-6 sm:items-center sm:gap-4 md:flex-row">
          <div>
            <h1 className="font-display text-[26px] font-bold leading-tight text-ink sm:text-4xl md:text-5xl">
              Play with words. <br className="hidden sm:inline" />
              <span className="text-[#ff8a1f]">Build worlds.</span>
            </h1>
          </div>
          <div className="flex flex-col items-start gap-3 sm:items-end">
            <Mascot text={paused ? 'Hej igen! Vill du fortsätta där du var?' : stonesDone().length ? 'Hej igen! Ska vi fortsätta på stigen?' : 'Hej! Jag heter Saga. Ska vi börja på äventyrsstigen?'} size={64} className="sm:[&_.fox-face]:h-[130px] sm:[&_.fox-face]:w-[130px] [&_button]:mb-2" />
            {paused && (
              <button
                onClick={() => (sfx.pop(), go(paused.kind === 'words' ? 'ord/spela' : 'meningar/spela'))}
                className="btn-3d flex items-center gap-3 rounded-[22px] bg-gradient-to-b from-[#fff3c4] to-[#ffe48a] px-5 py-3 text-left"
              >
                <Icon name="arrow" size={28} />
                <span>
                  <span className="block font-display text-xl font-bold">Fortsätt där du var</span>
                  <span className="block text-sm text-ink-soft">
                    {paused.label} · uppgift {paused.index + 1} av {paused.ids.length}
                  </span>
                </span>
              </button>
            )}
          </div>
        </section>

        <PathCard />

        <h2 className="mb-3 mt-10 font-display text-2xl font-bold text-ink">Eller välj fritt</h2>
        <section className="grid gap-6 md:grid-cols-2" aria-label="Spel">
          {CARDS.map((c, i) => (
            <motion.button
              key={c.route}
              {...sayCard(c)}
              initial={calm ? false : { opacity: 0, y: 30, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ delay: 0.05 + i * 0.07, type: 'spring', stiffness: 260, damping: 22 }}
              whileHover={calm ? undefined : { y: -8 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                sfx.pop()
                go(c.route)
              }}
              className={`group relative overflow-hidden rounded-[34px] bg-white p-3 text-left shadow-[var(--shadow-card)] ${c.route === 'ordmagi' ? 'md:col-span-2' : ''}`}
            >
              <div className="relative overflow-hidden rounded-[26px]">
                <SceneSvg scene={c.scene} animated={!calm} idle={!calm} className={`block w-full ${c.route === 'ordmagi' ? 'aspect-[16/8] md:aspect-[16/5]' : 'aspect-[16/8]'}`} />
                {c.route === 'ordmagi' && (
                  <span className="absolute left-3 top-3 rounded-full bg-[#ffcf3f] px-3 py-1 font-display text-sm font-bold text-ink shadow">Nytt!<span className="sr-only">. </span></span>
                )}
                {c.overlay && <div aria-hidden="true" className="absolute bottom-3 left-3 scale-90 origin-bottom-left">{c.overlay}</div>}
                {c.route === 'bocker' && books.length > 0 && (
                  <div className="absolute right-3 top-3 rounded-full bg-white/90 px-3 py-1 font-display font-semibold text-ink shadow">
                    {books.length} {books.length === 1 ? 'bok' : 'böcker'}<span className="sr-only">. </span>
                  </div>
                )}
              </div>
              <div className="flex items-center gap-3 px-3 pb-2 pt-4">
                <div>
                  <div className="font-display text-3xl font-bold text-ink">{c.title}<span className="sr-only">. </span></div>
                  <div className="text-lg text-ink-soft">{c.desc}</div>
                </div>
                <div
                  className="ml-auto grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-[#2b2f4a] text-white shadow-[0_5px_0_rgba(0,0,0,0.2)] transition-transform group-hover:translate-x-1"
                >
                  <Icon name="arrow" size={28} />
                </div>
              </div>
            </motion.button>
          ))}
        </section>

        <section className="mt-10" aria-label="Författarhemligheter">
          <div className="mb-3 flex items-end justify-between">
            <h2 className="font-display text-2xl font-bold text-ink">✨ Författarhemligheter</h2>
            <button onClick={() => go('hemligheter')} className="font-display text-lg font-semibold text-sky-deep hover:underline">
              Se alla
            </button>
          </div>
          <div className="no-scrollbar flex gap-4 overflow-x-auto pb-4">
            {AUTHORS.map((a) => (
              <button
                key={a.id}
                onClick={() => go(`hemligheter/${a.id}`)}
                className="btn-3d relative flex w-64 shrink-0 items-center gap-3 rounded-3xl bg-white p-3 text-left"
              >
                <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl" style={{ background: a.color + '33' }}>
                  <Sticker id={a.sticker} size={56} />
                </div>
                <div>
                  <div className="font-display font-bold leading-tight">{a.name}<span className="sr-only">: </span></div>
                  <div className="text-sm text-ink-soft">{a.secret}</div>
                </div>
              </button>
            ))}
          </div>
        </section>

        <footer className="mt-6 flex justify-center">
          <button onClick={() => go('larare')} className="flex items-center gap-2 rounded-full px-4 py-2 text-sm text-ink-soft/80 hover:bg-white/50">
            <Icon name="lock" size={14} /> För lärare
          </button>
        </footer>
      </main>
    </div>
  )
}

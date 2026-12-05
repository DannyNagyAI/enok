import { useState } from 'react'
import { motion } from 'motion/react'
import { SENTENCES, SENTENCE_TYPES, TYPE_INFO, type SentenceType } from '../data/sentences'
import { getSentenceExercise, loadCustom } from '../lib/custom'
import { ALL_STONES } from '../data/path'
import { SentenceBuilder } from '../components/SentenceBuilder'
import { countWords, logEntry } from '../lib/metrics'
import { Btn, Burst, Confetti, Dialog, Icon, IconBtn, Mascot, ProgressPath, TopBar, useSay } from '../components/ui'
import { Sticker } from '../art/Scene'
import { BlockLook } from '../components/WordBlock'
import { go } from '../lib/router'
import { clearSession, finishRound, getPlan, getSession, markDone, pickSentences, saveSession, seenIds, stonesDone, type Session } from '../lib/session'
import { useSettings, type SupportLevel } from '../lib/settings'
import { sfx } from '../lib/sound'
import { speak, speakSequence } from '../lib/speech'
import { tokenize, wordClass } from '../lib/words'
import { load, save } from '../lib/storage'

export function CountPicker({ value, onChange }: { value: 3 | 6; onChange: (v: 3 | 6) => void }) {
  return (
    <div className="flex items-center gap-3 rounded-3xl bg-white/70 px-4 py-2">
      <span className="font-display text-lg font-semibold text-ink-soft">Hur många uppgifter?</span>
      {([3, 6] as const).map((n) => (
        <button
          key={n}
          onClick={() => {
            sfx.tap()
            onChange(n)
          }}
          aria-pressed={value === n}
          className={`btn-3d h-12 w-14 rounded-2xl font-display text-2xl font-bold ${value === n ? 'bg-[#ffcf3f] text-ink' : 'bg-white text-ink-soft'}`}
        >
          {n}
        </button>
      ))}
    </div>
  )
}

export function TypeCard({
  title,
  short,
  icon,
  color,
  onClick,
  i,
  big,
  progress,
  badge,
}: {
  title: string
  short: string
  icon: string
  color: string
  onClick: () => void
  i: number
  big?: boolean
  progress?: { done: number; total: number }
  badge?: string
}) {
  const { calm } = useSettings()
  const say = useSay(`${title}. ${short}`)
  return (
    <motion.button
      {...say}
      initial={calm ? false : { opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: i * 0.04, type: 'spring', stiffness: 300, damping: 24 }}
      whileHover={calm ? undefined : { y: -6 }}
      whileTap={{ scale: 0.97 }}
      onClick={() => {
        sfx.pop()
        onClick()
      }}
      className={`group relative flex items-center gap-4 overflow-hidden rounded-[28px] bg-white p-4 text-left shadow-[var(--shadow-card)] ${big ? 'md:col-span-2' : ''}`}
    >
      <div className="absolute inset-y-0 left-0 w-28 rounded-r-[60px] opacity-20" style={{ background: color }} />
      <div className="relative grid h-16 w-16 shrink-0 place-items-center sm:h-24 sm:w-24">
        <Sticker id={icon} size="100%" />
      </div>
      <div className="relative min-w-0">
        {badge && (
          <span className="mb-1 inline-block rounded-full bg-[#ffcf3f] px-2.5 py-0.5 font-display text-xs font-bold text-ink shadow-[0_2px_0_rgba(0,0,0,0.12)]">{badge}<span className="sr-only">: </span></span>
        )}
        <div className="font-display text-xl font-bold leading-tight text-ink sm:text-2xl">{title}<span className="sr-only">. </span></div>
        <div className="mt-0.5 text-base text-ink-soft sm:text-lg">{short}</div>
        {progress && progress.total > 0 && (
          <div className="mt-2 flex items-center gap-1">
            <span className="sr-only"> ({progress.done} av {progress.total} gjorda)</span>
            {Array.from({ length: progress.total }, (_, k) => (
              <span key={k} className="h-2 w-2 rounded-full" style={{ background: k < progress.done ? color : '#e3e7f1' }} />
            ))}
          </div>
        )}
      </div>
      <div className="relative ml-auto grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#2b2f4a] text-white shadow-[0_4px_0_rgba(0,0,0,0.2)] transition-transform group-hover:translate-x-1">
        <Icon name="arrow" />
      </div>
    </motion.button>
  )
}

export function SentenceHub() {
  const { settings } = useSettings()
  const [count, setCount] = useState<3 | 6>(() => load('count', 3))
  const paused = getSession('sentences')
  const plan = getPlan()
  const seen = seenIds('sentences')
  const custom = loadCustom()

  const start = (types: SentenceType[], label: string, level: SupportLevel = settings.supportLevel, n: 3 | 6 = count) => {
    const s: Session = { kind: 'sentences', ids: pickSentences(types, n), index: 0, results: [], level, label, startedAt: Date.now() }
    saveSession(s)
    go('meningar/spela')
  }

  return (
    <div className="min-h-full">
      <TopBar title="Bygg meningar" onBack={() => go('')} />
      <main className="mx-auto max-w-6xl px-4 pb-16">
        <div className="flex flex-col items-center justify-between gap-4 py-2 md:flex-row">
          <Mascot text="Vad vill du bygga idag?" size={110} />
          <CountPicker
            value={count}
            onChange={(v) => {
              setCount(v)
              save('count', v)
            }}
          />
        </div>

        {(paused || plan.active) && (
          <div className="mb-6 grid gap-4 md:grid-cols-2">
            {paused && (
              <button
                onClick={() => go('meningar/spela')}
                className="btn-3d flex items-center gap-4 rounded-[28px] bg-gradient-to-b from-[#fff3c4] to-[#ffe48a] p-4 text-left"
              >
                <Sticker id="book" size={70} />
                <div>
                  <div className="font-display text-2xl font-bold">Fortsätt där du var</div>
                  <div className="text-ink-soft">
                    {paused.label} · uppgift {paused.index + 1} av {paused.ids.length}
                  </div>
                </div>
              </button>
            )}
            {plan.active && (
              <button
                onClick={() => start(plan.sentenceTypes, 'Lärarens uppdrag', plan.level, plan.count)}
                className="btn-3d flex items-center gap-4 rounded-[28px] bg-gradient-to-b from-[#e3f0ff] to-[#c6defc] p-4 text-left"
              >
                <Sticker id="star" size={70} />
                <div>
                  <div className="font-display text-2xl font-bold">Dagens uppdrag</div>
                  <div className="text-ink-soft">Från din lärare · {plan.count} uppgifter</div>
                </div>
              </button>
            )}
          </div>
        )}

        {custom.length > 0 && (
          <button
            onClick={() => {
              const ids = [...custom]
                .sort(() => Math.random() - 0.5)
                .slice(0, count)
                .map((c) => c.id)
              saveSession({ kind: 'sentences', ids, index: 0, results: [], level: settings.supportLevel, label: 'Från din lärare', startedAt: Date.now() })
              go('meningar/spela')
            }}
            className="btn-3d mb-6 flex w-full items-center gap-4 rounded-[28px] bg-gradient-to-r from-[#2b2f4a] to-[#454c7c] p-4 text-left text-white"
          >
            <span className="grid h-20 w-20 shrink-0 place-items-center rounded-2xl bg-white/10">
              <Sticker id="star" size={64} />
            </span>
            <span className="min-w-0">
              <span className="block font-display text-2xl font-bold">Från din lärare</span>
              <span className="block text-white/80">
                {custom.length} {custom.length === 1 ? 'mening' : 'meningar'} som din lärare har gjort åt dig
              </span>
            </span>
            <span className="ml-auto grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#ffd24d] text-ink">
              <Icon name="arrow" />
            </span>
          </button>
        )}
        <div className="grid gap-5 md:grid-cols-2">
          {SENTENCE_TYPES.map((t, i) => {
            const info = TYPE_INFO[t]
            const pool = SENTENCES.filter((x) => x.type === t)
            const done = pool.filter((x) => seen.has(x.id)).length
            return (
              <TypeCard
                key={t}
                i={i}
                title={info.title}
                short={info.short}
                icon={info.icon}
                color={info.color}
                progress={{ done, total: pool.length }}
                badge={i === 0 && seen.size === 0 ? 'Börja här' : undefined}
                onClick={() => start([t], info.title)}
              />
            )
          })}
          <TypeCard i={9} title="Blanda allt" short="Lite av varje – i en lugn ordning" icon="gift" color="#ff6f91" onClick={() => start(SENTENCE_TYPES, 'Blandat')} />
        </div>
      </main>
    </div>
  )
}

export function SentenceSession() {
  const [session, setSession] = useState<Session | null>(() => getSession('sentences'))
  const [pauseOpen, setPauseOpen] = useState(false)
  const [finished, setFinished] = useState<Session | null>(null)

  if (finished) return <SessionDone session={finished} again={() => go(finished.stone ? 'stig' : 'meningar')} />
  if (!session) {
    go('meningar')
    return null
  }
  const ex = getSentenceExercise(session.ids[session.index])
  if (!ex) {
    clearSession('sentences')
    go('meningar')
    return null
  }

  const update = (s: Session) => {
    setSession(s)
    saveSession(s)
  }

  const next = (sentence: string, meta?: { hints: number; tries: number }) => {
    markDone('sentences', ex.id)
    logEntry({ a: 'sentence', words: countWords(sentence), level: session.level, hints: meta?.hints ?? 0, tries: meta?.tries ?? 0, text: sentence })
    const s = { ...session, results: [...session.results, sentence], index: session.index + 1 }
    if (s.index >= s.ids.length) {
      clearSession('sentences')
      finishRound(s)
      sfx.fanfare()
      setFinished(s)
    } else update(s)
  }

  return (
    <div className="min-h-full">
      <TopBar
        title=""
        left={<IconBtn icon="pause" label="Pausa" showLabel onClick={() => setPauseOpen(true)} />}
        center={<ProgressPath total={session.ids.length} current={session.index} noun="Mening" />}
      />
      <motion.div key={ex.id} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 28 }}>
        <SentenceBuilder
          key={ex.id}
          ex={ex}
          level={session.level}
          onLevel={(l) => update({ ...session, level: l })}
          onNext={next}
          nextLabel={session.index === session.ids.length - 1 ? 'Klar!' : 'Nästa'}
        />
      </motion.div>
      <Dialog open={pauseOpen} onClose={() => setPauseOpen(false)} title="Paus">
        <div className="flex flex-col items-center gap-4 text-center">
          <Sticker id="fox" size={110} />
          <p className="font-display text-xl">Vi sparar här. Du kan fortsätta när du vill!</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Btn tone="green" onClick={() => setPauseOpen(false)}>
              Fortsätt nu
            </Btn>
            <Btn tone="white" onClick={() => go('meningar')}>
              Pausa och gå ut
            </Btn>
          </div>
        </div>
      </Dialog>
    </div>
  )
}

export function SessionDone({ session, again }: { session: Session; again: () => void }) {
  const [reading, setReading] = useState(-1)
  const isWords = session.kind === 'words'
  return (
    <div className="min-h-full">
      <TopBar onBack={() => go('')} />
      <main className="relative mx-auto flex min-h-[calc(100dvh-72px)] max-w-4xl flex-col items-center justify-center gap-6 px-4 pb-16 pt-4 text-center">
        <div className="relative">
          <Mascot text={isWords ? `Du byggde ${session.results.length} ord!` : `Du byggde ${session.results.length} ${session.results.length === 1 ? 'mening' : 'meningar'}!`} mood="happy" size={150} side="top" />
          <Burst show count={24} />
          <Confetti show />
        </div>
        {session.stone && (
          <div className="flex items-center gap-3 rounded-full bg-[#2b2f4a] py-2 pl-2 pr-5 font-display text-lg font-semibold text-white shadow-[var(--shadow-soft)]">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-b from-[#4fd18b] to-[#22a464]">
              <Icon name="check" size={20} />
            </span>
            Sten {stonesDone().length} av {ALL_STONES.length} på stigen är klar!
          </div>
        )}
        <div className="paper-card w-full rounded-[32px] p-6">
          <div className="flex flex-col gap-4">
            {session.results.map((r, i) => (
              <button
                key={i}
                onClick={() => {
                  setReading(i)
                  speak(r, { onEnd: () => setReading(-1) })
                }}
                className={`flex flex-wrap items-center justify-center gap-2 rounded-2xl p-2 transition-colors ${reading === i ? 'bg-[#fff6cf]' : 'hover:bg-white'}`}
              >
                {(isWords ? [r] : tokenize(r)).map((t, k) => (
                  <BlockLook key={k} text={t} cls={isWords ? 'noun' : wordClass(t)} size="md" />
                ))}
                <Icon name="speaker" className="ml-2 text-sky-deep" />
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          <Btn tone="blue" onClick={() => speakSequence(session.results, (i) => setReading(i), () => setReading(-1))}>
            <Icon name="speaker" /> Läs upp allt
          </Btn>
          <Btn tone="green" onClick={again}>
            {session.stone ? 'Vidare på stigen' : 'Spela igen'} <Icon name="arrow" />
          </Btn>
          <Btn tone="white" onClick={() => go('')}>
            <Icon name="home" /> Hem
          </Btn>
        </div>
      </main>
    </div>
  )
}

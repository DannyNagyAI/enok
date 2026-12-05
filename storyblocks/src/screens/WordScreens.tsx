import { motion } from 'motion/react'
import { useState } from 'react'
import { WORDS, WORD_TYPES, WORD_TYPE_INFO, type WordType } from '../data/words'
import { WordExerciseView } from '../components/WordBuilder'
import { Btn, Dialog, IconBtn, Mascot, ProgressPath, TopBar } from '../components/ui'
import { Sticker } from '../art/Scene'
import { go } from '../lib/router'
import { clearSession, finishRound, getPlan, getSession, markDone, pickWords, saveSession, seenIds, type Session } from '../lib/session'
import { sfx } from '../lib/sound'
import { load, save } from '../lib/storage'
import { CountPicker, SessionDone, TypeCard } from './SentenceScreens'

const WORD_MAP = Object.fromEntries(WORDS.map((w) => [w.id, w]))

export function WordHub() {
  const [count, setCount] = useState<3 | 6>(() => load('count', 3))
  const paused = getSession('words')
  const plan = getPlan()
  const seen = seenIds('words')
  const start = (types: WordType[], label: string, n: 3 | 6 = count) => {
    saveSession({ kind: 'words', ids: pickWords(types, n), index: 0, results: [], level: 1, label, startedAt: Date.now() })
    go('ord/spela')
  }
  return (
    <div className="min-h-full">
      <TopBar title="Lek med ord" onBack={() => go('')} />
      <main className="mx-auto max-w-6xl px-4 pb-16">
        <div className="flex flex-col items-center justify-between gap-4 py-2 md:flex-row">
          <Mascot text="Vilken ordlek vill du spela?" size={110} />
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
              <button onClick={() => go('ord/spela')} className="btn-3d flex items-center gap-4 rounded-[28px] bg-gradient-to-b from-[#fff3c4] to-[#ffe48a] p-4 text-left">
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
              <button onClick={() => start(plan.wordTypes, 'Lärarens uppdrag', plan.count)} className="btn-3d flex items-center gap-4 rounded-[28px] bg-gradient-to-b from-[#e3f0ff] to-[#c6defc] p-4 text-left">
                <Sticker id="star" size={70} />
                <div>
                  <div className="font-display text-2xl font-bold">Dagens uppdrag</div>
                  <div className="text-ink-soft">Från din lärare · {plan.count} uppgifter</div>
                </div>
              </button>
            )}
          </div>
        )}
        <div className="grid gap-5 md:grid-cols-2">
          {WORD_TYPES.map((t, i) => {
            const info = WORD_TYPE_INFO[t]
            const pool = WORDS.filter((x) => x.type === t)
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
          <TypeCard i={7} title="Blanda allt" short="Lite av varje" icon="gift" color="#ff6f91" onClick={() => start(WORD_TYPES, 'Blandat')} />
        </div>
      </main>
    </div>
  )
}

export function WordSession() {
  const [session, setSession] = useState<Session | null>(() => getSession('words'))
  const [pauseOpen, setPauseOpen] = useState(false)
  const [finished, setFinished] = useState<Session | null>(null)
  if (finished) return <SessionDone session={finished} again={() => go(finished.stone ? 'stig' : 'ord')} />
  if (!session) {
    go('ord')
    return null
  }
  const ex = WORD_MAP[session.ids[session.index]]
  const next = (w: string) => {
    markDone('words', ex.id)
    const s = { ...session, results: [...session.results, w], index: session.index + 1 }
    if (s.index >= s.ids.length) {
      clearSession('words')
      finishRound(s)
      sfx.fanfare()
      setFinished(s)
    } else {
      setSession(s)
      saveSession(s)
    }
  }
  return (
    <div className="min-h-full">
      <TopBar
        title=""
        left={<IconBtn icon="pause" label="Pausa" showLabel onClick={() => setPauseOpen(true)} />}
        center={<ProgressPath total={session.ids.length} current={session.index} noun="Ord" />}
      />
      <motion.div key={ex.id} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 28 }}>
        <WordExerciseView key={ex.id} ex={ex} onSolved={next} />
      </motion.div>
      <Dialog open={pauseOpen} onClose={() => setPauseOpen(false)} title="Paus">
        <div className="flex flex-col items-center gap-4 text-center">
          <Sticker id="fox" size={110} />
          <p className="font-display text-xl">Vi sparar här. Du kan fortsätta när du vill!</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Btn tone="green" onClick={() => setPauseOpen(false)}>
              Fortsätt nu
            </Btn>
            <Btn tone="white" onClick={() => go('ord')}>
              Pausa och gå ut
            </Btn>
          </div>
        </div>
      </Dialog>
    </div>
  )
}

import { useState } from 'react'
import { WordWorld } from '../components/WordWorld'
import { FilmMaker } from '../components/WordFilm'
import { Btn, Confetti, FeedbackSheet, Icon, TopBar, praise } from '../components/ui'
import { go } from '../lib/router'
import { sfx } from '../lib/sound'
import { load, save } from '../lib/storage'
import { stopSpeaking } from '../lib/speech'
import { MISSIONS, makeRiddle, riddleLevel, type WorldState } from '../lib/wordworld'

type Mode = 'uppdrag' | 'gata' | 'fri' | 'film'

const MODES: { id: Mode; label: string; icon: string }[] = [
  { id: 'uppdrag', label: 'Uppdrag', icon: '🎯' },
  { id: 'gata', label: 'Bildgåta', icon: '🔍' },
  { id: 'fri', label: 'Fri lek', icon: '✨' },
  { id: 'film', label: 'Ordfilm', icon: '🎬' },
]

export function WordWorldScreen() {
  const [done, setDone] = useState<string[]>(() => load<string[]>('ordmagi:done', []))
  const firstOpen = MISSIONS.findIndex((m) => !done.includes(m.id))
  const [mode, setMode] = useState<Mode>(() => load<Mode>('ordmagi:mode', firstOpen < 0 ? 'fri' : 'uppdrag'))
  const [index, setIndex] = useState(firstOpen < 0 ? 0 : firstOpen)
  const [riddlesSolved, setRiddlesSolved] = useState(() => load<number>('ordmagi:riddles', 0))
  const [riddle, setRiddle] = useState<WorldState>(() => makeRiddle(riddleLevel(load<number>('ordmagi:riddles', 0))))
  const [solved, setSolved] = useState<null | 'mission' | 'riddle'>(null)
  const [cheer, setCheer] = useState('Snyggt!')
  const [round, setRound] = useState(0)
  const mission = MISSIONS[index]
  const last = index === MISSIONS.length - 1
  const level = riddleLevel(riddlesSolved)

  const celebrate = (kind: 'mission' | 'riddle') => {
    sfx.fanfare()
    setCheer(praise())
    setSolved(kind)
  }

  const onMission = () => {
    const next = done.includes(mission.id) ? done : [...done, mission.id]
    setDone(next)
    save('ordmagi:done', next)
    celebrate('mission')
  }

  const onRiddle = () => {
    const n = riddlesSolved + 1
    setRiddlesSolved(n)
    save('ordmagi:riddles', n)
    celebrate('riddle')
  }

  const newRiddle = (lv = level) => {
    setRiddle(makeRiddle(lv, Math.random, riddle))
    setRound((r) => r + 1)
  }

  const next = () => {
    const kind = solved
    setSolved(null)
    if (kind === 'riddle') return newRiddle(riddleLevel(riddlesSolved))
    if (last) switchMode('fri')
    else {
      setIndex(index + 1)
      setRound((r) => r + 1)
    }
  }

  const switchMode = (m: Mode) => {
    sfx.tap()
    stopSpeaking()
    setSolved(null)
    setMode(m)
    save('ordmagi:mode', m)
    setRound((r) => r + 1)
  }

  return (
    <div className="flex min-h-full flex-col">
      <TopBar title="" onBack={() => go('')} />
      <main className="mx-auto w-full max-w-[1180px] flex-1 px-3 pb-28 sm:px-4 md:px-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">
            Ordmagi <span className="text-[#8448cc]">– orden styr världen</span>
          </h1>
          <div className="grid w-full grid-cols-4 gap-1 rounded-2xl bg-white/80 p-1 shadow-[0_3px_0_rgba(0,0,0,0.1)] sm:w-auto" role="radiogroup" aria-label="Spelsätt">
            {MODES.map((m) => (
              <button
                key={m.id}
                role="radio"
                aria-checked={mode === m.id}
                onClick={() => mode !== m.id && switchMode(m.id)}
                className={`flex flex-col items-center gap-0.5 rounded-xl px-2 py-1.5 font-display text-[13px] font-semibold leading-none sm:flex-row sm:gap-1.5 sm:px-3 sm:py-2 sm:text-base ${
                  mode === m.id ? 'bg-[#ffcf3f] text-ink shadow-inner' : 'text-ink-soft hover:bg-white'
                }`}
              >
                <span aria-hidden className="text-lg leading-none sm:text-base">
                  {m.icon}
                </span>
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {mode === 'uppdrag' && (
          <>
            <div className="mb-2 flex items-center gap-1.5" role="img" aria-label={`Uppdrag ${index + 1} av ${MISSIONS.length}`}>
              {MISSIONS.map((m, i) => (
                <span key={m.id} className={`h-2.5 rounded-full transition-all ${i === index ? 'w-6 bg-[#ffcf3f]' : done.includes(m.id) ? 'w-2.5 bg-[#34c47c]' : 'w-2.5 bg-white'}`} />
              ))}
            </div>
            <WordWorld key={`m${index}-${round}`} mission={mission} onSolved={onMission} />
          </>
        )}
        {mode === 'gata' && (
          <>
            <div className="mb-2 flex flex-wrap items-center gap-2 font-display text-sm font-semibold text-ink-soft">
              <span className="rounded-full bg-white/80 px-3 py-1">
                Gåta {riddlesSolved + 1} · Nivå {level} av 4
              </span>
              <button onClick={() => (sfx.tap(), newRiddle())} className="rounded-full px-3 py-1 hover:bg-white/60">
                Ny gåta
              </button>
            </div>
            <WordWorld key={`g${round}`} riddle={riddle} onSolved={onRiddle} />
          </>
        )}
        {mode === 'fri' && <WordWorld key={`fri-${round}`} />}
        {mode === 'film' && <FilmMaker key={`film-${round}`} />}
      </main>
      <Confetti show={!!solved} />
      <FeedbackSheet
        open={!!solved}
        tone="success"
        title={solved === 'riddle' ? `${cheer} Bilderna är likadana!` : `${cheer} Du fick det att hända!`}
        text={
          solved === 'riddle'
            ? riddleLevel(riddlesSolved) > riddleLevel(riddlesSolved - 1)
              ? 'Nu blir gåtorna lite svårare!'
              : 'Du läste bilden med ord.'
            : last
              ? 'Alla uppdrag är klara. Nu får du hitta på helt själv!'
              : 'Orden styrde bilden. Redo för nästa?'
        }
      >
        <Btn tone="green" onClick={next}>
          {solved === 'riddle' ? 'Nästa gåta' : last ? 'Fri lek' : 'Nästa uppdrag'} <Icon name="arrow" />
        </Btn>
      </FeedbackSheet>
    </div>
  )
}

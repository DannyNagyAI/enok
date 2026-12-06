import { useState } from 'react'
import { WordWorld } from '../components/WordWorld'
import { FilmMaker } from '../components/WordFilm'
import { Btn, Confetti, FeedbackSheet, Icon, TopBar, praise } from '../components/ui'
import { go } from '../lib/router'
import { sfx } from '../lib/sound'
import { load, save } from '../lib/storage'
import { stopSpeaking } from '../lib/speech'
import { MISSIONS, makeRiddle, riddleLevel, type WorldState } from '../lib/wordworld'
import { WordLangContext, isLang, type Lang } from '../lib/wordworld-lang'
import { LangPicker } from '../components/LangPicker'
import { logEntry } from '../lib/metrics'

type Mode = 'uppdrag' | 'gata' | 'fri' | 'film'

const MODES: { id: Mode; icon: string }[] = [
  { id: 'uppdrag', icon: '🎯' },
  { id: 'gata', icon: '🔍' },
  { id: 'fri', icon: '✨' },
  { id: 'film', icon: '🎬' },
]

const SCREEN: Record<Lang, {
  modes: Record<Mode, string>
  tagline: string
  modesLabel: string
  missionOf: (i: number, n: number) => string
  riddleOf: (n: number, lv: number) => string
  newRiddle: string
  riddleWin: string
  missionWin: string
  harder: string
  readPic: string
  allDone: string
  ready: string
  nextRiddle: string
  free: string
  nextMission: string
}> = {
  sv: {
    modes: { uppdrag: 'Uppdrag', gata: 'Bildgåta', fri: 'Fri lek', film: 'Ordfilm' },
    tagline: '– orden styr världen', modesLabel: 'Spelsätt',
    missionOf: (i, n) => `Uppdrag ${i} av ${n}`, riddleOf: (n, lv) => `Gåta ${n} · Nivå ${lv} av 4`, newRiddle: 'Ny gåta',
    riddleWin: 'Bilderna är likadana!', missionWin: 'Du fick det att hända!', harder: 'Nu blir gåtorna lite svårare!', readPic: 'Du läste bilden med ord.',
    allDone: 'Alla uppdrag är klara. Nu får du hitta på helt själv!', ready: 'Orden styrde bilden. Redo för nästa?',
    nextRiddle: 'Nästa gåta', free: 'Fri lek', nextMission: 'Nästa uppdrag',
  },
  nb: {
    modes: { uppdrag: 'Oppdrag', gata: 'Bildegåte', fri: 'Fri lek', film: 'Ordfilm' },
    tagline: '– ordene styrer verden', modesLabel: 'Spillmåte',
    missionOf: (i, n) => `Oppdrag ${i} av ${n}`, riddleOf: (n, lv) => `Gåte ${n} · Nivå ${lv} av 4`, newRiddle: 'Ny gåte',
    riddleWin: 'Bildene er like!', missionWin: 'Du fikk det til å skje!', harder: 'Nå blir gåtene litt vanskeligere!', readPic: 'Du leste bildet med ord.',
    allDone: 'Alle oppdragene er ferdige. Nå kan du finne på helt selv!', ready: 'Ordene styrte bildet. Klar for neste?',
    nextRiddle: 'Neste gåte', free: 'Fri lek', nextMission: 'Neste oppdrag',
  },
  en: {
    modes: { uppdrag: 'Missions', gata: 'Riddles', fri: 'Free play', film: 'Word film' },
    tagline: '– words move the world', modesLabel: 'Game mode',
    missionOf: (i, n) => `Mission ${i} of ${n}`, riddleOf: (n, lv) => `Riddle ${n} · Level ${lv} of 4`, newRiddle: 'New riddle',
    riddleWin: 'The pictures match!', missionWin: 'You made it happen!', harder: 'Now the riddles get a little harder!', readPic: 'You read the picture with words.',
    allDone: 'All missions are done. Now you can make up your own!', ready: 'Your words moved the picture. Ready for the next one?',
    nextRiddle: 'Next riddle', free: 'Free play', nextMission: 'Next mission',
  },
}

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
  const [lang, setLangState] = useState<Lang>(() => {
    const l = load<string>('ordmagi:lang', 'sv')
    return isLang(l) ? l : 'sv'
  })
  const setLang = (l: Lang) => {
    setLangState(l)
    save('ordmagi:lang', l)
  }
  const T = SCREEN[lang]
  const mission = MISSIONS[index]
  const last = index === MISSIONS.length - 1
  const level = riddleLevel(riddlesSolved)

  const celebrate = (kind: 'mission' | 'riddle') => {
    sfx.fanfare()
    const other = { nb: ['Bra jobba!', 'Kjempebra!', 'Supert!'], en: ['Great job!', 'Brilliant!', 'Awesome!'] }
    setCheer(lang === 'sv' ? praise() : other[lang][Math.floor(Math.random() * 3)])
    setSolved(kind)
  }

  const onMission = (meta: { hints: number; words: number }) => {
    logEntry({ a: 'ordmagi-mission', words: meta.words, hints: meta.hints, tries: 0 })
    const next = done.includes(mission.id) ? done : [...done, mission.id]
    setDone(next)
    save('ordmagi:done', next)
    celebrate('mission')
  }

  const onRiddle = (meta: { hints: number; words: number }) => {
    logEntry({ a: 'ordmagi-riddle', words: meta.words, level, hints: meta.hints, tries: 0 })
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
    <WordLangContext.Provider value={lang}>
    <div className="flex min-h-full flex-col">
      <TopBar title="" onBack={() => go('')} />
      <main className="mx-auto w-full max-w-[1180px] flex-1 px-3 pb-28 sm:px-4 md:px-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">
            Ordmagi <span className="text-[#8448cc]">{T.tagline}</span>
          </h1>
          <LangPicker lang={lang} onChange={setLang} className="order-last sm:order-none" />
          <div className="grid w-full grid-cols-4 gap-1 rounded-2xl bg-white/45 p-1 sm:w-auto" role="radiogroup" aria-label={T.modesLabel}>
            {MODES.map((m) => (
              <button
                key={m.id}
                role="radio"
                aria-checked={mode === m.id}
                onClick={() => mode !== m.id && switchMode(m.id)}
                className={`flex flex-col items-center gap-0.5 rounded-xl px-2 py-1.5 font-display text-[13px] font-semibold leading-none sm:flex-row sm:gap-1.5 sm:px-3 sm:py-2 sm:text-base ${
                  mode === m.id ? 'bg-white text-ink shadow-[0_3px_0_rgba(0,0,0,0.1)]' : 'text-ink-soft/80 hover:bg-white/60'
                }`}
              >
                <span aria-hidden className="text-lg leading-none sm:text-base">
                  {m.icon}
                </span>
                {T.modes[m.id]}
              </button>
            ))}
          </div>
        </div>

        {mode === 'uppdrag' && (
          <>
            <div className="mb-2 flex items-center gap-1.5" role="img" aria-label={T.missionOf(index + 1, MISSIONS.length)}>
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
                {T.riddleOf(riddlesSolved + 1, level)}
              </span>
              <button onClick={() => (sfx.tap(), newRiddle())} className="rounded-full px-3 py-1 hover:bg-white/60">
                {T.newRiddle}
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
        title={solved === 'riddle' ? `${cheer} ${T.riddleWin}` : `${cheer} ${T.missionWin}`}
        text={
          solved === 'riddle'
            ? riddleLevel(riddlesSolved) > riddleLevel(riddlesSolved - 1)
              ? T.harder
              : T.readPic
            : last
              ? T.allDone
              : T.ready
        }
      >
        <Btn tone="green" onClick={next}>
          {solved === 'riddle' ? T.nextRiddle : last ? T.free : T.nextMission} <Icon name="arrow" />
        </Btn>
      </FeedbackSheet>
    </div>
    </WordLangContext.Provider>
  )
}

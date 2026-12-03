import { useState } from 'react'
import { WordWorld } from '../components/WordWorld'
import { Btn, Confetti, FeedbackSheet, Icon, TopBar, praise } from '../components/ui'
import { go } from '../lib/router'
import { sfx } from '../lib/sound'
import { load, save } from '../lib/storage'
import { MISSIONS } from '../lib/wordworld'

type Mode = 'uppdrag' | 'fri'

export function WordWorldScreen() {
  const [done, setDone] = useState<string[]>(() => load<string[]>('ordmagi:done', []))
  const firstOpen = MISSIONS.findIndex((m) => !done.includes(m.id))
  const [mode, setMode] = useState<Mode>(firstOpen < 0 ? 'fri' : 'uppdrag')
  const [index, setIndex] = useState(firstOpen < 0 ? 0 : firstOpen)
  const [solved, setSolved] = useState(false)
  const [cheer, setCheer] = useState('Snyggt!')
  const [round, setRound] = useState(0)
  const mission = MISSIONS[index]
  const last = index === MISSIONS.length - 1

  const onSolved = () => {
    sfx.fanfare()
    const next = done.includes(mission.id) ? done : [...done, mission.id]
    setDone(next)
    save('ordmagi:done', next)
    setCheer(praise())
    setSolved(true)
  }

  const nextMission = () => {
    setSolved(false)
    if (last) {
      setMode('fri')
    } else {
      setIndex(index + 1)
    }
    setRound((r) => r + 1)
  }

  const switchMode = (m: Mode) => {
    sfx.tap()
    setSolved(false)
    setMode(m)
    setRound((r) => r + 1)
  }

  return (
    <div className="flex min-h-full flex-col">
      <TopBar
        title=""
        onBack={() => go('')}
        center={
          <div className="flex rounded-2xl bg-white/80 p-1 shadow-[0_3px_0_rgba(0,0,0,0.1)]" role="radiogroup" aria-label="Spelsätt">
            {(
              [
                ['uppdrag', 'Uppdrag'],
                ['fri', 'Fri lek'],
              ] as const
            ).map(([m, label]) => (
              <button
                key={m}
                role="radio"
                aria-checked={mode === m}
                onClick={() => mode !== m && switchMode(m)}
                className={`rounded-xl px-3 py-2 font-display text-base font-semibold sm:px-4 ${mode === m ? 'bg-[#ffcf3f] text-ink shadow-inner' : 'text-ink-soft hover:bg-white'}`}
              >
                {label}
              </button>
            ))}
          </div>
        }
      />
      <main className="mx-auto w-full max-w-[1180px] flex-1 px-3 pb-28 sm:px-4 md:px-6">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">
            Ordmagi <span className="text-[#8448cc]">– orden styr världen</span>
          </h1>
          {mode === 'uppdrag' && (
            <div className="flex items-center gap-1.5" role="img" aria-label={`Uppdrag ${index + 1} av ${MISSIONS.length}`}>
              {MISSIONS.map((m, i) => (
                <span
                  key={m.id}
                  className={`h-2.5 rounded-full transition-all ${i === index ? 'w-6 bg-[#ffcf3f]' : done.includes(m.id) ? 'w-2.5 bg-[#34c47c]' : 'w-2.5 bg-white'}`}
                />
              ))}
            </div>
          )}
        </div>
        {mode === 'uppdrag' ? (
          <WordWorld key={`m${index}-${round}`} mission={mission} onSolved={onSolved} />
        ) : (
          <WordWorld key={`fri-${round}`} />
        )}
      </main>
      <Confetti show={solved} />
      <FeedbackSheet
        open={solved}
        tone="success"
        title={`${cheer} Du fick det att hända!`}
        text={last ? 'Alla uppdrag är klara. Nu får du hitta på helt själv!' : 'Orden styrde bilden. Redo för nästa?'}
      >
        <Btn tone="green" onClick={nextMission}>
          {last ? 'Fri lek' : 'Nästa uppdrag'} <Icon name="arrow" />
        </Btn>
      </FeedbackSheet>
    </div>
  )
}

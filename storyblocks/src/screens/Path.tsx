import { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { SceneSvg, Sticker } from '../art/Scene'
import { Icon, Mascot, TopBar } from '../components/ui'
import { ALL_STONES, WORLDS, type Stone } from '../data/path'
import { go } from '../lib/router'
import { saveSession, stonesDone } from '../lib/session'
import { useSettings } from '../lib/settings'
import { sfx } from '../lib/sound'
import { speak } from '../lib/speech'

/** Horizontal offsets (in % of the lane) that make the path wind gently. */
const WIND = [0, 22, 30, 14, -14, -28, -20, 0]
const ROW = 156

export function currentStone(done = stonesDone()): Stone | null {
  return ALL_STONES.find((s) => !done.includes(s.id)) ?? null
}

export function startStone(stone: Stone, level: 1 | 2 | 3 | 4) {
  sfx.pop()
  saveSession({ kind: stone.kind, ids: stone.ids, index: 0, results: [], level, label: stone.title, startedAt: Date.now(), stone: stone.id })
  go(stone.kind === 'words' ? 'ord/spela' : 'meningar/spela')
}

function StoneButton({ stone, state, onLocked }: { stone: Stone; state: 'done' | 'current' | 'locked'; onLocked: () => void }) {
  const { settings, calm } = useSettings()
  const [wiggle, setWiggle] = useState(0)
  const look =
    state === 'done'
      ? 'bg-gradient-to-b from-[#4fd18b] to-[#22a464] shadow-[0_6px_0_#0e6a40]'
      : state === 'current'
        ? 'bg-white shadow-[0_6px_0_#c7cde0] ring-[6px] ring-[#ffd24d]'
        : 'bg-[#e9ecf4] shadow-[0_6px_0_#cfd4e3]'
  return (
    <motion.button
      data-stone={stone.id}
      aria-label={`${stone.title}${state === 'done' ? ', klar' : state === 'locked' ? ', låst' : ', nästa'}`}
      onClick={() => {
        if (state === 'locked') {
          sfx.hmm()
          setWiggle((w) => w + 1)
          onLocked()
          return
        }
        startStone(stone, settings.supportLevel)
      }}
      key={wiggle}
      animate={wiggle ? { rotate: [0, -8, 8, -5, 0] } : state === 'current' && !calm ? { scale: [1, 1.06, 1] } : {}}
      transition={state === 'current' && !wiggle ? { duration: 2, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.5 }}
      whileTap={{ scale: 0.94, y: 4 }}
      className={`relative grid h-[88px] w-[88px] place-items-center rounded-full ${look}`}
    >
      <span className={state === 'locked' ? 'opacity-35 grayscale' : ''}>
        <Sticker id={stone.icon} size={58} />
      </span>
      {state === 'done' && (
        <span className="absolute -right-1 -top-1 grid h-8 w-8 place-items-center rounded-full bg-white text-[#168552] shadow">
          <Icon name="check" size={18} />
        </span>
      )}
      {state === 'locked' && (
        <span className="absolute -right-1 -top-1 grid h-8 w-8 place-items-center rounded-full bg-white text-ink-soft shadow">
          <Icon name="lock" size={15} />
        </span>
      )}
    </motion.button>
  )
}

export function PathScreen() {
  const done = stonesDone()
  const current = currentStone(done)
  const [msg, setMsg] = useState(current ? `Nästa sten: ${current.title}. Tryck på den!` : 'Du har gått hela stigen! Vilken resa!')
  const lane = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = current && document.querySelector(`[data-stone="${current.id}"]`)
    if (el) setTimeout(() => el.scrollIntoView({ block: 'center', behavior: 'smooth' }), 350)
  }, [current])

  let n = 0
  return (
    <div className="min-h-full">
      <TopBar title="Äventyrsstigen" onBack={() => go('')} />
      <main className="mx-auto max-w-xl px-4 pb-24" ref={lane}>
        <div className="mb-4 flex justify-center">
          <Mascot text={msg} size={64} className="[&_button]:mb-2" />
        </div>
        {WORLDS.map((w, wi) => {
          const doneHere = w.stones.filter((s) => done.includes(s.id)).length
          return (
            <section key={w.id} className="mb-10" aria-label={`Värld ${wi + 1}: ${w.title}`}>
              <div className="relative overflow-hidden rounded-[28px] border-[5px] border-white shadow-[var(--shadow-card)]">
                <SceneSvg scene={{ bg: w.bg, actors: [{ s: w.hero, x: 640, y: 330, size: 260 }] }} animated={false} className="block aspect-[16/6] w-full" />
                <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/45 to-transparent p-4 text-white">
                  <div className="font-display text-sm font-semibold opacity-90">Värld {wi + 1}</div>
                  <div className="flex items-end justify-between">
                    <div className="font-display text-3xl font-bold drop-shadow">{w.title}</div>
                    <div className="rounded-full bg-white/90 px-3 py-1 font-display text-sm font-semibold text-ink">
                      {doneHere} av {w.stones.length}
                    </div>
                  </div>
                </div>
              </div>

              <div className="relative mt-6" style={{ height: w.stones.length * ROW }}>
                {/* dotted road */}
                <svg className="absolute inset-0 h-full w-full" viewBox={`0 0 100 ${w.stones.length * ROW}`} preserveAspectRatio="none" aria-hidden>
                  <polyline
                    points={w.stones.map((_, i) => `${50 + WIND[(n + i) % WIND.length]},${i * ROW + 44}`).join(' ')}
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray="2 16"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
                {w.stones.map((s, i) => {
                  const off = WIND[(n + i) % WIND.length]
                  const state = done.includes(s.id) ? 'done' : current?.id === s.id ? 'current' : 'locked'
                  return (
                    <div key={s.id} className="absolute flex w-40 flex-col items-center gap-1.5" style={{ top: i * ROW, left: `calc(${50 + off}% - 80px)` }}>
                      <StoneButton
                        stone={s}
                        state={state}
                        onLocked={() => {
                          const t = 'Gör den lysande stenen först – den här väntar på dig sen!'
                          setMsg(t)
                          speak(t)
                        }}
                      />
                      <span className={`text-center font-display text-[15px] font-semibold leading-tight ${state === 'locked' ? 'text-ink-soft/70' : 'text-ink'}`}>{s.title}</span>
                      {state === 'current' && (
                        <>
                          <span className="rounded-full bg-[#2b2f4a] px-3 py-0.5 font-display text-xs font-bold text-white shadow">Börja här</span>
                          {/* Saga waits beside the next stone */}
                          <span className={`pointer-events-none absolute top-2 ${off >= 0 ? '-left-12' : '-right-12'}`} aria-hidden>
                            <Sticker id="fox" size={64} style={{ transform: off >= 0 ? undefined : 'scaleX(-1)' }} />
                          </span>
                        </>
                      )}
                    </div>
                  )
                })}
                {(() => {
                  n += w.stones.length
                  return null
                })()}
              </div>
            </section>
          )
        })}
        {!current && (
          <div className="paper-card flex flex-col items-center gap-3 rounded-[28px] p-6 text-center">
            <Sticker id="trophy" size={110} />
            <div className="font-display text-2xl font-bold">Du har gått hela stigen!</div>
            <p className="text-ink-soft">Spela vilken sten du vill igen, eller skriv en egen saga.</p>
          </div>
        )}
      </main>
    </div>
  )
}

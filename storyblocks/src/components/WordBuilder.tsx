import { useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  pointerWithin,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
} from '@dnd-kit/core'
import { AnimatePresence, LayoutGroup, motion } from 'motion/react'
import type { WordExercise } from '../data/words'
import { VOWELS } from '../data/words'
import { Sticker } from '../art/Scene'
import { STICKER_MAP } from '../art/stickers'
import { BlockLook } from './WordBlock'
import { Btn, Burst, Confetti, FeedbackSheet, Icon, IconBtn, Mascot, NextPulse, praise } from './ui'
import { shuffle } from '../lib/storage'
import { sfx } from '../lib/sound'
import { speak } from '../lib/speech'
import { useSettings } from '../lib/settings'

const magnetic: CollisionDetection = (args) => {
  const within = pointerWithin(args)
  if (within.length) return within
  const closest = closestCenter(args)
  const best = closest[0]
  if (!best) return []
  const rect = args.droppableRects.get(best.id)
  const c = args.collisionRect
  if (!rect) return []
  return Math.hypot(rect.left + rect.width / 2 - (c.left + c.width / 2), rect.top + rect.height / 2 - (c.top + c.height / 2)) < 120 ? [best] : []
}

const letterCls = (t: string) => (t.length > 1 ? 'noun' : VOWELS.has(t.toLowerCase()) ? 'vowel' : 'letter')

interface Tile {
  id: string
  text: string
  locked?: boolean
}

function DragTile({ tile, onActivate, state, size = 'xl' }: { tile: Tile; onActivate: () => void; state?: 'ok' | 'off' | 'hint' | 'reading'; size?: 'lg' | 'xl' }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: tile.id, disabled: !!tile.locked })
  return (
    <motion.div
      layoutId={tile.id}
      animate={state === 'off' ? { rotate: [0, -5, 5, -3, 0] } : state === 'ok' ? { y: [0, -12, 0] } : {}}
      transition={{ type: 'spring', stiffness: 500, damping: 20 }}
    >
      <BlockLook
        ref={setNodeRef}
        text={tile.text}
        cls={letterCls(tile.text)}
        size={size}
        state={isDragging ? 'ghost' : state}
        aria-label={tile.text}
        {...attributes}
        {...listeners}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            onActivate()
          } else listeners?.onKeyDown?.(e)
        }}
        onClick={() => (tile.locked ? speak(tile.text) : onActivate())}
        className={`touch-none ${tile.locked ? 'cursor-default' : 'cursor-grab'}`}
        style={tile.locked ? { filter: 'saturate(0.7)' } : undefined}
      />
    </motion.div>
  )
}

function TileSlot({ i, children, filled }: { i: number; children?: ReactNode; filled: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id: `slot-${i}` })
  return (
    <motion.div
      ref={setNodeRef}
      animate={{ scale: isOver ? 1.1 : 1 }}
      className={`grid min-h-[68px] min-w-[60px] place-items-center rounded-[18px] sm:min-h-[86px] sm:min-w-[80px] sm:rounded-[20px] ${filled ? '' : 'dashed-slot bg-white/60'} ${isOver ? 'bg-[#fff6cf] shadow-[0_0_0_4px_#ffcf3f]' : ''}`}
    >
      {children}
    </motion.div>
  )
}

function TileTray({ children }: { children: ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: 'tray' })
  return (
    <div ref={setNodeRef} className={`flex min-h-[84px] flex-wrap items-center justify-center gap-2.5 rounded-[24px] p-3 sm:min-h-[110px] sm:gap-4 sm:rounded-[28px] sm:p-4 ${isOver ? 'bg-white/70' : 'bg-white/35'}`}>
      {children}
    </div>
  )
}

/* ================================================================== */
/*  Slot board: spell, listen, missingLetter, compound                  */
/* ================================================================== */

function SlotBoard({ ex, onSolved }: { ex: WordExercise; onSolved: (word: string) => void }) {
  const { calm } = useSettings()
  const target = useMemo(() => {
    if (ex.type === 'compound') return ex.parts!
    return ex.word!.split('')
  }, [ex])

  const init = () => {
    const tiles: Record<string, Tile> = {}
    let n = 0
    const add = (text: string, locked = false) => {
      const id = `${ex.id}-t${n++}`
      tiles[id] = { id, text, locked }
      return id
    }
    let slots: (string | null)[] = []
    let tray: string[] = []
    if (ex.type === 'missingLetter') {
      slots = target.map((ch, i) => (i === ex.gap ? null : add(ch, true)))
      tray = shuffle(ex.options!.map((o) => add(o)))
    } else if (ex.type === 'compound') {
      slots = [null, null]
      tray = shuffle(ex.options!.map((o) => add(o)))
    } else {
      slots = target.map(() => null)
      tray = shuffle([...target, ...(ex.extraLetters ?? [])].map((c) => add(c)))
    }
    return { tiles, slots, tray }
  }

  const [st, setSt] = useState(init)
  const [marks, setMarks] = useState<Record<string, 'ok' | 'off'>>({})
  const [done, setDone] = useState(false)
  const [active, setActive] = useState<string | null>(null)
  const [msg, setMsg] = useState(ex.prompt)
  const [mood, setMood] = useState<'idle' | 'happy' | 'think'>('idle')
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space'] } }),
  )
  const hidden = ex.type === 'listen' && !done

  useEffect(() => {
    if (ex.type === 'listen') setTimeout(() => speak(ex.word!, { force: true }), 700)
  }, [ex])

  const place = (id: string, i: number) => {
    setSt((s) => {
      const slots = [...s.slots]
      let tray = [...s.tray]
      const occ = slots[i]
      if (occ && s.tiles[occ].locked) return s
      const from = slots.indexOf(id)
      if (from >= 0) {
        slots[from] = occ
        slots[i] = id
      } else {
        slots[i] = id
        tray = tray.filter((t) => t !== id)
        if (occ) tray.push(occ)
      }
      return { ...s, slots, tray }
    })
    setMarks({})
    sfx.snap()
    speak(st.tiles[id].text)
  }
  const back = (id: string) => {
    if (st.tiles[id].locked) return
    sfx.unsnap()
    setSt((s) => ({ ...s, slots: s.slots.map((x) => (x === id ? null : x)), tray: [...s.tray, id] }))
    setMarks({})
  }

  const word = st.slots.map((id) => (id ? st.tiles[id].text : '')).join('')
  const filled = st.slots.every(Boolean)

  useEffect(() => {
    if (!filled || done) return
    const t = setTimeout(() => {
      const want = target.join('')
      if (word === want) {
        setDone(true)
        setMood('happy')
        sfx.success()
        setMsg(praise())
        setTimeout(() => speak(ex.word!), 900)
      } else {
        sfx.hmm()
        setMood('think')
        const m: Record<string, 'ok' | 'off'> = {}
        st.slots.forEach((id, i) => id && !st.tiles[id].locked && (m[id] = st.tiles[id].text === target[i] ? 'ok' : 'off'))
        setMarks(m)
        setMsg(ex.type === 'missingLetter' ? 'Nästan! Säg ordet högt och lyssna.' : 'Nästan! De gula vill flytta.')
      }
    }, 400)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [st])

  const hint = () => {
    sfx.sparkle()
    for (let i = 0; i < target.length; i++) {
      const id = st.slots[i]
      if (id && st.tiles[id].text === target[i]) continue
      const cand = st.tray.find((t) => st.tiles[t].text === target[i]) ?? st.slots.find((s, k) => s && k !== i && st.tiles[s].text === target[i] && st.tiles[s].text !== target[k])
      if (cand) place(cand, i)
      setMsg('Där! Jag hjälpte dig.')
      return
    }
  }

  const onEnd = (e: DragEndEvent) => {
    setActive(null)
    const id = String(e.active.id)
    const over = e.over ? String(e.over.id) : null
    if (!over) return
    if (over === 'tray') {
      if (st.slots.includes(id)) back(id)
    } else place(id, Number(over.slice(5)))
  }

  return (
    <DndContext sensors={sensors} collisionDetection={magnetic} onDragStart={(e) => (setActive(String(e.active.id)), sfx.pick())} onDragEnd={onEnd}>
      <LayoutGroup id={ex.id}>
        <div className="mx-auto flex w-full max-w-5xl flex-col items-center gap-3 px-3 pb-44 sm:gap-5 sm:px-4 md:min-h-[calc(100dvh-72px)] md:justify-center md:pb-32">
          <div className="flex w-full flex-row items-center justify-center gap-3 sm:gap-6">
            <Mascot text={done ? undefined : msg} mood={mood} size={72} className="sm:[&_.fox-face]:h-[110px] sm:[&_.fox-face]:w-[110px]" />
            <div className="relative">
              <motion.div
                className="paper-card grid h-36 w-36 place-items-center rounded-[28px] sm:h-56 sm:w-56 sm:rounded-[36px] lg:h-64 lg:w-64"
                animate={done && !calm ? { rotate: [0, -4, 4, 0], scale: [1, 1.06, 1] } : {}}
              >
                {hidden ? (
                  <button onClick={() => speak(ex.word!, { force: true })} className="btn-3d grid h-32 w-32 place-items-center rounded-full bg-gradient-to-b from-[#74aafc] to-[#3f7ae8] text-white" aria-label="Lyssna på ordet">
                    <Icon name="speaker" size={64} />
                  </button>
                ) : (
                  <Sticker id={ex.sticker!} size="80%" />
                )}
              </motion.div>
              <Burst show={done} />
          <Confetti show={done} count={30} />
            </div>
          </div>

          <div className="paper-card flex flex-wrap items-center justify-center gap-2 rounded-[24px] px-3 py-3 sm:gap-3 sm:rounded-[30px] sm:px-6 sm:py-5">
            {st.slots.map((id, i) => (
              <div key={i} className="flex items-center gap-3">
                <TileSlot i={i} filled={!!id}>
                  {id && <DragTile tile={st.tiles[id]} onActivate={() => back(id)} state={marks[id]} size={ex.type === 'compound' ? 'lg' : 'xl'} />}
                </TileSlot>
                {ex.type === 'compound' && i === 0 && <span className="font-display text-4xl font-bold text-ink-soft">+</span>}
              </div>
            ))}
            {ex.type === 'compound' && (
              <>
                <span className="font-display text-4xl font-bold text-ink-soft">=</span>
                <div className={`min-w-[160px] rounded-2xl px-4 py-3 font-display text-4xl font-bold ${done ? 'bg-[#e6faef] text-[#1f9e5f]' : 'bg-white/60 text-ink-soft/50'}`}>
                  {done ? ex.word : '?'}
                </div>
              </>
            )}
          </div>

          <AnimatePresence mode="wait">
            {done ? null : (
              <motion.div key="t" className="w-full">
                <TileTray>
                  {st.tray.map((id) => (
                    <DragTile
                      key={id}
                      tile={st.tiles[id]}
                      size={ex.type === 'compound' ? 'lg' : 'xl'}
                      onActivate={() => {
                        const i = st.slots.findIndex((x) => x === null)
                        if (i >= 0) place(id, i)
                      }}
                    />
                  ))}
                </TileTray>
              </motion.div>
            )}
          </AnimatePresence>
          <div className="flex flex-wrap justify-center gap-3">
            <IconBtn icon="speaker" label="Lyssna" showLabel tone="blue" onClick={() => speak(done || ex.type !== 'compound' ? ex.word! : ex.parts!.join(' och '), { force: true })} />
            {!done && <IconBtn icon="bulb" label="Ledtråd" showLabel tone="orange" onClick={hint} />}
            {!done && (
              <IconBtn
                icon="restart"
                label="Börja om"
                showLabel
                onClick={() => {
                  setSt(init())
                  setMarks({})
                }}
              />
            )}
          </div>
        </div>
      </LayoutGroup>
      <FeedbackSheet open={done} tone="success" speakBody={false} title={msg} text={capital(ex.word!)}>
        <NextPulse>
          <Btn tone="green" size="lg" onClick={() => onSolved(ex.word!)} autoFocus>
            Nästa <Icon name="arrow" />
          </Btn>
        </NextPulse>
      </FeedbackSheet>
      <DragOverlay dropAnimation={null}>{active ? <BlockLook text={st.tiles[active].text} cls={letterCls(st.tiles[active].text)} size={ex.type === 'compound' ? 'lg' : 'xl'} state="lifted" /> : null}</DragOverlay>
    </DndContext>
  )
}

const capital = (s: string) => s[0].toUpperCase() + s.slice(1)

/* ================================================================== */
/*  Choice: spelling + rhyme                                            */
/* ================================================================== */

function ChoiceBoard({ ex, onSolved }: { ex: WordExercise; onSolved: (w: string) => void }) {
  const [wrong, setWrong] = useState<string[]>([])
  const [done, setDone] = useState(false)
  const [msg, setMsg] = useState(ex.prompt)
  const [mood, setMood] = useState<'idle' | 'happy' | 'think'>('idle')
  const opts = useMemo(() => (ex.type === 'rhyme' ? ex.rhymeOptions! : ex.options!.map((o) => ({ word: o, sticker: '' }))), [ex])

  useEffect(() => {
    if (ex.type === 'rhyme') setTimeout(() => speak(`${ex.prompt}`, { force: false }), 100)
  }, [ex])

  const pick = (w: string) => {
    if (done) return
    speak(w)
    if (w === ex.word) {
      setDone(true)
      setMood('happy')
      sfx.success()
      setMsg(ex.type === 'rhyme' ? `${capital(ex.rhymeWith!.word)} och ${w} rimmar!` : `${praise()} Så stavas det.`)
    } else {
      sfx.hmm()
      setMood('think')
      setWrong((x) => [...x, w])
      setMsg(ex.type === 'rhyme' ? 'Lyssna på slutet av orden. Prova igen!' : 'Titta noga på bokstäverna. Prova igen!')
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col items-center gap-6 px-4 pb-44 md:min-h-[calc(100dvh-72px)] md:justify-center md:pb-32">
      <div className="flex w-full flex-row items-center justify-center gap-3 sm:gap-6">
        <Mascot text={done ? undefined : msg} mood={mood} size={72} className="sm:[&_.fox-face]:h-[110px] sm:[&_.fox-face]:w-[110px]" />
        <div className="relative">
          <div className="paper-card flex h-40 min-w-40 items-center justify-center gap-4 rounded-[28px] px-4 sm:h-56 sm:min-w-56 sm:rounded-[36px] sm:px-6 lg:h-64">
            {ex.type === 'rhyme' ? (
              <>
                <Sticker id={ex.rhymeWith!.sticker} size={150} />
                <button onClick={() => speak(ex.rhymeWith!.word, { force: true })}>
                  <BlockLook text={ex.rhymeWith!.word} cls="noun" size="xl" />
                </button>
              </>
            ) : (
              <Sticker id={ex.sticker!} size="min(180px, 30vw)" />
            )}
          </div>
          <Burst show={done} />
          <Confetti show={done} count={30} />
        </div>
      </div>
      <div className="flex flex-wrap justify-center gap-5">
        {opts.map((o) => {
          const isWrong = wrong.includes(o.word)
          const isRight = done && o.word === ex.word
          return (
            <motion.button
              key={o.word}
              onClick={() => pick(o.word)}
              animate={isWrong ? { rotate: [0, -4, 4, 0], opacity: 0.5 } : isRight ? { scale: [1, 1.12, 1] } : {}}
              className={`btn-3d flex flex-col items-center gap-2 rounded-[28px] bg-white p-4 ${isRight ? 'ring-4 ring-[#34c47c]' : ''}`}
              aria-label={o.word}
            >
              {o.sticker && <Sticker id={o.sticker} size={120} />}
              <span className="font-display text-4xl font-bold text-ink">{o.word}</span>
            </motion.button>
          )
        })}
      </div>
      <FeedbackSheet open={done} tone="success" speakBody={false} title={msg} text={capital(ex.word!)}>
        <NextPulse>
          <Btn tone="green" size="lg" onClick={() => onSolved(ex.word!)} autoFocus>
            Nästa <Icon name="arrow" />
          </Btn>
        </NextPulse>
      </FeedbackSheet>
    </div>
  )
}

/* ================================================================== */
/*  Match words ↔ pictures                                              */
/* ================================================================== */

function MatchTarget({ sticker, matched, word, onClick, highlight }: { sticker: string; matched?: string; word: string; onClick: () => void; highlight: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id: `pic-${sticker}` })
  return (
    <motion.button
      ref={setNodeRef}
      onClick={onClick}
      animate={{ scale: isOver ? 1.06 : 1 }}
      className={`paper-card flex w-[30vw] max-w-48 flex-col items-center gap-2 rounded-[22px] p-2 sm:w-48 sm:gap-3 sm:rounded-[30px] sm:p-4 ${isOver || highlight ? 'shadow-[0_0_0_5px_#ffcf3f]' : ''}`}
      aria-label={matched ? `${word} – klar` : `Bild: ${STICKER_MAP[sticker]?.label ?? sticker}`}
    >
      <Sticker id={sticker} size="min(130px, 22vw)" />
      <div className={`grid h-[56px] w-full sm:h-[66px] place-items-center rounded-2xl ${matched ? '' : 'dashed-slot bg-white/60'}`}>
        {matched && (
          <motion.div initial={{ scale: 1.3 }} animate={{ scale: 1 }}>
            <BlockLook text={matched} cls="noun" state="ok" />
          </motion.div>
        )}
      </div>
    </motion.button>
  )
}

function MatchWord({ word, selected, onClick, wobble }: { word: string; selected: boolean; onClick: () => void; wobble: boolean }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: `w-${word}` })
  return (
    <motion.div animate={wobble ? { x: [0, -8, 8, -5, 0] } : {}}>
      <BlockLook
        ref={setNodeRef}
        text={word}
        cls="noun"
        state={isDragging ? 'ghost' : selected ? 'hint' : 'idle'}
        {...attributes}
        {...listeners}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter') onClick()
          else listeners?.onKeyDown?.(e)
        }}
        onClick={onClick}
        className="cursor-grab touch-none"
      />
    </motion.div>
  )
}

function MatchBoard({ ex, onSolved }: { ex: WordExercise; onSolved: (w: string) => void }) {
  const pairs = ex.pairs!
  const pics = useMemo(() => shuffle(pairs.map((p) => p.sticker)), [pairs])
  const [words] = useState(() => shuffle(pairs.map((p) => p.word)))
  const [matched, setMatched] = useState<Record<string, string>>({})
  const [sel, setSel] = useState<string | null>(null)
  const [wobble, setWobble] = useState<string | null>(null)
  const [msg, setMsg] = useState(ex.prompt + ' Dra ett ord till rätt bild.')
  const [active, setActive] = useState<string | null>(null)
  const done = Object.keys(matched).length === pairs.length
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor))

  const tryMatch = (word: string, sticker: string) => {
    const ok = pairs.find((p) => p.word === word)?.sticker === sticker
    if (ok) {
      sfx.snap()
      speak(word)
      const m = { ...matched, [sticker]: word }
      setMatched(m)
      setSel(null)
      if (Object.keys(m).length === pairs.length) {
        setTimeout(() => sfx.success(), 200)
        setMsg(praise())
      } else setMsg('Rätt! Nästa ord.')
    } else {
      sfx.hmm()
      setWobble(word)
      setTimeout(() => setWobble(null), 500)
      setMsg('Hmm, prova en annan bild.')
    }
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={magnetic}
      onDragStart={(e) => (setActive(String(e.active.id).slice(2)), sfx.pick())}
      onDragEnd={(e) => {
        setActive(null)
        if (e.over) tryMatch(String(e.active.id).slice(2), String(e.over.id).slice(4))
      }}
    >
      <div className="mx-auto flex w-full max-w-5xl flex-col items-center gap-6 px-4 pb-44 md:min-h-[calc(100dvh-72px)] md:justify-center md:pb-32">
        <Mascot text={done ? undefined : msg} mood={done ? 'happy' : 'idle'} size={100} />
        <div className="relative flex flex-nowrap justify-center gap-2 sm:flex-wrap sm:gap-5">
          {pics.map((s) => (
            <MatchTarget key={s} sticker={s} matched={matched[s]} word={matched[s] ?? ''} highlight={!!sel && !matched[s]} onClick={() => sel && !matched[s] && tryMatch(sel, s)} />
          ))}
          <Burst show={done} />
          <Confetti show={done} count={30} />
        </div>
        {done ? null : (
          <div className="flex min-h-[100px] flex-wrap items-center justify-center gap-5 rounded-[28px] bg-white/35 p-4">
            {words
              .filter((w) => !Object.values(matched).includes(w))
              .map((w) => (
                <MatchWord
                  key={w}
                  word={w}
                  wobble={wobble === w}
                  selected={sel === w}
                  onClick={() => {
                    sfx.pick()
                    speak(w)
                    setSel(sel === w ? null : w)
                    setMsg('Tryck på rätt bild!')
                  }}
                />
              ))}
          </div>
        )}
      </div>
<FeedbackSheet open={done} tone="success" speakBody={false} title={msg} text={pairs.map((p) => p.word).join(' · ')}>
        <NextPulse>
          <Btn tone="green" size="lg" onClick={() => onSolved(pairs.map((p) => p.word).join(', '))} autoFocus>
            Nästa <Icon name="arrow" />
          </Btn>
        </NextPulse>
      </FeedbackSheet>
      <DragOverlay dropAnimation={null}>{active ? <BlockLook text={active} cls="noun" state="lifted" /> : null}</DragOverlay>
    </DndContext>
  )
}

export function WordExerciseView({ ex, onSolved }: { ex: WordExercise; onSolved: (w: string) => void }) {
  if (ex.type === 'match') return <MatchBoard ex={ex} onSolved={onSolved} />
  if (ex.type === 'spelling' || ex.type === 'rhyme') return <ChoiceBoard ex={ex} onSolved={onSolved} />
  return <SlotBoard ex={ex} onSolved={onSolved} />
}

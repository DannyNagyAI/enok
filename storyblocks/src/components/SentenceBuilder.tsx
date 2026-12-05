import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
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
  type DragStartEvent,
} from '@dnd-kit/core'
import { AnimatePresence, LayoutGroup, motion } from 'motion/react'
import { replaceWord, spellCheck } from '../lib/spell'
import type { SentenceExercise } from '../data/sentences'
import { SceneSvg, type SceneSpec } from '../art/Scene'
import { BlockLook } from './WordBlock'
import { Burst, Btn, Confetti, FeedbackSheet, GhostHand, Icon, IconBtn, Mascot, NextPulse, praise } from './ui'
import { capitalize, joinTokens, normalise, tokenize, wordClass } from '../lib/words'
import { load, save, shuffle } from '../lib/storage'
import { sfx } from '../lib/sound'
import { speak, stopSpeaking } from '../lib/speech'
import { useSettings, type SupportLevel } from '../lib/settings'

/* ================================================================== */
/*  Board model                                                         */
/* ================================================================== */

interface Blk {
  id: string
  text: string
  locked?: boolean
  col?: number
}

interface Board {
  blocks: Record<string, Blk>
  tray: string[]
  slots: (string | null)[]
  caps: Record<string, boolean>
}

type Mode = 'fixed' | 'open' | 'choose'

interface Config {
  mode: Mode
  autoCase: boolean
  caseToggle: boolean
  caseSensitive: boolean
  names: string[]
  minTokens: number
}

const GLOBAL_NAMES = ['Saga']

function configFor(ex: SentenceExercise): Config {
  const names = [...GLOBAL_NAMES, ...(ex.names ?? [])]
  switch (ex.type) {
    case 'punct':
      return { mode: 'fixed', autoCase: false, caseToggle: true, caseSensitive: true, names, minTokens: 0 }
    case 'longer':
      return { mode: 'open', autoCase: true, caseToggle: false, caseSensitive: false, names, minTokens: tokenize(ex.start ?? '').length + 1 }
    case 'describe':
      return { mode: 'open', autoCase: true, caseToggle: false, caseSensitive: false, names, minTokens: 0 }
    case 'choose':
      return { mode: 'choose', autoCase: true, caseToggle: false, caseSensitive: false, names, minTokens: 0 }
    default:
      return { mode: 'fixed', autoCase: true, caseToggle: false, caseSensitive: false, names, minTokens: 0 }
  }
}

let blkCounter = 0
const mk = (text: string, extra: Partial<Blk> = {}): Blk => ({ id: `b${++blkCounter}`, text, ...extra })

function initBoard(ex: SentenceExercise, level: SupportLevel): Board {
  const blocks: Record<string, Blk> = {}
  const add = (b: Blk) => ((blocks[b.id] = b), b.id)
  let tray: string[] = []
  let slots: (string | null)[] = []
  const type = ex.type === 'write' || ex.type === 'combine' ? 'build' : ex.type

  if (type === 'build') {
    const toks = tokenize(ex.answers[0])
    const ids = toks.map((t) => add(mk(t)))
    const extra = (ex.extra ?? []).map((t) => add(mk(t)))
    slots = toks.map(() => null)
    if (level === 2 && toks.length > 2) {
      // Complete-the-sentence: keep two word slots open
      const wordIdx = toks.map((t, i) => (wordClass(t) === 'punct' ? -1 : i)).filter((i) => i >= 0)
      const open = new Set(shuffle(wordIdx).slice(0, 2))
      ids.forEach((id, i) => {
        if (!open.has(i)) slots[i] = id
        else tray.push(id)
      })
      tray = shuffle([...tray, ...extra])
    } else {
      tray = shuffle([...ids, ...extra])
      // make sure the shuffle isn't accidentally already solved
      if (tray.slice(0, ids.length).every((id, i) => id === ids[i]) && ids.length > 1) tray = [...tray.slice(1), tray[0]]
    }
  } else if (type === 'missing' || type === 'silly' || type === 'punct' || type === 'longer' || type === 'describe') {
    const lockStart = type === 'missing' || type === 'punct' || type === 'describe'
    for (const t of (ex.start ?? '').split(/\s+/).filter(Boolean).flatMap((w) => (w === '_' ? ['_'] : tokenize(w)))) {
      if (t === '_') slots.push(null)
      else slots.push(add(mk(t, { locked: lockStart })))
    }
    tray = shuffle((ex.extra ?? []).map((t) => add(mk(t))))
    if (type === 'punct') tray = (ex.extra ?? []).map((t) => Object.values(blocks).find((b) => b.text === t && !slots.includes(b.id))!.id)
    if (type === 'longer' || type === 'describe') slots.push(null)
  } else if (type === 'choose') {
    const cols = ex.columns ?? []
    slots = cols.map(() => null)
    slots.push(add(mk('.', { locked: true })))
    cols.forEach((c, ci) => c.options.forEach((o) => tray.push(add(mk(o.text, { col: ci })))))
  }
  return { blocks, tray, slots, caps: {} }
}

function lowerFirst(s: string) {
  return s ? s[0].toLowerCase() + s.slice(1) : s
}

function displayText(b: Blk, i: number, board: Board, cfg: Config): string {
  if (cfg.caseToggle) return board.caps[b.id] ? capitalize(b.text) : b.text
  if (!cfg.autoCase || wordClass(b.text) === 'punct') return b.text
  if (i === 0) return capitalize(b.text)
  const first = b.text.split(' ')[0]
  if (cfg.names.some((n) => n.toLowerCase() === first.toLowerCase())) return capitalize(b.text)
  return lowerFirst(b.text)
}

function boardTokens(board: Board, cfg: Config): string[] {
  return board.slots.filter((s): s is string => !!s).map((id) => displayText(board.blocks[id], board.slots.indexOf(id), board, cfg))
}

function sameAnswer(a: string, b: string, cs: boolean) {
  return cs ? a.replace(/\s+([.!?,])/g, '$1').trim() === b.replace(/\s+([.!?,])/g, '$1').trim() : normalise(a) === normalise(b)
}

/* ================================================================== */
/*  Magnetic collision detection                                        */
/* ================================================================== */

const magnetic: CollisionDetection = (args) => {
  const within = pointerWithin(args)
  if (within.length) return within
  const closest = closestCenter(args)
  if (!closest.length) return closest
  const best = closest[0]
  const rect = args.droppableRects.get(best.id)
  const c = args.collisionRect
  if (!rect) return []
  const dx = rect.left + rect.width / 2 - (c.left + c.width / 2)
  const dy = rect.top + rect.height / 2 - (c.top + c.height / 2)
  return Math.hypot(dx, dy) < 130 ? [best] : []
}

/* ================================================================== */
/*  Draggable block + slots                                             */
/* ================================================================== */

function DragBlock({
  blk,
  text,
  onActivate,
  state,
  justDropped,
  caseToggle,
  onToggleCase,
}: {
  blk: Blk
  text: string
  onActivate: () => void
  state?: 'idle' | 'ok' | 'off' | 'hint' | 'reading'
  justDropped: boolean
  caseToggle?: boolean
  onToggleCase?: () => void
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: blk.id, disabled: !!blk.locked })
  const cls = wordClass(blk.text)
  const isWord = cls !== 'punct'
  return (
    <motion.div
      layoutId={justDropped ? undefined : blk.id}
      initial={justDropped ? { scale: 1.18 } : false}
      animate={
        state === 'off'
          ? { rotate: [0, -4, 4, -3, 3, 0], scale: 1 }
          : state === 'ok'
            ? { y: [0, -10, 0], scale: 1 }
            : { scale: 1, rotate: 0 }
      }
      transition={{ type: 'spring', stiffness: 520, damping: 18, layout: { type: 'spring', stiffness: 420, damping: 32 } }}
      className="relative"
      data-bid={blk.id}
    >
      <BlockLook
        ref={setNodeRef}
        text={text}
        cls={cls}
        state={isDragging ? 'ghost' : state}
        aria-label={blk.locked && caseToggle && isWord ? `${text} – tryck för stor eller liten bokstav` : text}
        {...attributes}
        {...listeners}
        role="button"
        tabIndex={0}
        aria-disabled={blk.locked && !(caseToggle && isWord) ? true : undefined}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            if (blk.locked && caseToggle) onToggleCase?.()
            else onActivate()
          } else listeners?.onKeyDown?.(e)
        }}
        onClick={() => {
          if (blk.locked && caseToggle && isWord) onToggleCase?.()
          else if (!blk.locked) onActivate()
          else speak(text)
        }}
        className={`${blk.locked ? (caseToggle ? 'cursor-pointer' : 'cursor-default') : 'cursor-grab active:cursor-grabbing'} touch-none`}
        style={blk.locked && !caseToggle ? { filter: 'saturate(0.75) brightness(1.02)' } : undefined}
      >
        {caseToggle && blk.locked && isWord && (
          <span className="absolute -right-2 -top-3 rounded-full bg-white px-1.5 py-0.5 font-display text-xs font-bold text-[#e04870] shadow">Aa</span>
        )}
      </BlockLook>
    </motion.div>
  )
}

function Slot({ index, children, empty, label, wide, glow, next }: { index: number; children?: ReactNode; empty: boolean; label?: string; wide?: boolean; glow?: boolean; next?: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id: `slot-${index}` })
  return (
    <div className="flex flex-col items-center gap-1">
      <motion.div
        ref={setNodeRef}
        animate={{ scale: isOver ? 1.08 : 1 }}
        data-slot={index}
        className={`relative grid min-h-[58px] place-items-center rounded-[18px] sm:min-h-[70px] sm:rounded-[20px] md:min-h-[76px] lg:min-h-[70px] ${empty ? `dashed-slot ${wide ? 'min-w-[110px] sm:min-w-[150px]' : 'min-w-[50px] sm:min-w-[86px]'}` : ''} ${
          isOver || glow ? 'bg-[#fff6cf] shadow-[0_0_0_4px_#ffcf3f,0_0_22px_4px_rgba(255,207,63,0.6)]' : next ? 'slot-next bg-white/95' : empty ? 'bg-white/60' : ''
        }`}
        style={{ padding: empty ? 0 : 4 }}
      >
        {children}
      </motion.div>
      {label && <span className="font-display text-sm font-semibold text-ink-soft">{label}</span>}
    </div>
  )
}

function Tray({ children }: { children: ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: 'tray' })
  return (
    <div
      ref={setNodeRef}
      className={`flex min-h-[76px] flex-wrap items-center justify-center gap-2.5 rounded-[24px] px-3 py-3 transition-colors sm:min-h-[96px] sm:gap-4 sm:rounded-[28px] sm:px-4 sm:py-4 ${isOver ? 'bg-white/70' : 'bg-white/35'}`}
    >
      {children}
    </div>
  )
}

/* ================================================================== */
/*  Support level picker                                                */
/* ================================================================== */

export const LEVELS: { level: SupportLevel; label: string; icon: string; desc: string }[] = [
  { level: 1, label: 'Pussel', icon: '🧩', desc: 'Alla ord finns som block' },
  { level: 2, label: 'Fyll i', icon: '✏️', desc: 'Några ord finns redan' },
  { level: 3, label: 'Stödord', icon: '📚', desc: 'Skriv med hjälp av ord' },
  { level: 4, label: 'Själv', icon: '🚀', desc: 'Skriv helt själv' },
]

export function LevelPicker({ level, onChange }: { level: SupportLevel; onChange: (l: SupportLevel) => void }) {
  return (
    <div className="flex items-center rounded-2xl bg-white/80 p-1 shadow-[0_3px_0_rgba(0,0,0,0.1)]" role="radiogroup" aria-label="Nivå">
      <span className="px-2 font-display text-sm font-semibold text-ink-soft">Nivå:</span>
      {LEVELS.map((l) => (
        <button
          key={l.level}
          role="radio"
          aria-checked={level === l.level}
          aria-label={`${l.label}: ${l.desc}`}
          title={l.desc}
          onClick={() => {
            sfx.tap()
            onChange(l.level)
          }}
          className={`flex items-center gap-1 rounded-xl px-2.5 py-1.5 font-display text-sm font-semibold transition-colors md:px-3 ${
            level === l.level ? 'bg-[#ffcf3f] text-ink shadow-inner' : 'text-ink-soft hover:bg-white'
          }`}
        >
          <span aria-hidden>{l.icon}</span>
          <span className={level === l.level ? 'inline' : 'hidden lg:inline'}>{l.label}</span>
        </button>
      ))}
    </div>
  )
}

/* ================================================================== */
/*  Karaoke read-aloud                                                  */
/* ================================================================== */

function useKaraoke() {
  const [idx, setIdx] = useState(-1)
  const timers = useRef<number[]>([])
  const clear = () => {
    timers.current.forEach((t) => clearTimeout(t))
    timers.current = []
  }
  useEffect(() => clear, [])
  const play = useCallback((tokens: string[]) => {
    clear()
    stopSpeaking()
    speak(joinTokens(tokens), { force: false })
    let t = 120
    tokens.forEach((tok, i) => {
      timers.current.push(window.setTimeout(() => setIdx(i), t))
      t += wordClass(tok) === 'punct' ? 150 : 260 + tok.length * 55
    })
    timers.current.push(window.setTimeout(() => setIdx(-1), t + 300))
  }, [])
  return { idx, play }
}

/* ================================================================== */
/*  Main component                                                      */
/* ================================================================== */

export interface BuilderProps {
  ex: SentenceExercise
  level: SupportLevel
  onLevel: (l: SupportLevel) => void
  /** meta: how much help it took – for the teacher's Lärlogg */
  onNext: (sentence: string, meta?: { hints: number; tries: number }) => void
  nextLabel?: string
  /** render inside another page (one column, inline feedback) */
  embedded?: boolean
}

export function SentenceBuilder(props: BuilderProps) {
  const { ex, level } = props
  const writeMode = level >= 3
  // keep text across level switches
  const carry = useRef<string>('')
  return (
    <LayoutGroup id={ex.id}>
      {writeMode ? (
        <WritePanel {...props} key={`w${ex.id}-${level}`} carry={carry} />
      ) : (
        <BlockPanel {...props} key={`b${ex.id}-${level}`} carry={carry} />
      )}
    </LayoutGroup>
  )
}

function useSceneFor(ex: SentenceExercise, board?: Board): SceneSpec {
  return useMemo(() => {
    if (ex.type !== 'choose' || !board) return ex.scene
    const picks = (ex.columns ?? []).map((c, ci) => {
      const id = board.slots[ci]
      const txt = id ? board.blocks[id].text : null
      return c.options.find((o) => o.text === txt)
    })
    const who = picks[0]
    const what = picks[1]
    const where = picks[2]
    return {
      bg: where?.bg ?? ex.scene.bg,
      actors: who?.sticker
        ? [{ s: who.sticker, x: 400, y: 330, size: 230, anim: what?.anim ?? 'hop', to: [0, -60] as [number, number], key: who.sticker }]
        : [],
    }
  }, [ex, board])
}

function SceneCard({ scene, alive, burst, children }: { scene: SceneSpec; alive: boolean; burst: boolean; children?: ReactNode }) {
  const { calm } = useSettings()
  return (
    <div className="scene-fit relative">
      <div className="relative overflow-hidden rounded-[22px] border-[5px] sm:rounded-[28px] sm:border-[6px] border-white bg-white shadow-[var(--shadow-card)]">
        <SceneSvg scene={scene} alive={alive} animated={!calm} idle={!calm} className="block aspect-[16/9] w-full" />
        {children}
      </div>
      <Burst show={burst} />
      <Confetti show={burst} />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Block mode                                                          */
/* ------------------------------------------------------------------ */

function BlockPanel({ ex, level, onLevel, onNext, nextLabel, carry, embedded }: BuilderProps & { carry: React.MutableRefObject<string> }) {
  // embedded = shown inside another page (e.g. the landing page): one column, feedback inside the card
  const E = !!embedded
  const cfg = useMemo(() => configFor(ex), [ex])
  const { calm } = useSettings()
  const [board, setBoard] = useState<Board>(() => {
    const b = initBoard(ex, level)
    // restore words typed in write mode
    if (carry.current) return applyText(b, carry.current, cfg)
    return b
  })
  const [history, setHistory] = useState<Board[]>([])
  const [marks, setMarks] = useState<Record<string, 'ok' | 'off'>>({})
  const [hintId, setHintId] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const [msg, setMsg] = useState<string>(
    !load<boolean>('onboarded:builder', false) && configFor(ex).mode !== 'open' && level <= 2
      ? 'Tryck på ett ord, eller dra det till raden. Jag visar!'
      : ex.type === 'choose'
        ? `${ex.prompt} Ett ord från varje färg.`
        : level === 2 && ex.type === 'build'
          ? 'Några ord ligger redan på plats. Fyll i resten!'
          : ex.prompt,
  )
  const [mood, setMood] = useState<'idle' | 'happy' | 'think'>('idle')
  const [activeId, setActiveId] = useState<string | null>(null)
  const [review, setReview] = useState(false)
  const [demo, setDemo] = useState(() => !load<boolean>('onboarded:builder', false) && cfg.mode !== 'open' && level <= 2)
  const [tryMsg, setTryMsg] = useState<string | null>(null)
  const [praiseText, setPraiseText] = useState('')
  const [quiet, setQuiet] = useState(false)
  const [hintSlot, setHintSlot] = useState<number | null>(null)
  const hintStep = useRef<{ i: number; step: number }>({ i: -1, step: 0 })
  const used = useRef({ hints: 0, tries: 0 })
  const [dropped, setDropped] = useState<string | null>(null)
  const karaoke = useKaraoke()
  const scene = useSceneFor(ex, board)

  useEffect(() => {
    carry.current = joinTokens(boardTokens(board, cfg))
  }, [board, cfg, carry])

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space'] } }),
  )

  const commit = (next: Board) => {
    setHistory((h) => [...h.slice(-30), board])
    setBoard(next)
    setMarks({})
    setHintId(null)
    setHintSlot(null)
    setReview(false)
    setQuiet(false)
    setTryMsg(null)
    if (demo) {
      setDemo(false)
      save('onboarded:builder', true)
    }
  }

  /* ---------- moves ---------- */
  const moveTo = (b: Board, id: string, i: number): Board | null => {
    const slots = [...b.slots]
    let tray = [...b.tray]
    const blk = b.blocks[id]
    if (cfg.mode === 'choose') {
      if (blk.col == null) return null
      const target = blk.col
      const occ = slots[target]
      const from = slots.indexOf(id)
      if (from >= 0) return null
      slots[target] = id
      tray = tray.filter((t) => t !== id)
      if (occ) tray.push(occ)
      return { ...b, slots, tray }
    }
    if (cfg.mode === 'fixed') {
      if (i < 0 || i >= slots.length) return null
      const occ = slots[i]
      if (occ && b.blocks[occ].locked) return null
      const from = slots.indexOf(id)
      if (from === i) return null
      if (from >= 0) {
        slots[from] = occ
        slots[i] = id
      } else {
        slots[i] = id
        tray = tray.filter((t) => t !== id)
        if (occ) tray.push(occ)
      }
      return { ...b, slots, tray }
    }
    // open mode – insert
    let list = slots.filter((s): s is string => !!s)
    const from = list.indexOf(id)
    if (from >= 0) {
      list.splice(from, 1)
      if (from < i) i -= 1
    } else tray = tray.filter((t) => t !== id)
    i = Math.max(0, Math.min(i, list.length))
    // locked blocks keep their place: don't insert in front of the locked start
    const lastLocked = list.reduce((acc, s, k) => (b.blocks[s].locked ? k : acc), -1)
    if (i <= lastLocked && wordClass(blk.text) !== 'punct') i = lastLocked + 1
    list = [...list.slice(0, i), id, ...list.slice(i)]
    return { ...b, slots: [...list, null], tray }
  }

  const toTray = (b: Board, id: string): Board | null => {
    if (b.blocks[id].locked) return null
    if (cfg.mode === 'open') {
      const list = b.slots.filter((s): s is string => !!s && s !== id)
      return { ...b, slots: [...list, null], tray: [...b.tray, id] }
    }
    return { ...b, slots: b.slots.map((s) => (s === id ? null : s)), tray: [...b.tray, id] }
  }

  const autoTarget = (b: Board, id: string): number => {
    if (cfg.mode === 'choose') return b.blocks[id].col ?? 0
    if (cfg.mode === 'fixed') return b.slots.findIndex((s) => s === null)
    // open: before trailing punctuation when adding a word
    const list = b.slots.filter((s): s is string => !!s)
    const last = list[list.length - 1]
    if (last && wordClass(b.blocks[last].text) === 'punct' && wordClass(b.blocks[id].text) !== 'punct') return list.length - 1
    return list.length
  }

  const activateTray = (id: string) => {
    const i = autoTarget(board, id)
    if (i < 0) {
      sfx.hmm()
      setMsg('Alla platser är fulla. Tryck på ett ord på raden för att flytta tillbaka det.')
      return
    }
    const next = moveTo(board, id, i)
    if (next) {
      sfx.snap()
      speak(board.blocks[id].text)
      setDropped(null)
      commit(next)
    }
  }

  const activateSlot = (id: string) => {
    const next = toTray(board, id)
    if (next) {
      sfx.unsnap()
      setDropped(null)
      commit(next)
    }
  }

  const toggleCase = (id: string) => {
    sfx.pop()
    const caps = { ...board.caps, [id]: !board.caps[id] }
    const b = board.blocks[id]
    speak(caps[id] ? 'Stor bokstav' : 'Liten bokstav')
    commit({ ...board, caps })
    void b
  }

  const onDragStart = (e: DragStartEvent) => {
    setActiveId(String(e.active.id))
    sfx.pick()
  }

  const onDragEnd = (e: DragEndEvent) => {
    setActiveId(null)
    const id = String(e.active.id)
    const over = e.over?.id ? String(e.over.id) : null
    if (!over) return
    let next: Board | null = null
    if (over === 'tray') {
      if (board.slots.includes(id)) {
        next = toTray(board, id)
        if (next) sfx.unsnap()
      }
    } else if (over.startsWith('slot-')) {
      const i = Number(over.slice(5))
      next = moveTo(board, id, i)
      if (next) {
        sfx.snap()
        speak(board.blocks[id].text)
      }
    }
    if (next) {
      setDropped(id)
      commit(next)
    }
  }

  /* ---------- checking ---------- */
  const tokens = boardTokens(board, cfg)
  const sentence = joinTokens(tokens)
  const filled = board.slots.every((s) => s !== null)
  const answerTokens = useMemo(() => ex.answers.map((a) => tokenize(a)), [ex])

  const bestAnswer = useCallback(() => {
    let best = answerTokens[0]
    let score = -1
    for (const a of answerTokens) {
      if (a.length !== board.slots.length && cfg.mode === 'fixed') continue
      let s = 0
      board.slots.forEach((id, i) => {
        if (id && a[i] && sameAnswer(displayText(board.blocks[id], i, board, cfg), a[i], cfg.caseSensitive)) s++
      })
      if (s > score) {
        score = s
        best = a
      }
    }
    return best
  }, [answerTokens, board, cfg])

  const succeed = useCallback(() => {
    setDone(true)
    setMood('happy')
    sfx.success()
    const p = praise()
    setPraiseText(p)
    setReview(false)
    setTryMsg(null)
    setTimeout(() => karaoke.play(boardTokens(board, cfg)), 1300)
  }, [board, cfg, karaoke])

  /** Explain *why* a sentence isn't right yet, in child-friendly words. */
  const diagnose = (best: string[]): string | null => {
    const cur = board.slots.map((id, i) => (id ? displayText(board.blocks[id], i, board, cfg) : ''))
    const curN = cur.map(normalise)
    const bag = (a: string[]) => a.map(normalise).sort().join('|')
    const p = cur.findIndex((t) => /^[.!?]$/.test(t))
    if (p >= 0 && p !== cur.length - 1) return 'Punkten ska stå sist. Den visar att meningen är slut.'
    if (!answerTokens.some((a) => bag(a) === bag(cur))) return ex.hint ?? 'Titta på bilden. Passar alla orden?'
    if (!answerTokens.some((a) => normalise(a[0]) === curN[0])) return 'Vilket ord kan börja meningen? Tänk: vem eller vad handlar den om?'
    for (let i = 1; i < cur.length; i++)
      if ((curN[i] === 'en' || curN[i] === 'ett') && wordClass(cur[i - 1]) === 'noun') return `Små ord som "${curN[i]}" står före ordet de hör till.`
    const same = answerTokens.find((a) => normalise(a[0]) === curN[0]) ?? best
    const vA = same.findIndex((t) => wordClass(t) === 'verb')
    const vC = cur.findIndex((t) => wordClass(t) === 'verb')
    if (vA >= 0 && vC !== vA) return vA === 1 ? 'Ordet som säger vad som händer ska komma som ord nummer två.' : 'Var ska ordet som säger vad som händer stå? Prova att flytta det.'
    return null
  }

  const check = useCallback(
    (manual = false) => {
      if (done) return
      if (cfg.mode === 'choose') {
        if (filled) succeed()
        else if (manual) setMsg('Välj ett ord från varje färg.')
        return
      }
      const match = ex.answers.find((a) => sameAnswer(joinTokens(tokenize(a)), sentence, cfg.caseSensitive))
      if (match && tokens.length >= cfg.minTokens) {
        succeed()
        return
      }
      if (match && tokens.length < cfg.minTokens) {
        sfx.hmm()
        setMood('think')
        setTryMsg('Bra! Kan du göra den ännu längre? Lägg till ett ord.')
        return
      }
      used.current.tries++
      sfx.hmm()
      setMood('think')
      setReview(false)
      setQuiet(false)
      if (cfg.mode === 'fixed') {
        const best = bestAnswer()
        const m: Record<string, 'ok' | 'off'> = {}
        board.slots.forEach((id, i) => {
          if (!id) return
          const ok = sameAnswer(displayText(board.blocks[id], i, board, cfg), best[i] ?? '', cfg.caseSensitive)
          if (!board.blocks[id].locked || cfg.caseToggle) m[id] = ok ? 'ok' : 'off'
        })
        setMarks(m)
        if (cfg.caseToggle) {
          const capsOff = board.slots.some((id, i) => id && best[i] && normalise(board.blocks[id].text) === normalise(best[i]) && displayText(board.blocks[id], i, board, cfg) !== best[i])
          setTryMsg(capsOff ? 'Tryck på ett ord för att ge det stor bokstav.' : ex.hint ?? 'Prova ett annat tecken.')
        } else setTryMsg(diagnose(best) ?? ex.hint ?? 'De gula blocken vill byta plats.')
      } else {
        setTryMsg(ex.hint ?? 'Prova en annan ordning.')
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [bestAnswer, board, cfg, done, ex, filled, sentence, succeed, tokens.length],
  )

  // auto-check when the line is full (fixed / choose), or a sentence ends (describe)
  useEffect(() => {
    if (done) return
    let t: number | undefined
    if (cfg.mode === 'choose' && filled && history.length > 0) t = window.setTimeout(() => check(), 450)
    if (cfg.mode === 'fixed' && filled && history.length > 0)
      t = window.setTimeout(() => {
        // Listen first: hearing your own sentence is the best way to spot what's off.
        setReview(true)
        setQuiet(true)
        setMood('idle')
        karaoke.play(boardTokens(board, cfg))
      }, 350)
    if (cfg.mode === 'open' && ex.type === 'describe') {
      const last = tokens[tokens.length - 1]
      if (last && wordClass(last) === 'punct' && history.length > 0) t = window.setTimeout(() => check(), 450)
    }
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [board])

  const hint = () => {
    if (done) return
    used.current.hints++
    sfx.sparkle()
    if (cfg.mode === 'choose') {
      const empty = board.slots.findIndex((s) => s === null)
      setMsg(empty >= 0 ? `Välj ett ord för "${ex.columns?.[empty]?.label}"` : 'Nu är meningen klar!')
      return
    }
    const best = bestAnswer()
    if (cfg.mode === 'fixed') {
      for (let i = 0; i < board.slots.length; i++) {
        const id = board.slots[i]
        const want = best[i]
        if (!want) continue
        if (id && sameAnswer(displayText(board.blocks[id], i, board, cfg), want, cfg.caseSensitive)) continue
        if (id && cfg.caseToggle && normalise(board.blocks[id].text) === normalise(want)) {
          setHintId(id)
          setMsg('Tryck på det lysande ordet. Ska det ha stor bokstav?')
          return
        }
        const cand =
          board.tray.find((t) => normalise(board.blocks[t].text) === normalise(want)) ??
          board.slots.find((s, k) => s && k !== i && normalise(board.blocks[s].text) === normalise(want) && !sameAnswer(displayText(board.blocks[s], k, board, cfg), best[k] ?? '', cfg.caseSensitive))
        // Hint ladder: 1) a guiding question  2) light up word + place  3) place it
        const h = hintStep.current
        const step = h.i === i ? h.step : 0
        hintStep.current = { i, step: step + 1 }
        if (step === 0) {
          setHintSlot(i)
          setMsg(guidingQuestion(want, i))
          return
        }
        if (step === 1 && cand) {
          setHintSlot(i)
          setHintId(cand)
          setMsg('Det lysande ordet passar på den lysande platsen.')
          return
        }
        if (cand) {
          const next = moveTo(board, cand, i)
          if (next) {
            sfx.snap()
            speak(board.blocks[cand].text)
            commit(next)
            setHintId(cand)
            setMsg('Där! Jag hjälpte dig med ett ord.')
            hintStep.current = { i: -1, step: 0 }
          }
          return
        }
      }
      setMsg('Allt ser bra ut! Tryck på Läs upp för att höra meningen.')
    } else {
      // open mode: light up a block that belongs in the model answer
      const want = answerTokens.flat()
      const cand = board.tray.find((t) => want.some((w) => normalise(w) === normalise(board.blocks[t].text)))
      if (cand) setHintId(cand)
      setMsg(ex.hint ?? 'Prova det lysande ordet!')
    }
  }

  const undo = () => {
    const prev = history[history.length - 1]
    if (!prev) return
    sfx.unsnap()
    setHistory((h) => h.slice(0, -1))
    setBoard(prev)
    setMarks({})
    setDone(false)
    setMood('idle')
  }

  const restart = () => {
    sfx.whoosh()
    carry.current = ''
    setHistory((h) => [...h.slice(-30), board])
    setBoard(initBoard(ex, level))
    setMarks({})
    setDone(false)
    setMood('idle')
    setMsg(ex.prompt)
  }

  const readAll = () => tokens.length && karaoke.play(tokens)

  /* ---------- render ---------- */
  const activeBlk = activeId ? board.blocks[activeId] : null
  const slotLabel = (i: number) => (cfg.mode === 'choose' ? ex.columns?.[i]?.label : undefined)
  const trayGroups: { label?: string; ids: string[] }[] =
    cfg.mode === 'choose' ? (ex.columns ?? []).map((c, ci) => ({ label: c.label, ids: board.tray.filter((id) => board.blocks[id].col === ci) })) : [{ ids: board.tray }]

  const readPos: number[] = []
  board.slots.reduce((n, id, i) => ((readPos[i] = id ? n : -1), id ? n + 1 : n), 0)
  const sheetOpen = done || review || !!tryMsg
  const demoTarget = (() => {
    if (!demo) return null
    const i = board.slots.findIndex((x) => x === null)
    if (i < 0) return null
    const want = cfg.mode === 'choose' ? null : answerTokens[0][i]
    const id = cfg.mode === 'choose' ? board.tray.find((t) => board.blocks[t].col === i) : board.tray.find((t) => want && normalise(board.blocks[t].text) === normalise(want))
    return id ? { from: `[data-bid="${id}"]`, to: `[data-slot="${i}"]` } : null
  })()
  const nextSlot = cfg.mode === 'fixed' && !done ? board.slots.findIndex((x) => x === null) : -1
  return (
    <DndContext sensors={sensors} collisionDetection={magnetic} onDragStart={onDragStart} onDragEnd={onDragEnd} onDragCancel={() => setActiveId(null)}>
      <div className={E ? 'flex w-full flex-col gap-3' : 'mx-auto flex w-full max-w-[1180px] flex-col gap-3 px-3 pb-44 sm:gap-4 sm:px-4 md:min-h-[calc(100dvh-72px)] md:justify-center md:pb-32 lg:min-h-0 lg:justify-start lg:pb-44'}>
        {/* scene + mascot */}
        <div className={`relative grid grid-cols-1 items-end gap-2 sm:gap-4 ${E ? '' : 'lg:grid-cols-[260px_1fr_260px]'}`}>
          <div className={E ? 'hidden' : 'hidden lg:block'}>
            <Mascot text={sheetOpen ? undefined : msg} mood={mood} size={120} side="top" speakText={!quiet} />
          </div>
          <SceneCard scene={scene} alive={done} burst={done}>
            {ex.type === 'choose' && !board.slots[0] && (
              <div className="pointer-events-none absolute inset-0 grid place-items-center">
                <motion.div
                  animate={{ scale: [1, 1.05, 1] }}
                  transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                  className="grid h-36 w-36 place-items-center rounded-full border-4 border-dashed border-white/90 bg-white/40 font-display text-7xl font-bold text-white drop-shadow"
                >
                  ?
                </motion.div>
                <span className="absolute bottom-4 rounded-full bg-white/90 px-4 py-1.5 font-display text-lg text-ink shadow">Vem är med i din mening?</span>
              </div>
            )}
          </SceneCard>
          <div className={E ? 'hidden' : 'hidden flex-col items-end gap-3 lg:flex'}>
            <ActionColumn onRead={readAll} onUndo={undo} onRestart={restart} onHint={hint} canUndo={history.length > 0 && !done} canRead={tokens.length > 0} done={done} />
          </div>
          <div className={`order-first flex items-end justify-between gap-2 ${E ? (sheetOpen ? 'hidden' : '') : 'lg:hidden'}`}>
            <Mascot text={sheetOpen ? undefined : msg} mood={mood} size={64} speakText={!quiet} className="[&_button]:mb-2" />
          </div>
        </div>

        {ex.sources && !done && (
          <div className="flex flex-wrap items-center justify-center gap-3" aria-label="Meningar att slå ihop">
            {ex.sources.map((src, k) => (
              <div key={k} className="flex items-center gap-3">
                {k > 0 && <span className="font-display text-3xl font-bold text-ink-soft">+</span>}
                <button
                  onClick={() => speak(src, { force: true })}
                  className="flex items-center gap-2 rounded-2xl border-2 border-dashed border-[#c7cde0] bg-white/70 px-4 py-2 font-display text-2xl text-ink"
                >
                  {src} <Icon name="speaker" size={18} className="text-sky-deep" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* sentence line */}
        <motion.div
          animate={done ? { scale: [1, 1.03, 1] } : { scale: 1 }}
          transition={{ duration: 0.5 }}
          className={`paper-card relative mx-auto flex w-full max-w-[1000px] flex-wrap items-end justify-center gap-x-1.5 gap-y-3 rounded-[24px] px-2.5 py-3 sm:gap-x-3 sm:gap-y-4 sm:rounded-[30px] sm:px-5 sm:py-5 transition-[box-shadow,background] duration-500`}
          style={done ? { boxShadow: '0 0 0 5px #34c47c, 0 18px 40px -18px rgba(40,50,110,0.45)', background: 'linear-gradient(180deg,#f3fff7 0%,#e6faef 100%)' } : undefined}
        >
          <AnimatePresence>
            {done && (
              <motion.div
                initial={{ scale: 0, rotate: -40 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 500, damping: 14, delay: 0.15 }}
                className="absolute -right-3 -top-4 grid h-12 w-12 place-items-center rounded-full bg-[#34c47c] text-white shadow-[0_4px_0_#1f9e5f]"
                aria-hidden
              >
                <Icon name="check" size={28} />
              </motion.div>
            )}
          </AnimatePresence>
          {board.slots.map((id, i) => {
            const blk = id ? board.blocks[id] : null
            const isReading = blk && karaoke.idx === readPos[i]
            return (
              <Slot key={i} index={i} empty={!blk} label={slotLabel(i)} wide={cfg.mode === 'choose'} glow={hintSlot === i} next={i === nextSlot && hintSlot === null}>
                {blk && (
                  <DragBlock
                    blk={blk}
                    text={displayText(blk, i, board, cfg)}
                    onActivate={() => activateSlot(blk.id)}
                    state={isReading ? 'reading' : hintId === blk.id ? 'hint' : marks[blk.id]}
                    justDropped={dropped === blk.id}
                    caseToggle={cfg.caseToggle}
                    onToggleCase={() => toggleCase(blk.id)}
                  />
                )}
              </Slot>
            )
          })}
          {cfg.mode === 'open' && !done && (
            <div className="ml-2 self-center">
              <Btn tone="green" onClick={() => check(true)}>
                <Icon name="check" /> Klar
              </Btn>
            </div>
          )}
        </motion.div>

        {/* tray or next */}
        <AnimatePresence mode="wait">
          {done || (E && sheetOpen) ? null : (
            <motion.div key="tray" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className={`grid gap-3 ${trayGroups.length > 1 ? 'md:grid-cols-3' : ''}`}>
              {trayGroups.map((g, gi) => (
                <div key={gi} className={`flex flex-col gap-1 ${g.ids.length === 0 && cfg.mode === 'fixed' ? 'hidden' : ''}`}>
                  {g.label && <div className="text-center font-display text-base font-semibold text-ink-soft">{g.label}</div>}
                  <Tray>
                    {g.ids.map((id) => (
                      <DragBlock
                        key={id}
                        blk={board.blocks[id]}
                        text={board.blocks[id].text}
                        onActivate={() => activateTray(id)}
                        state={hintId === id ? 'hint' : undefined}
                        justDropped={dropped === id}
                      />
                    ))}
                    {g.ids.length === 0 && <span className="font-display text-ink-soft/70">Alla ord är använda ✨</span>}
                  </Tray>
                </div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* embedded: the feedback sheet takes the place of the tray and toolbar, so the card keeps its height */}
        <div className={`flex flex-wrap items-center justify-center gap-3 ${E ? (sheetOpen ? 'hidden' : '') : 'lg:hidden'}`}>
          <ActionColumn onRead={readAll} onUndo={undo} onRestart={restart} onHint={hint} canUndo={history.length > 0 && !done} canRead={tokens.length > 0} done={done} row />
        </div>
        <div className={E ? 'hidden' : 'flex justify-center'}>
          <LevelPicker level={level} onChange={onLevel} />
        </div>
      </div>

      {demoTarget && <GhostHand show from={demoTarget.from} to={demoTarget.to} />}
      <FeedbackSheet inline={E} open={done} tone="success" title={praiseText} text={sentence} speakBody={false}>
        <NextPulse>
          <Btn tone="green" size="lg" onClick={() => onNext(sentence, used.current)} autoFocus>
            {nextLabel ?? 'Nästa'} <Icon name="arrow" />
          </Btn>
        </NextPulse>
      </FeedbackSheet>
      <FeedbackSheet inline={E} open={review && !done} tone="review" title="Låter meningen rätt?" text="Lyssna en gång till om du vill." speakIt={false}>
        <Btn tone="white" onClick={() => karaoke.play(tokens)}>
          <Icon name="speaker" /> Lyssna
        </Btn>
        <Btn
          tone="orange"
          onClick={() => {
            setReview(false)
            setQuiet(false)
          }}
        >
          Jag vill ändra
        </Btn>
        <Btn tone="green" size="lg" onClick={() => check(true)} autoFocus>
          <Icon name="check" /> Ja, kolla!
        </Btn>
      </FeedbackSheet>
      <FeedbackSheet inline={E} open={!!tryMsg && !done && !review} tone="try" title="Nästan!" text={tryMsg ?? ''}>
        <Btn tone="orange" size="lg" onClick={() => setTryMsg(null)} autoFocus>
          Jag försöker igen
        </Btn>
      </FeedbackSheet>

      <DragOverlay dropAnimation={null}>
        {activeBlk ? (
          <motion.div initial={{ scale: 1 }} animate={{ scale: calm ? 1 : 1.08, rotate: calm ? 0 : -3 }}>
            <BlockLook text={board.slots.includes(activeBlk.id) ? displayText(activeBlk, board.slots.indexOf(activeBlk.id), board, cfg) : activeBlk.text} cls={wordClass(activeBlk.text)} state="lifted" />
          </motion.div>
        ) : null}
      </DragOverlay>
    </DndContext>
  )
}

function ActionColumn({
  onRead,
  onUndo,
  onRestart,
  onHint,
  canUndo,
  canRead,
  done,
  row,
}: {
  onRead: () => void
  onUndo: () => void
  onRestart: () => void
  onHint: () => void
  canUndo: boolean
  canRead: boolean
  done: boolean
  row?: boolean
}) {
  return (
    <div className={`flex ${row ? 'flex-row flex-wrap justify-center' : 'flex-col items-stretch'} gap-3`}>
      <IconBtn icon="speaker" label="Läs upp" onClick={onRead} showLabel tone="blue" disabled={!canRead} />
      {!done && <IconBtn icon="bulb" label="Ledtråd" onClick={onHint} showLabel tone="orange" />}
      {!done && <IconBtn icon="undo" label="Ångra" onClick={onUndo} showLabel disabled={!canUndo} />}
      {!done && <IconBtn icon="restart" label="Börja om" onClick={onRestart} showLabel />}
    </div>
  )
}

/** Place typed words onto a fresh board (used when switching from write → blocks). */
function applyText(b: Board, text: string, cfg: Config): Board {
  let board = b
  const toks = tokenize(text)
  for (const t of toks) {
    const id = board.tray.find((x) => normalise(board.blocks[x].text) === normalise(t))
    if (!id) continue
    const slots = [...board.slots]
    if (cfg.mode === 'choose') {
      const col = board.blocks[id].col ?? 0
      if (slots[col]) continue
      slots[col] = id
    } else if (cfg.mode === 'fixed') {
      const i = slots.findIndex((s) => s === null)
      if (i < 0) break
      slots[i] = id
    } else {
      const list = slots.filter((s): s is string => !!s)
      if (list.some((s) => normalise(board.blocks[s].text) === normalise(t))) continue
      list.push(id)
      board = { ...board, slots: [...list, null], tray: board.tray.filter((x) => x !== id) }
      continue
    }
    board = { ...board, slots, tray: board.tray.filter((x) => x !== id) }
  }
  return board
}

/* ------------------------------------------------------------------ */
/*  Write mode (levels 3 & 4)                                           */
/* ------------------------------------------------------------------ */

function WritePanel({ ex, level, onLevel, onNext, nextLabel, carry }: BuilderProps & { carry: React.MutableRefObject<string> }) {
  const model = tokenize(ex.answers[0])
  const starter = ex.starter ?? (ex.type === 'choose' ? '' : model[0])
  const supportWords = useMemo(() => {
    if (level === 4) return []
    if (ex.type === 'choose') return (ex.columns ?? []).flatMap((c) => c.options.map((o) => o.text))
    const base = ex.support ?? model.filter((t) => wordClass(t) !== 'punct')
    const extra = (ex.extra ?? []).filter((t) => wordClass(t) !== 'punct')
    return Array.from(new Set(shuffle([...base, ...extra].filter((w) => w.toLowerCase() !== starter.toLowerCase()))))
  }, [ex, level, model, starter])

  const [text, setText] = useState(() => carry.current || (level === 3 ? starter + ' ' : ''))
  const [done, setDone] = useState(false)
  const [msg, setMsg] = useState(level === 3 ? `${ex.prompt} Använd orden om du vill.` : `${ex.prompt} Du bestämmer!`)
  const [mood, setMood] = useState<'idle' | 'happy' | 'think'>('idle')
  const [fix, setFix] = useState<null | 'cap' | 'punct' | 'spell'>(null)
  const [spell, setSpell] = useState<{ typed: string; want: string } | null>(null)
  /** text the child already got a spelling nudge for – pressing Klar again accepts it (own words are allowed) */
  const nudged = useRef('')
  const known = useMemo(
    () => [...ex.answers.flatMap((a) => tokenize(a)), ...(ex.support ?? []), ...(ex.extra ?? []), ...(ex.columns ?? []).flatMap((c) => c.options.map((o) => o.text))].flatMap((w) => w.split(/\s+/)).filter((w) => wordClass(w) !== 'punct'),
    [ex],
  )
  const [praiseText, setPraiseText] = useState('')
  const ref = useRef<HTMLTextAreaElement>(null)
  const tries = useRef(0)
  const karaoke = useKaraoke()

  useEffect(() => {
    carry.current = text.trim()
  }, [text, carry])

  useEffect(() => {
    ref.current?.focus()
    const el = ref.current
    if (el) el.selectionStart = el.selectionEnd = el.value.length
  }, [])

  const insert = (w: string) => {
    sfx.snap()
    speak(w)
    const el = ref.current
    const start = el?.selectionStart ?? text.length
    const end = el?.selectionEnd ?? text.length
    const before = text.slice(0, start)
    const after = text.slice(end)
    const needSpace = before.length && !/\s$/.test(before)
    const ins = (needSpace ? ' ' : '') + w + ' '
    const next = before + ins + after
    setText(next)
    setFix(null)
    requestAnimationFrame(() => {
      if (el) {
        el.focus()
        el.selectionStart = el.selectionEnd = before.length + ins.length
      }
    })
  }

  const finish = () => {
    tries.current++
    const t = text.trim()
    const words = t.replace(/[.!?,]/g, ' ').split(/\s+/).filter(Boolean)
    if (words.length < 2) {
      sfx.hmm()
      setMood('think')
      setMsg('Skriv några ord till. Vem? Gör vad?')
      return
    }
    if (t[0] !== t[0].toUpperCase()) {
      sfx.hmm()
      setMood('think')
      setFix('cap')
      setMsg('Snart klar! En mening börjar med stor bokstav.')
      return
    }
    if (!/[.!?]$/.test(t)) {
      sfx.hmm()
      setMood('think')
      setFix('punct')
      setMsg('Snart klar! Avsluta med punkt, ? eller !')
      return
    }
    const odd = t !== nudged.current ? spellCheck(t, known) : null
    if (odd) {
      nudged.current = t
      sfx.hmm()
      setMood('think')
      setSpell(odd)
      setFix('spell')
      setMsg(odd.want ? `Kolla stavningen: "${odd.typed}". Menar du "${odd.want}"?` : `Kolla ordet "${odd.typed}". Läs meningen högt – låter det rätt?`)
      return
    }
    setDone(true)
    setMood('happy')
    sfx.success()
    const exact = ex.answers.some((a) => normalise(joinTokens(tokenize(a))) === normalise(t))
    setPraiseText(exact ? praise() : 'Vilken fin mening!')
    setTimeout(() => karaoke.play(tokenize(t)), 1300)
  }

  const scene = ex.type === 'choose' ? { bg: ex.scene.bg, actors: [] } : ex.scene
  const typedTokens = tokenize(text)

  return (
    <div className="mx-auto flex w-full max-w-[1180px] flex-col gap-3 px-3 pb-44 sm:gap-4 sm:px-4 md:min-h-[calc(100dvh-72px)] md:justify-center md:pb-32 lg:min-h-0 lg:justify-start lg:pb-44">
      <div className="relative grid grid-cols-1 items-end gap-2 sm:gap-4 lg:grid-cols-[260px_1fr_260px]">
        <div className="hidden lg:block">
          <Mascot text={done ? undefined : msg} mood={mood} size={120} side="top" />
        </div>
        <SceneCard scene={scene} alive={done} burst={done} />
        <div className="hidden flex-col items-end gap-3 lg:flex">
          <IconBtn icon="speaker" label="Läs upp" onClick={() => karaoke.play(typedTokens)} showLabel tone="blue" />
          {level === 4 && (
            <div className="rounded-2xl bg-white/70 p-3 font-display text-ink-soft">
              <div className="mb-1 font-semibold text-ink">Tänk på:</div>
              <div>👤 Vem?</div>
              <div>⚡ Gör vad?</div>
              <div>📍 Var?</div>
            </div>
          )}
        </div>
        <div className="order-first lg:hidden">
          <Mascot text={done ? undefined : msg} mood={mood} size={64} className="[&_button]:mb-2" />
        </div>
      </div>

      <div className="paper-card mx-auto w-full max-w-[1000px] rounded-[30px] p-5">
        {done ? (
          <div className="flex flex-wrap justify-center gap-x-3 gap-y-3 py-2">
            {typedTokens.map((t, i) => (
              <BlockLook key={i} text={t} cls={wordClass(t)} state={karaoke.idx === i ? 'reading' : 'idle'} />
            ))}
          </div>
        ) : (
          <>
            <label htmlFor="write" className="sr-only">
              Skriv din mening
            </label>
            <textarea
              id="write"
              ref={ref}
              value={text}
              onChange={(e) => {
                setText(e.target.value)
                setFix(null)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  finish()
                }
              }}
              rows={2}
              spellCheck={false}
              placeholder="Skriv här…"
              className="w-full resize-none rounded-2xl border-0 bg-[repeating-linear-gradient(transparent,transparent_54px,#dbe3f5_54px,#dbe3f5_57px)] px-3 py-1 font-display text-[36px] leading-[57px] text-ink outline-none placeholder:text-ink-soft/40"
            />
            <div className="mt-3 flex flex-wrap items-center justify-end gap-3">
              {fix === 'cap' && (
                <Btn
                  tone="purple"
                  size="sm"
                  onClick={() => {
                    setText((t) => capitalize(t.trimStart()))
                    setFix(null)
                  }}
                >
                  ✨ Gör stor bokstav
                </Btn>
              )}
              {fix === 'spell' && spell?.want && (
                <Btn
                  tone="purple"
                  size="sm"
                  onClick={() => {
                    setText((t) => replaceWord(t, spell.typed, spell.want))
                    setFix(null)
                    speak(spell.want)
                  }}
                >
                  ✨ Byt till {spell.want}
                </Btn>
              )}
              {fix === 'punct' && (
                <>
                  {['.', '?', '!'].map((p) => (
                    <Btn
                      key={p}
                      tone="white"
                      size="sm"
                      onClick={() => {
                        setText((t) => t.trimEnd() + p)
                        setFix(null)
                      }}
                    >
                      Lägg till {p}
                    </Btn>
                  ))}
                </>
              )}
              <Btn tone="green" onClick={finish}>
                <Icon name="check" /> Klar
              </Btn>
            </div>
          </>
        )}
      </div>

      <FeedbackSheet open={done} tone="success" title={praiseText} text={text.trim()} speakBody={false}>
        <NextPulse>
          <Btn tone="green" size="lg" onClick={() => onNext(text.trim(), { hints: 0, tries: Math.max(0, tries.current - 1) })} autoFocus>
            {nextLabel ?? 'Nästa'} <Icon name="arrow" />
          </Btn>
        </NextPulse>
      </FeedbackSheet>
      {done ? null : (
        supportWords.length > 0 && (
          <div className="flex flex-wrap items-center justify-center gap-3 rounded-[28px] bg-white/35 p-4">
            <span className="mr-1 font-display font-semibold text-ink-soft">Stödord:</span>
            {supportWords.map((w) => (
              <button key={w} onClick={() => insert(w)} className="focus-visible:outline-none" aria-label={`Lägg till ${w}`}>
                <BlockLook text={w} cls={wordClass(w)} size="md" />
              </button>
            ))}
          </div>
        )
      )}
      <div className="flex justify-center">
        <LevelPicker level={level} onChange={onLevel} />
      </div>
    </div>
  )
}

function guidingQuestion(want: string, i: number): string {
  const c = wordClass(want)
  if (c === 'punct') return 'Hur slutar en mening? Vilket tecken behövs på den lysande platsen?'
  if (i === 0) return c === 'noun' ? 'Vem eller vad handlar meningen om? Titta på bilden.' : 'Vilket ord kan börja meningen? Platsen lyser.'
  if (c === 'verb') return 'Vad händer i bilden? Leta efter ett orange ord.'
  if (c === 'noun') return 'Vem eller vad? Leta efter ett blått ord.'
  if (c === 'adj') return 'Hur ser det ut? Leta efter ett lila ord.'
  return 'Ett litet grönt ord fattas på den lysande platsen.'
}

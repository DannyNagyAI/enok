import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, type TargetAndTransition, type Transition } from 'motion/react'
import { StickerArt, Sticker } from '../art/Scene'
import { BG_MAP } from '../art/backgrounds'
import { BlockLook, CLASS_STYLE } from './WordBlock'
import { Icon, IconBtn, Mascot } from './ui'
import { sfx } from '../lib/sound'
import { speak } from '../lib/speech'
import { load, save } from '../lib/storage'
import { useSettings } from '../lib/settings'
import { UI, speechLang, useWordLang } from '../lib/wordworld-lang'
import {
  ADJS,
  ADJ_MAP,
  PLACES,
  PREPS,
  START,
  SUBJECTS,
  VERBS,
  WORLDS,
  ADJ_ICON,
  TAB_OF,
  VERB_ICON,
  WORLD_ICON,
  changedWord,
  checkMission,
  explain,
  goalOf,
  adjWord,
  missionText,
  prepWord,
  verbWord,
  worldPhrase,
  hintQuestion,
  nextNeed,
  layout,
  missionDone,
  riddleChecks,
  sameState,
  noun,
  sentence,
  setPlace,
  setPrep,
  setSubject,
  setWorld,
  toggleAdj,
  tokens,
  type Mission,
  type Placed,
  type Need,
  type Tab,
  type Token,
  type WorldState,
} from '../lib/wordworld'

/* ------------------------------------------------------------------ */
/*  The living picture                                                  */
/* ------------------------------------------------------------------ */

const BASE = 200

function verbLoop(verb: string, calm: boolean, hasPlace: boolean): { animate: TargetAndTransition; transition: Transition } {
  if (calm) return { animate: { rotate: verb === 'sover' ? -10 : 0 }, transition: { duration: 0.3 } }
  const loop = (duration: number, extra: Transition = {}): Transition => ({ duration, repeat: Infinity, ease: 'easeInOut', ...extra })
  switch (verb) {
    case 'sover':
      return { animate: { rotate: -10, scaleY: [1, 0.95, 1] }, transition: { rotate: { duration: 0.4 }, scaleY: loop(2.6) } }
    case 'hoppar':
      return { animate: { y: [0, -80, 0, 0], scaleY: [1, 1.06, 0.9, 1] }, transition: loop(1.1, { times: [0, 0.38, 0.72, 1], ease: 'easeOut' }) }
    case 'dansar':
      return { animate: { rotate: [-13, 13, -13], y: [0, -16, 0, -16, 0] }, transition: loop(0.9) }
    case 'flyger':
      return { animate: { y: [0, -26, 0], rotate: [-5, 5, -5] }, transition: loop(1.8) }
    case 'springer': {
      const a = hasPlace ? 50 : 150
      return { animate: { x: [-a, a, -a] }, transition: loop(2.6, { ease: 'linear' }) }
    }
    case 'snurrar':
      return { animate: { rotate: [0, 360] }, transition: { duration: 1.5, repeat: Infinity, ease: 'linear' } }
    case 'simmar':
      return { animate: { x: [-40, 40, -40], y: [0, -12, 0, 12, 0], rotate: [-7, 7, -7] }, transition: loop(3) }
    case 'sjunger':
      return { animate: { rotate: [-5, 5, -5], scaleY: [1, 1.05, 1] }, transition: loop(1.2) }
    default:
      return { animate: {}, transition: {} }
  }
}

/** A sticker standing with its feet at (0, 0). */
function StandingSticker({ id, pre, filter }: { id: string; pre: string; filter?: string }) {
  return (
    <g filter={filter}>
      <svg x={-BASE / 2} y={-BASE} width={BASE} height={BASE} viewBox="0 0 100 100" overflow="visible">
        <StickerArt id={id} idPrefix={pre} />
      </svg>
    </g>
  )
}

function Floaters({ glyph, color, size, calm, left }: { glyph: string; color: string; size: number; calm: boolean; left?: boolean }) {
  return (
    <g transform={`translate(${left ? -size * 0.42 : size * 0.28} ${-size * 0.92})`}>
      {[0, 1, 2].map((i) => (
        <text
          key={i}
          x={i * 16}
          y={-i * (calm ? 26 : 0)}
          fontSize={30 + i * 8}
          fontWeight={800}
          fill={color}
          stroke="#fff"
          strokeWidth={3}
          paintOrder="stroke"
          className={calm ? '' : 'ww-float'}
          style={{ fontFamily: 'var(--font-display)', animationDelay: `${i * 0.8}s` }}
        >
          {glyph}
        </text>
      ))}
    </g>
  )
}

function Effects({ state, size, calm }: { state: WorldState; size: number; calm: boolean }) {
  const out: ReactNode[] = []
  if (state.verb === 'sover') out.push(<Floaters key="z" glyph="Z" color="#4a6fd4" size={size} calm={calm} />)
  if (state.verb === 'sjunger') out.push(<Floaters key="n" glyph="♪" color="#8448cc" size={size} calm={calm} />)
  if (state.adjs.includes('glada')) out.push(<Floaters key="h" glyph="♥" color="#ff5a8a" size={size} calm={calm} left />)
  if (state.adjs.includes('arga'))
    out.push(
      <motion.g
        key="a"
        transform={`translate(0 ${-size * 1.08})`}
        animate={calm ? {} : { x: [-4, 4, -4] }}
        transition={{ duration: 0.4, repeat: Infinity }}
      >
        <ellipse cx={-18} cy={0} rx={22} ry={15} fill="#5b6283" />
        <ellipse cx={10} cy={-6} rx={26} ry={19} fill="#5b6283" />
        <ellipse cx={30} cy={4} rx={17} ry={12} fill="#5b6283" />
        <path d="M4 12 L-6 30 L4 30 L-4 46 L14 24 L4 24 L12 12 Z" fill="#ffd24d" />
      </motion.g>,
    )
  if (state.adjs.includes('magiska'))
    out.push(
      <motion.g key="m" animate={calm ? {} : { rotate: 360 }} transition={{ duration: 6, repeat: Infinity, ease: 'linear' }} style={{ transformOrigin: `0px ${-size / 2}px` }}>
        {[0, 72, 144, 216, 288].map((d) => {
          const r = size * 0.62
          const x = Math.cos((d * Math.PI) / 180) * r
          const y = -size / 2 + Math.sin((d * Math.PI) / 180) * r
          return (
            <text key={d} x={x} y={y} fontSize={26} fill="#ffcf3f" stroke="#fff" strokeWidth={2} paintOrder="stroke" textAnchor="middle">
              ✦
            </text>
          )
        })}
      </motion.g>,
    )
  return <>{out}</>
}

function Actor({
  id,
  at,
  pre,
  calm,
  children,
  filter,
  loop,
  testId,
}: {
  id: string
  at: Placed
  pre: string
  calm: boolean
  children?: ReactNode
  filter?: string
  loop?: { animate: TargetAndTransition; transition: Transition }
  testId: string
}) {
  const spring: Transition = calm ? { duration: 0 } : { type: 'spring', stiffness: 170, damping: 18 }
  return (
    <motion.g
      data-actor={testId}
      data-sticker={id}
      data-size={Math.round(at.size)}
      initial={false}
      animate={{ x: at.x, y: at.y }}
      transition={spring}
    >
      <motion.g initial={false} animate={{ scale: at.size / BASE }} transition={spring} style={{ transformOrigin: '50% 100%', transformBox: 'fill-box' }}>
        <motion.g key={loop ? JSON.stringify(loop.animate) : 'still'} animate={loop?.animate} transition={loop?.transition} style={{ transformOrigin: '50% 60%', transformBox: 'fill-box' }}>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.g
              key={id}
              initial={calm ? false : { scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={calm ? { opacity: 0 } : { scale: 0, opacity: 0 }}
              transition={calm ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 17 }}
              style={{ transformOrigin: '50% 100%', transformBox: 'fill-box' }}
            >
              <StandingSticker id={id} pre={`${pre}${id}`} filter={filter} />
            </motion.g>
          </AnimatePresence>
        </motion.g>
      </motion.g>
      {children}
    </motion.g>
  )
}

export function WorldScene({ state, className = '', still = false, label, testWords }: { state: WorldState; className?: string; still?: boolean; label?: string; testWords?: boolean }) {
  const settings = useSettings()
  const lang = useWordLang()
  const calm = settings.calm || still
  const rid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const pre = 'ww' + rid
  const l = layout(state)
  const bg = BG_MAP[state.world ?? 'meadow']
  const tint = state.adjs.map((a) => ADJ_MAP[a].tint).find(Boolean)
  const magic = state.adjs.includes('magiska')
  const filter = tint || magic ? `url(#${pre}fx)` : undefined
  const loop = verbLoop(state.verb, calm, !!l.place)
  const subject = (
    <Actor key="subject" testId="subject" id={state.subject} at={l.subject} pre={pre + 's'} calm={calm} filter={filter} loop={loop}>
      <Effects state={state} size={l.subject.size} calm={calm} />
    </Actor>
  )
  const place = l.place && state.place ? <Actor key="place" testId="place" id={state.place} at={l.place} pre={pre + 'p'} calm={calm} /> : null
  return (
    <svg
      viewBox="0 0 800 500"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={label ?? sentence(state, lang)}
      className={className}
      data-words={testWords ? JSON.stringify(tokens(state, lang).filter((t) => t.role !== 'article' && t.role !== 'end').map((t) => [t.role, t.text.toLowerCase()])) : undefined}
    >
      <defs>
        <filter id={`${pre}fx`} x="-30%" y="-30%" width="160%" height="160%">
          {tint ? (
            <feColorMatrix
              type="matrix"
              values={[0, 1, 2]
                .map((c) => {
                  const t = tint[c]
                  return `${0.3 * t * 1.35} ${0.59 * t * 1.35} ${0.11 * t * 1.35} 0 ${t * 0.1}`
                })
                .concat('0 0 0 1 0')
                .join(' ')}
            />
          ) : (
            <feColorMatrix type="saturate" values="1" />
          )}
          {magic && <feDropShadow dx="0" dy="0" stdDeviation="7" floodColor="#ffd24d" floodOpacity="0.95" />}
        </filter>
      </defs>
      <AnimatePresence initial={false}>
        <motion.g key={bg.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: calm ? 0 : 0.5 }}>
          {bg.render(pre + 'bg' + bg.id)}
        </motion.g>
      </AnimatePresence>
      {l.behind ? (
        <>
          {subject}
          {place}
        </>
      ) : (
        <>
          {place}
          {subject}
        </>
      )}
    </svg>
  )
}

/* ------------------------------------------------------------------ */
/*  Word palette                                                        */
/* ------------------------------------------------------------------ */

const TABS: { id: Tab; cls: keyof typeof CLASS_STYLE }[] = [
  { id: 'vem', cls: 'noun' },
  { id: 'hur', cls: 'adj' },
  { id: 'gor', cls: 'verb' },
  { id: 'var', cls: 'small' },
  { id: 'varld', cls: 'phrase' },
]

/** A tiny picture of where: a box and a red ball. */
function PrepIcon({ prep }: { prep: string }) {
  const box = { x: 9, y: 15, w: 12, h: 10 }
  const ball: Record<string, [number, number]> = { på: [15, 11], under: [15, 25], över: [15, 4], bredvid: [4, 21], bakom: [20, 12], framför: [11, 23], i: [15, 20] }
  const raised = prep === 'under'
  const [bx, by] = ball[prep] ?? [15, 10]
  const b = <circle cx={bx} cy={by} r={3.6} fill="#e8384f" stroke="#fff" strokeWidth={1.2} />
  return (
    <svg viewBox="0 0 30 30" width={26} height={26} aria-hidden>
      {prep === 'bakom' && b}
      <rect x={box.x} y={raised ? 7 : box.y} width={box.w} height={box.h} rx={2} fill="#7d86a8" />
      {prep !== 'bakom' && b}
    </svg>
  )
}

function Choice({
  text,
  cls,
  on,
  onClick,
  sticker,
  label,
  icon,
  hint,
}: {
  text: string
  cls: keyof typeof CLASS_STYLE
  on: boolean
  onClick: () => void
  sticker?: string
  label?: string
  icon?: ReactNode
  hint?: boolean
}) {
  return (
    <motion.button
      whileTap={{ scale: 0.92 }}
      onClick={onClick}
      aria-pressed={on}
      aria-label={label ?? text}
      className="relative focus-visible:outline-none"
    >
      <BlockLook text={text} cls={cls as never} size="md" state={hint ? 'hint' : on ? 'ok' : 'idle'} className={sticker || icon ? '!pl-[42px]' : ''}>
        {null}
      </BlockLook>
      {(icon || sticker) && (
        <span aria-hidden className="pointer-events-none absolute left-1.5 top-[45%] grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-[17px] leading-none shadow-sm">
          {icon ?? <Sticker id={sticker!} size={30} />}
        </span>
      )}
      {on && (
        <span className="absolute -right-1.5 -top-2 grid h-6 w-6 place-items-center rounded-full bg-[#34c47c] text-white shadow">
          <Icon name="check" size={14} />
        </span>
      )}
    </motion.button>
  )
}

/* ------------------------------------------------------------------ */
/*  The game                                                            */
/* ------------------------------------------------------------------ */

export function WordWorld({
  mission,
  onSolved,
  embedded = false,
  start = START,
  riddle,
  onChange,
}: {
  mission?: Mission | null
  /** meta: hints used and the finished sentence – for the Lärlogg */
  onSolved?: (meta: { hints: number; words: number }) => void
  embedded?: boolean
  start?: WorldState
  /** Bildgåtan: the picture to copy with words */
  riddle?: WorldState
  onChange?: (s: WorldState) => void
}) {
  const [state, setState] = useState<WorldState>(start)
  const [tab, setTab] = useState<Tab>('gor')
  const lang = useWordLang()
  const ui = UI[lang]
  const talk = (text: string, opts: { force?: boolean } = {}) => speak(text, { ...opts, lang: speechLang(lang) })
  const [say, setSay] = useState<string>(riddle ? ui.start.riddle : mission ? ui.start.mission : ui.start.free)
  const [reading, setReading] = useState(-1)
  const [hint, setHint] = useState(0)
  const { settings } = useSettings()
  useEffect(() => {
    if (mission && settings.autoRead) talk(ui.missionSpeak(missionText(mission, lang)))
    else if (riddle && settings.autoRead) talk(ui.riddleSpeak)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const solved = useRef(false)
  const hintsUsed = useRef(0)
  const wordCount = (st: WorldState) => tokens(st, lang).filter((t) => t.role !== 'end').reduce((n, t) => n + t.text.split(' ').length, 0)
  // A new language: Saga starts over in that language (the picture stays as it is)
  const firstLang = useRef(lang)
  useEffect(() => {
    if (firstLang.current === lang) return
    firstLang.current = lang
    setSay(riddle ? ui.start.riddle : mission ? ui.start.mission : ui.start.free)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang])
  const toks = useMemo(() => tokens(state, lang), [state, lang])

  useEffect(() => {
    onChange?.(state)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state])

  useEffect(() => {
    if (!riddle || solved.current || !sameState(riddle, state)) return
    solved.current = true
    const t = window.setTimeout(() => onSolved?.({ hints: hintsUsed.current, words: wordCount(state) }), 900)
    return () => window.clearTimeout(t)
  }, [riddle, state, onSolved])

  useEffect(() => {
    if (!mission || solved.current || !missionDone(mission, state)) return
    solved.current = true
    const t = window.setTimeout(() => onSolved?.({ hints: hintsUsed.current, words: wordCount(state) }), 1100)
    return () => window.clearTimeout(t)
  }, [mission, state, onSolved])

  // What is missing next (Uppdrag and Bildgåtan) – its tab breathes so the child knows where to look
  const need: Need | null = riddle ? nextNeed(goalOf(riddle), state, true) : mission ? nextNeed(mission.goal, state) : null
  const needTab = need ? TAB_OF[need.kind] : null
  useEffect(() => setHint(0), [state])

  const change = (next: WorldState) => {
    sfx.pop()
    const long = explain(state, next, lang)
    setSay(long)
    // Saga explains a word class once – after that she only says the word (less talk, less noise)
    const cw = changedWord(state, next, lang)
    if (settings.autoRead) {
      const seen = load<string[]>('ordmagi:explained', [])
      if (!cw || !seen.includes(cw.kind)) {
        talk(long)
        if (cw) save('ordmagi:explained', [...seen, cw.kind])
      } else talk(cw.word)
    }
    setState(next)
  }

  const apply = (n: Need) => {
    if (n.kind === 'subject') return change(setSubject(state, n.id))
    if (n.kind === 'adj') return change(toggleAdj(state, n.id))
    if (n.kind === 'verb') return change({ ...state, verb: n.id })
    if (n.kind === 'prep') return change(n.remove ? { ...state, prep: null, place: null } : setPrep(state, n.id))
    if (n.kind === 'place') return change(setPlace(state, n.id))
    if (n.kind === 'world') return change(setWorld(state, n.id as WorldState['world'] & string))
  }

  /** Ledtråd: 1) a question and the right tab, 2) the word glows, 3) Saga places it. */
  const giveHint = () => {
    if (!need) return
    hintsUsed.current++
    sfx.sparkle()
    const step = hint + 1
    if (step === 1) {
      const q = hintQuestion(need, state, lang)
      setSay(q)
      talk(q, { force: true })
      if (!need.remove) setTab(TAB_OF[need.kind])
      setHint(1)
    } else if (step === 2) {
      const q = need.remove ? ui.hintRemove : ui.hintGlow
      setTab(TAB_OF[need.kind])
      setSay(q)
      talk(q, { force: true })
      setHint(2)
    } else {
      apply(need)
    }
  }
  const glow = (kind: Need['kind'], id: string) => hint >= 2 && !!need && !need.remove && need.id === id && (need.kind === kind || (kind === 'place' && need.kind === 'place'))

  const read = () => {
    const n = toks.length
    talk(sentence(state, lang), { force: true })
    toks.forEach((_, i) => window.setTimeout(() => setReading(i), i * 430))
    window.setTimeout(() => setReading(-1), n * 430 + 300)
  }

  const tapToken = (t: Token) => {
    if (t.role === 'adj' && t.ref) change(toggleAdj(state, t.ref))
    else if (t.role === 'world') change({ ...state, world: null })
    else if (t.role === 'prep' || t.role === 'place') change({ ...state, prep: null, place: null })
    else if (t.role === 'subject') setTab('vem')
    else if (t.role === 'verb') setTab('gor')
  }

  const checks = riddle ? riddleChecks(riddle, state, lang) : mission ? checkMission(mission, state, lang) : []
  const sceneCap = embedded
    ? '[--scene-cap:560px] [--scene-chrome:380px]'
    : riddle
      ? '[--scene-cap:1000px] [--scene-chrome:180px]'
      : '[--scene-cap:720px] [--scene-chrome:470px] lg:[--scene-chrome:420px]'

  return (
    <div className={`gap-3 sm:gap-4 ${embedded ? 'grid' : 'flex flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start'}`}>
      <div className={`flex min-w-0 flex-col gap-3 ${embedded ? '' : 'max-lg:contents'}`}>
        {(mission || riddle) && (
          <div className="flex flex-wrap items-center gap-2 rounded-[22px] bg-white/85 px-3 py-2 shadow-[0_3px_0_rgba(0,0,0,0.08)]" data-testid={riddle ? 'ww-riddle' : undefined}>
            {mission ? (
              <button onClick={() => talk(missionText(mission, lang), { force: true })} className="mr-1 flex items-center gap-2 text-left font-display text-lg font-bold text-ink sm:text-xl" data-testid="ww-mission">
                <span className="rounded-full bg-[#ffcf3f] px-2.5 py-0.5 text-sm">{ui.missionBadge}</span>
                {missionText(mission, lang)}
                <Icon name="speaker" size={18} className="text-sky-deep" />
              </button>
            ) : (
              <span className="mr-1 flex items-center gap-2 font-display text-lg font-bold text-ink sm:text-xl">
                <span className="rounded-full bg-[#ff9fbd] px-2.5 py-0.5 text-sm">{ui.riddleBadge}</span>
                {ui.riddleTask}
              </span>
            )}
            <div className="flex flex-wrap items-center gap-1.5" aria-label={ui.needs}>
              {checks.map((c, i) => (
                <button
                  key={i}
                  onClick={() => (sfx.tap(), setTab(TAB_OF[c.kind]))}
                  className={`flex items-center gap-1 rounded-full px-3 py-1 font-display text-sm font-semibold ${c.ok ? 'bg-[#dff7e9] text-[#11683f]' : 'bg-[#f1f3f9] text-ink-soft hover:bg-white'}`}
                >
                  {c.ok ? <Icon name="check" size={14} /> : <span className="h-2.5 w-2.5 rounded-full" style={{ background: CLASS_STYLE[c.kind === 'subject' || c.kind === 'place' ? 'noun' : c.kind === 'adj' ? 'adj' : c.kind === 'verb' ? 'verb' : c.kind === 'prep' ? 'small' : 'phrase'].edge }} />}
                  {c.label}
                  <span className="sr-only">{c.ok ? ui.done : ui.notYet}</span>
                </button>
              ))}
            </div>
            {need && <IconBtn icon="bulb" label={ui.hint} showLabel tone="orange" onClick={giveHint} className="ml-auto max-sm:h-11" />}
          </div>
        )}
        <div className={`flex flex-col gap-2 ${embedded ? '' : 'max-lg:sticky max-lg:top-2 max-lg:z-30'}`}>
        <div className={`scene-fit ${sceneCap} relative overflow-hidden rounded-[28px] border-[5px] border-white bg-white shadow-[var(--shadow-card)]`}>
          {riddle ? (
            <div className="grid grid-cols-2 gap-1.5">
              <figure className="relative">
                <WorldScene state={riddle} label={ui.riddleLabel} testWords className="block aspect-[16/10] w-full rounded-l-[22px]" />
                <figcaption className="absolute left-2 top-2 rounded-full bg-[#ff9fbd] px-2.5 py-0.5 font-display text-xs font-bold text-ink shadow sm:text-sm">{ui.riddlePic}</figcaption>
              </figure>
              <figure className="relative">
                <WorldScene state={state} className="block aspect-[16/10] w-full rounded-r-[22px]" />
                <figcaption className="absolute left-2 top-2 rounded-full bg-white px-2.5 py-0.5 font-display text-xs font-bold text-ink shadow sm:text-sm">{ui.yourPic}</figcaption>
              </figure>
            </div>
          ) : (
            <WorldScene state={state} className="block aspect-[16/10] w-full rounded-[22px]" />
          )}
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.button
              key={say}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              onClick={() => talk(say, { force: true })}
              className={`flex w-full items-center gap-2 px-2 pb-0.5 pt-1.5 text-left font-display text-[15px] leading-snug text-ink sm:text-base ${embedded ? '' : 'lg:hidden'}`}
            >
              <span className="min-w-0 flex-1">{say}</span>
              <Icon name="speaker" size={16} className="shrink-0 text-sky-deep" />
            </motion.button>
          </AnimatePresence>
        </div>
        <div className={`flex items-center gap-2 rounded-[24px] px-2 py-2.5 sm:px-3 sm:py-3 ${embedded ? 'bg-white/70' : 'bg-white/95 shadow-[0_3px_0_rgba(0,0,0,0.08)] lg:bg-white/70 lg:shadow-none'}`}>
          <IconBtn icon="speaker" label={ui.readAloud} onClick={read} tone="blue" className="shrink-0" />
          <div className="flex min-w-0 flex-1 flex-wrap items-center justify-center gap-x-1.5 gap-y-3 sm:gap-x-2" aria-label={ui.sentence} data-testid="ww-sentence">
          <AnimatePresence mode="popLayout" initial={false}>
            {toks.map((t, i) => {
              if (t.role === 'end') return null
              const endsHere = toks[i + 1]?.role === 'end'
              const removable = t.role === 'adj' || t.role === 'world' || t.role === 'prep' || t.role === 'place'
              const tooMuch =
                hint >= 2 &&
                !!need?.remove &&
                ((need.kind === 'adj' && t.ref === need.id) || (need.kind === 'prep' && (t.role === 'prep' || t.role === 'place')) || (need.kind === 'world' && t.role === 'world'))
              const look = <BlockLook text={t.text} cls={t.cls} size="md" state={reading === i ? 'reading' : tooMuch ? 'hint' : 'idle'} />
              const key = t.role + (t.ref ?? '') + (t.role === 'article' ? '' : t.text.toLowerCase())
              return (
                <motion.span
                  key={key}
                  layout
                  initial={{ scale: 0.4, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.4, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 26 }}
                  className="relative inline-flex items-end gap-1"
                >
                  {t.role === 'article' ? (
                    look
                  ) : (
                    <button onClick={() => tapToken(t)} aria-label={removable ? ui.tapRemove(t.text) : ui.tapSwap(t.text)} className="relative focus-visible:outline-none">
                      {look}
                      {removable && (
                        <span className="absolute -right-1.5 -top-2 grid h-5 w-5 place-items-center rounded-full bg-white text-ink-soft shadow">
                          <Icon name="close" size={11} />
                        </span>
                      )}
                    </button>
                  )}
                  {endsHere && <BlockLook text="." cls="punct" size="md" state={reading === i + 1 ? 'reading' : 'idle'} className="!min-w-[34px]" />}
                </motion.span>
              )
            })}
          </AnimatePresence>
          </div>
        </div>
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-3">
        <Mascot text={say} speakText={false} size={embedded ? 52 : 64} className={`[&_button]:mb-1 ${embedded ? 'hidden' : 'hidden lg:flex'}`} />
        <div className="rounded-[26px] bg-white/80 p-2 shadow-[0_3px_0_rgba(0,0,0,0.08)]">
          <div className="grid grid-cols-5 gap-1" role="tablist" aria-label={ui.groups}>
            {TABS.map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => (sfx.tap(), setTab(t.id))}
                className={`flex flex-col items-center justify-center gap-1 rounded-2xl px-0.5 py-1.5 text-center font-display text-[13px] font-semibold leading-[1.05] transition-colors sm:text-[15px] ${
                  tab === t.id ? 'bg-white text-ink shadow-[0_3px_0_rgba(0,0,0,0.1)]' : 'text-ink-soft hover:bg-white/60'
                } ${needTab === t.id && !need?.remove ? 'ww-pulse' : ''}`}
                data-next={needTab === t.id ? 'true' : undefined}
              >
                <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: CLASS_STYLE[t.cls].edge }} />
                {ui.tabs[t.id]}
              </button>
            ))}
          </div>
          <div role="tabpanel" aria-label={ui.tabs[tab]} className="flex min-h-[132px] flex-wrap content-start justify-center gap-x-2.5 gap-y-4 px-1 pb-2 pt-5">
            {tab === 'vem' &&
              SUBJECTS.map((id) => <Choice key={id} text={noun(id, lang)} cls="noun" sticker={id} hint={glow('subject', id)} on={state.subject === id} onClick={() => change(setSubject(state, id))} />)}
            {tab === 'hur' && ADJS.map((a) => <Choice key={a.id} text={adjWord(a.id, lang)} cls="adj" icon={ADJ_ICON[a.id]} hint={glow('adj', a.id)} on={state.adjs.includes(a.id)} onClick={() => change(toggleAdj(state, a.id))} />)}
            {tab === 'gor' && VERBS.map((v) => <Choice key={v.id} text={verbWord(v.id, lang)} cls="verb" icon={VERB_ICON[v.id]} hint={glow('verb', v.id)} on={state.verb === v.id} onClick={() => v.id !== state.verb && change({ ...state, verb: v.id })} />)}
            {tab === 'var' && (
              <>
                <div className="flex w-full flex-wrap justify-center gap-2.5">
                  {PREPS.map((p) => (
                    <Choice key={p.id} text={prepWord(p.id, lang)} cls="small" icon={<PrepIcon prep={p.id} />} hint={glow('prep', p.id)} on={state.prep === p.id} onClick={() => change(setPrep(state, p.id))} />
                  ))}
                </div>
                <div className="flex w-full flex-wrap justify-center gap-x-2.5 gap-y-4 pt-1">
                  {PLACES.map((id) => (
                    <Choice key={id} text={noun(id, lang)} cls="noun" sticker={id} hint={glow('place', id)} on={state.place === id} onClick={() => change(setPlace(state, id))} />
                  ))}
                </div>
              </>
            )}
            {tab === 'varld' &&
              WORLDS.map((w) => <Choice key={w.id} text={worldPhrase(w.id, lang)} cls="phrase" icon={WORLD_ICON[w.id]} hint={glow('world', w.id)} on={state.world === w.id} onClick={() => change(setWorld(state, w.id))} />)}
          </div>
        </div>
      </div>
    </div>
  )
}

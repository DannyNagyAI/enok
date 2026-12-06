import { Children, isValidElement, useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type PointerEvent as RPointerEvent, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { foxPaint } from '../art/stickers'
import { Paint } from '../art/paint'
import { sfx } from '../lib/sound'
import { speak } from '../lib/speech'
import { useSettings } from '../lib/settings'
import { go } from '../lib/router'

/* ------------------------------------------------------------------ */
/*  Icons (inline, rounded)                                             */
/* ------------------------------------------------------------------ */

const paths: Record<string, ReactNode> = {
  home: <path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" />,
  back: <path d="M15 5 8 12l7 7" fill="none" />,
  close: <path d="M6 6l12 12M18 6 6 18" fill="none" />,
  speaker: (
    <>
      <path d="M4 9h4l5-4v14l-5-4H4z" />
      <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" />
    </>
  ),
  undo: <path d="M9 7 4 12l5 5M4 12h10a6 6 0 0 1 0 12h-2" fill="none" transform="translate(0 -3)" />,
  restart: <path d="M4 12a8 8 0 1 0 3-6.2M4 4v5h5" fill="none" />,
  bulb: (
    <>
      <path d="M9 18h6M10 21h4" fill="none" />
      <path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" />
    </>
  ),
  gear: <path fillRule="evenodd" strokeWidth={1.6} d="M18.69 9.93L21.43 10.19L21.43 13.81L18.69 14.07L18.19 15.27L19.95 17.38L17.38 19.95L15.27 18.19L14.07 18.69L13.81 21.43L10.19 21.43L9.93 18.69L8.73 18.19L6.62 19.95L4.05 17.38L5.81 15.27L5.31 14.07L2.57 13.81L2.57 10.19L5.31 9.93L5.81 8.73L4.05 6.62L6.62 4.05L8.73 5.81L9.93 5.31L10.19 2.57L13.81 2.57L14.07 5.31L15.27 5.81L17.38 4.05L19.95 6.62L18.19 8.73ZM12 8.2a3.8 3.8 0 1 0 0 7.6a3.8 3.8 0 1 0 0-7.6Z" />,
  check: <path d="M5 12.5 10 17l9-10" fill="none" />,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" fill="none" />,
  pause: <path d="M8 5v14M16 5v14" fill="none" />,
  print: (
    <>
      <path d="M7 9V3h10v6" fill="none" />
      <rect x="3" y="9" width="18" height="8" rx="2" />
      <path d="M7 14h10v7H7z" fill="#fff" />
    </>
  ),
  download: <path d="M12 3v12M6 10l6 6 6-6M4 20h16" fill="none" />,
  edit: <path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4" fill="none" />,
  trash: <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" fill="none" />,
  plus: <path d="M12 5v14M5 12h14" fill="none" />,
  play: <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />,
  minus: <path d="M5 12h14" fill="none" />,
  rotl: <path d="M4 12a8 8 0 1 0 2.5-5.8M4 3v5h5" fill="none" />,
  rotr: <path d="M20 12a8 8 0 1 1-2.5-5.8M20 3v5h-5" fill="none" />,
  flip: <path d="M12 3v18M8 7 3 12l5 5zM16 7l5 5-5 5z" />,
  front: <path d="M8 8h12v12H8zM4 4h12v2H6v10H4z" />,
  book: <path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM6 19h13v2H6" />,
  sparkle: <path d="M12 2l2.2 6.3L20 10l-5.8 1.7L12 18l-2.2-6.3L4 10l5.8-1.7z" />,
  lock: (
    <>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" />
    </>
  ),
}

export function Icon({ name, size = 24, className }: { name: keyof typeof paths | string; size?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={className}
      fill="currentColor"
      stroke="currentColor"
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {paths[name]}
    </svg>
  )
}

/* ------------------------------------------------------------------ */
/*  Buttons                                                             */
/* ------------------------------------------------------------------ */

type Tone = 'green' | 'blue' | 'orange' | 'purple' | 'white' | 'pink' | 'teal'
// Button colours are deliberately NOT the word-class colours (blue/orange/purple/green
// belong to word blocks). Navy = go forward, yellow = help, white = tools, red = remove.
const TONES: Record<Tone, string> = {
  green: 'bg-gradient-to-b from-[#454c7c] to-[#2b2f4a] text-white',
  purple: 'bg-gradient-to-b from-[#454c7c] to-[#2b2f4a] text-white',
  teal: 'bg-gradient-to-b from-[#454c7c] to-[#2b2f4a] text-white',
  blue: 'bg-white text-ink',
  orange: 'bg-gradient-to-b from-[#ffe58f] to-[#ffd24d] text-ink',
  pink: 'bg-gradient-to-b from-[#f06a6e] to-[#d93a3f] text-white',
  white: 'bg-white text-ink',
}

/** Plain text inside a React tree – used so buttons can read themselves aloud. */
function textOf(node: ReactNode): string {
  let out = ''
  Children.forEach(node, (c) => {
    if (typeof c === 'string' || typeof c === 'number') out += ' ' + c
    else if (isValidElement<{ children?: ReactNode }>(c)) out += ' ' + textOf(c.props.children)
  })
  return out.replace(/\s+/g, ' ').trim()
}

/**
 * Children who can't read yet hear what a button does: after resting the mouse on it
 * for a moment, or when it gets keyboard focus. (Touch taps just do the action.)
 */
let usingKeyboard = false
if (typeof window !== 'undefined') {
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Tab' || e.key.startsWith('Arrow')) usingKeyboard = true
  }, true)
  window.addEventListener('pointerdown', () => (usingKeyboard = false), true)
}

export function useSay(text?: string) {
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  return {
    onPointerEnter: (e: RPointerEvent) => {
      if (!text || e.pointerType !== 'mouse') return
      clearTimeout(timer.current)
      timer.current = window.setTimeout(() => speak(text), 650)
    },
    onPointerLeave: () => clearTimeout(timer.current),
    onFocus: () => {
      if (text && usingKeyboard) speak(text)
    },
  }
}

export function Btn({
  tone = 'white',
  size = 'md',
  className = '',
  children,
  onClick,
  autoFocus,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: Tone; size?: 'sm' | 'md' | 'lg' }) {
  // focus without scrolling – a button appearing must never move the page under the child's finger
  const ref = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (autoFocus) ref.current?.focus({ preventScroll: true })
  }, [autoFocus])
  const sz = size === 'lg' ? 'px-8 py-4 text-2xl rounded-3xl' : size === 'sm' ? 'px-3 py-2 text-base rounded-2xl' : 'px-5 py-3 text-lg rounded-2xl'
  const say = useSay(textOf(children) || rest['aria-label'])
  return (
    <button
      ref={ref}
      {...say}
      {...rest}
      onClick={(e) => {
        sfx.tap()
        onClick?.(e)
      }}
      className={`btn-3d font-display font-semibold inline-flex items-center justify-center gap-2 select-none disabled:opacity-40 disabled:saturate-0 disabled:pointer-events-none ${TONES[tone]} ${sz} ${className}`}
    >
      {children}
    </button>
  )
}

export function IconBtn({
  icon,
  label,
  onClick,
  tone = 'white',
  active,
  className = '',
  showLabel,
  disabled,
}: {
  icon: string
  label: string
  onClick?: () => void
  tone?: Tone
  active?: boolean
  className?: string
  showLabel?: boolean
  disabled?: boolean
}) {
  const say = useSay(label)
  return (
    <button
      {...say}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={() => {
        sfx.tap()
        onClick?.()
      }}
      className={`btn-3d inline-flex items-center justify-center gap-2 rounded-2xl font-display font-semibold disabled:opacity-35 disabled:saturate-0 disabled:pointer-events-none ${
        showLabel ? 'h-14 min-w-16 flex-col gap-0.5 px-2 sm:h-12 sm:w-auto sm:flex-row sm:gap-2 sm:px-4' : 'w-12 h-12'
      } ${active ? 'ring-4 ring-[#ffcf3f]' : ''} ${TONES[tone]} ${className}`}
    >
      <Icon name={icon} size={22} />
      {showLabel && <span className="text-[11px] leading-none sm:text-base">{label}</span>}
    </button>
  )
}

/* ------------------------------------------------------------------ */
/*  Mascot – Saga the fox                                               */
/* ------------------------------------------------------------------ */

export function Mascot({
  text,
  size = 120,
  mood = 'idle',
  className = '',
  side = 'right',
  speakText = true,
}: {
  text?: string
  size?: number
  mood?: 'idle' | 'happy' | 'think'
  className?: string
  side?: 'right' | 'top'
  speakText?: boolean
}) {
  const { calm, settings } = useSettings()
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    // Screens keep one Saga for phones and one for computers; only the visible one talks.
    const visible = !!box.current && box.current.getClientRects().length > 0
    if (text && speakText && settings.autoRead && visible) speak(text)
  }, [text, speakText, settings.autoRead])
  return (
    <div ref={box} className={`flex ${side === 'top' ? 'flex-col-reverse items-center' : 'items-end'} gap-2 ${className}`}>
      <motion.div
        key={mood}
        animate={calm ? {} : mood === 'happy' ? { y: [0, -18, 0, -10, 0], rotate: [0, -6, 6, 0] } : mood === 'think' ? { rotate: [0, -5, 5, 0] } : {}}
        transition={{ duration: mood === 'happy' ? 0.9 : 0.6 }}
        className="shrink-0 drop-shadow-[0_8px_10px_rgba(30,40,90,0.25)]"
      >
        <FoxFace size={size} mood={mood} />
      </motion.div>
      <AnimatePresence mode="popLayout">
        {text && (
          <motion.button
            key={text}
            initial={{ opacity: 0, scale: 0.85, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 400, damping: 26 }}
            onClick={() => speak(text, { force: true })}
            className={`relative mb-6 ${side === 'top' ? 'max-w-[250px]' : 'max-w-[260px]'} rounded-3xl bg-white px-4 py-2.5 text-left font-display text-base leading-snug text-ink shadow-[var(--shadow-soft)] sm:py-3 sm:text-lg ${
              side === 'top' ? 'mb-0' : ''
            }`}
            title="Lyssna"
          >
            <span>{text}</span>
            <Icon name="speaker" size={18} className="ml-2 inline -mt-1 text-sky-deep" />
            {side === 'right' && <span className="absolute -left-2 bottom-4 h-5 w-5 rotate-45 rounded-sm bg-white" />}
            {side === 'top' && <span className="absolute -bottom-2 left-1/2 h-5 w-5 -translate-x-1/2 rotate-45 rounded-sm bg-white" />}
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Top bar                                                             */
/* ------------------------------------------------------------------ */

export function Logo({ small }: { small?: boolean }) {
  return (
    <button onClick={() => go('')} className="flex items-center gap-2 select-none" aria-label="Storyblocks – hem">
      <svg viewBox="0 0 64 64" width={small ? 36 : 48} height={small ? 36 : 48} aria-hidden>
        <rect x="4" y="26" width="26" height="24" rx="7" fill="#4f8df5" />
        <rect x="34" y="26" width="26" height="24" rx="7" fill="#ff9f2e" />
        <rect x="19" y="4" width="26" height="22" rx="7" fill="#34c47c" />
        <rect x="4" y="52" width="56" height="9" rx="4.5" fill="#b072f0" />
        <circle cx="25" cy="13" r="2.4" fill="#fff" />
        <circle cx="38" cy="13" r="2.4" fill="#fff" />
      </svg>
      <span className={`font-display font-bold tracking-tight text-ink ${small ? 'hidden text-2xl sm:inline' : 'text-3xl'}`}>
        Story<span className="text-[#ff8a1f]">blocks</span>
      </span>
    </button>
  )
}

export function TopBar({ title, onBack, right, center, left }: { title?: string; onBack?: () => void; right?: ReactNode; center?: ReactNode; left?: ReactNode }) {
  return (
    <header className="relative z-20 flex h-[72px] items-center gap-2 px-3 sm:gap-3 md:px-6">
      {left ?? (onBack ? <IconBtn icon="back" label="Tillbaka" onClick={onBack} /> : null)}
      {title ? <h1 className="font-display text-2xl font-bold text-ink md:text-3xl">{title}</h1> : title === '' ? null : <Logo small />}
      <div className="flex flex-1 justify-center">{center}</div>
      <div className="flex items-center gap-2">
        {right}
        <SettingsButton />
      </div>
    </header>
  )
}

/* ------------------------------------------------------------------ */
/*  Settings                                                            */
/* ------------------------------------------------------------------ */

function Toggle({ on, onChange, label, desc, icon }: { on: boolean; onChange: (v: boolean) => void; label: string; desc: string; icon: string }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      onClick={() => {
        sfx.tap()
        onChange(!on)
      }}
      className="flex w-full items-center gap-4 rounded-2xl bg-white/70 p-3 text-left hover:bg-white"
    >
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#eef4ff] text-sky-deep">
        <Icon name={icon} />
      </span>
      <span className="flex-1">
        <span className="block font-display text-lg font-semibold">{label}</span>
        <span className="block text-sm text-ink-soft">{desc}</span>
      </span>
      <span className={`relative h-9 w-16 rounded-full transition-colors ${on ? 'bg-[#34c47c]' : 'bg-[#c7cde0]'}`}>
        <span className={`absolute top-1 h-7 w-7 rounded-full bg-white shadow transition-all ${on ? 'left-8' : 'left-1'}`} />
      </span>
    </button>
  )
}

export function SettingsButton() {
  const [open, setOpen] = useState(false)
  const { settings, update } = useSettings()
  return (
    <>
      <IconBtn icon="gear" label="Inställningar" onClick={() => setOpen(true)} className="max-sm:h-14 max-sm:w-14" />
      <Dialog open={open} onClose={() => setOpen(false)} title="Inställningar">
        <div className="space-y-2">
          <Toggle icon="speaker" on={settings.speech} onChange={(v) => update({ speech: v })} label="Uppläsning" desc="Saga läser ord och meningar högt" />
          <Toggle icon="bulb" on={settings.autoRead} onChange={(v) => update({ autoRead: v })} label="Läs instruktioner" desc="Läs uppgiften högt automatiskt" />
          <Toggle icon="sparkle" on={settings.sound} onChange={(v) => update({ sound: v })} label="Ljud" desc="Klick, plopp och pling" />
          <Toggle icon="arrow" on={settings.animations} onChange={(v) => update({ animations: v })} label="Animationer" desc="Rörelser och studs" />
          <Toggle icon="pause" on={settings.focusMode} onChange={(v) => update({ focusMode: v })} label="Fokusläge" desc="Lugn bakgrund och mindre rörelse" />
        </div>
      </Dialog>
    </>
  )
}

export function Dialog({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return
    const on = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [open, onClose])
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 grid place-items-center bg-[#1d2550]/40 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal
            aria-label={title}
            initial={{ scale: 0.9, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 380, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className={`paper-card max-h-[90vh] w-full overflow-auto rounded-[32px] p-6 ${wide ? 'max-w-3xl' : 'max-w-lg'}`}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold">{title}</h2>
              <IconBtn icon="close" label="Stäng" onClick={onClose} />
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/* ------------------------------------------------------------------ */
/*  Progress path (predictable, no scores)                              */
/* ------------------------------------------------------------------ */

export function ProgressPath({ total, current, noun = 'Uppgift' }: { total: number; current: number; noun?: string }) {
  const now = Math.min(current + 1, total)
  return (
    <div className="flex flex-col items-center gap-0.5" role="group" aria-label={`${noun} ${now} av ${total}`}>
    <div className="flex items-center gap-2" aria-hidden>
      {Array.from({ length: total }, (_, i) => (
        <div key={i} className="flex items-center gap-2">
          <motion.div
            animate={i === current ? { scale: [1, 1.15, 1] } : { scale: 1 }}
            transition={{ duration: 1.6, repeat: i === current ? Infinity : 0 }}
            className={`grid h-8 w-8 place-items-center rounded-xl font-display text-sm font-bold shadow-[0_3px_0_rgba(0,0,0,0.15)] ${
              i < current ? 'bg-[#34c47c] text-white' : i === current ? 'bg-[#ffcf3f] text-ink' : 'bg-white/80 text-ink-soft'
            }`}
          >
            {i < current ? <Icon name="check" size={18} /> : i + 1}
          </motion.div>
          {i < total - 1 && <div className={`h-1.5 w-4 rounded-full ${i < current ? 'bg-[#34c47c]' : 'bg-white/70'}`} />}
        </div>
      ))}
    </div>
      {/* say it in words too: the boxes are a queue of tasks, this is where you are */}
      <div className="font-display text-[13px] font-semibold leading-none text-ink-soft" aria-hidden>
        {noun} {now} av {total}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Sparkle burst for success                                           */
/* ------------------------------------------------------------------ */

export function Burst({ show, count = 18 }: { show: boolean; count?: number }) {
  const { calm } = useSettings()
  if (!show || calm) return null
  const colors = ['#ffcf3f', '#ff6f91', '#4f8df5', '#34c47c', '#b072f0', '#ff9f2e']
  return (
    <div className="pointer-events-none absolute inset-0 overflow-visible">
      {Array.from({ length: count }, (_, i) => {
        const a = (i / count) * Math.PI * 2
        const r = 140 + (i % 3) * 50
        return (
          <motion.span
            key={i}
            className="absolute left-1/2 top-1/2 block"
            initial={{ x: 0, y: 0, scale: 0, opacity: 1, rotate: 0 }}
            animate={{ x: Math.cos(a) * r, y: Math.sin(a) * r * 0.7, scale: [0, 1.2, 0.8], opacity: [1, 1, 0], rotate: 180 }}
            transition={{ duration: 1.1, ease: 'easeOut', delay: (i % 4) * 0.03 }}
          >
            <svg width="22" height="22" viewBox="0 0 24 24">
              <path d="M12 2l2.2 6.3L20 10l-5.8 1.7L12 18l-2.2-6.3L4 10l5.8-1.7z" fill={colors[i % colors.length]} />
            </svg>
          </motion.span>
        )
      })}
    </div>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`paper-card rounded-[28px] ${className}`}>{children}</div>
}

const PRAISE = ['Snyggt byggt!', 'Wow, vilken mening!', 'Du är en riktig ordbyggare!', 'Toppen!', 'Så bra!', 'Fantastiskt!', 'Härligt jobbat!']
export function praise() {
  return PRAISE[Math.floor(Math.random() * PRAISE.length)]
}

/** Full-screen falling confetti for big moments (off in calm mode). */
export function Confetti({ show, count = 46 }: { show: boolean; count?: number }) {
  const { calm } = useSettings()
  if (!show || calm) return null
  const colors = ['#ffcf3f', '#ff6f91', '#4f8df5', '#34c47c', '#b072f0', '#ff9f2e']
  return (
    <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden" aria-hidden>
      {Array.from({ length: count }, (_, i) => {
        const x = (i * 37) % 100
        const w = 8 + (i % 4) * 3
        return (
          <motion.span
            key={i}
            className="absolute top-0 block rounded-[3px]"
            style={{ left: `${x}%`, width: w, height: w * (i % 3 ? 0.5 : 1), background: colors[i % colors.length], borderRadius: i % 3 ? 3 : 99 }}
            initial={{ y: -30, rotate: 0, opacity: 1 }}
            animate={{ y: '105vh', rotate: (i % 2 ? 1 : -1) * (360 + i * 20), x: [0, (i % 2 ? 30 : -30), 0], opacity: [1, 1, 0.8] }}
            transition={{ duration: 2 + (i % 5) * 0.25, delay: (i % 9) * 0.06, ease: 'easeIn' }}
          />
        )
      })}
    </div>
  )
}

/** Gentle attention pulse for the one next action. */
export function NextPulse({ children }: { children: ReactNode }) {
  const { calm } = useSettings()
  return (
    <motion.div animate={calm ? {} : { scale: [1, 1.05, 1] }} transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut', delay: 1 }}>
      {children}
    </motion.div>
  )
}

/* ------------------------------------------------------------------ */
/*  Saga's face – blinks, smiles, thinks                                */
/* ------------------------------------------------------------------ */

function FoxFace({ size, mood }: { size: number; mood: 'idle' | 'happy' | 'think' }) {
  const { calm } = useSettings()
  const [blink, setBlink] = useState(false)
  const rid = useId()
  useEffect(() => {
    if (calm || mood !== 'idle') return
    let t: number
    const loop = () => {
      t = window.setTimeout(() => {
        setBlink(true)
        window.setTimeout(() => setBlink(false), 150)
        loop()
      }, 2600 + Math.random() * 2600)
    }
    loop()
    return () => clearTimeout(t)
  }, [calm, mood])
  const p = new Paint('fx' + rid)
  const body = foxPaint(mood === 'happy' ? 'happy' : mood === 'think' ? 'think' : blink ? 'blink' : 'idle')(p)
  return (
    <svg className="fox-face" viewBox="0 0 100 100" width={size} height={size} role="img" aria-label="Saga, räven" style={{ overflow: 'visible' }}>
      <defs>{p.defs}</defs>
      {body}
    </svg>
  )
}

/* ------------------------------------------------------------------ */
/*  Feedback sheet – one fixed place for every result                   */
/* ------------------------------------------------------------------ */

const SHEET = {
  success: { bg: '#e4f9e8', edge: '#34c47c', title: '#178a50', icon: 'check', iconBg: '#34c47c' },
  try: { bg: '#fff5d6', edge: '#ffcf3f', title: '#9a6300', icon: 'bulb', iconBg: '#ffb020' },
  review: { bg: '#ffffff', edge: '#2b2f4a', title: '#2b2f4a', icon: 'speaker', iconBg: '#2b2f4a' },
} as const

export function FeedbackSheet({
  open,
  tone,
  title,
  text,
  children,
  speakIt = true,
  inline = false,
  speakBody = true,
}: {
  open: boolean
  tone: keyof typeof SHEET
  title: string
  text?: ReactNode
  children?: ReactNode
  speakIt?: boolean
  inline?: boolean
  /** false = say only the title, e.g. when the sentence itself is read right after */
  speakBody?: boolean
}) {
  const { settings, calm } = useSettings()
  const c = SHEET[tone]
  useEffect(() => {
    if (open && speakIt && settings.autoRead) speak(speakBody && typeof text === 'string' ? `${title} ${text}` : title)
  }, [open, title, text, speakIt, settings.autoRead, speakBody])
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key={tone + title}
          role="status"
          aria-live="polite"
          initial={calm || inline ? { opacity: 0, y: inline && !calm ? 12 : 0 } : { y: '110%' }}
          animate={calm || inline ? { opacity: 1, y: 0 } : { y: 0 }}
          exit={calm || inline ? { opacity: 0 } : { y: '110%' }}
          transition={inline ? { duration: 0.2 } : { type: 'spring', stiffness: 380, damping: 34 }}
          // inline = in the page flow (e.g. a demo card), so it never covers the buttons above it
          className={inline ? 'relative mt-3 overflow-hidden rounded-[24px]' : 'fixed inset-x-0 bottom-0 z-[45]'}
          style={{ background: c.bg, borderTop: `4px solid ${c.edge}`, boxShadow: inline ? undefined : '0 -14px 40px -18px rgba(30,40,90,0.35)', paddingBottom: inline ? undefined : 'env(safe-area-inset-bottom, 0px)' }}
        >
          <div className="mx-auto flex max-w-[1000px] flex-col items-stretch gap-3 px-4 py-4 sm:flex-row sm:items-center sm:gap-5 sm:py-5">
            <div className="flex min-w-0 flex-1 items-center gap-4">
              <motion.div
                initial={calm ? false : { scale: 0, rotate: -30 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 500, damping: 15, delay: 0.1 }}
                className="grid h-14 w-14 shrink-0 place-items-center rounded-full text-white shadow-[0_4px_0_rgba(0,0,0,0.15)]"
                style={{ background: c.iconBg }}
              >
                <Icon name={c.icon} size={30} />
              </motion.div>
              <button
                className="min-w-0 text-left"
                onClick={() => speak(`${title} ${typeof text === 'string' ? text : ''}`, { force: true })}
                title="Lyssna"
              >
                <div className="font-display text-2xl font-bold leading-tight" style={{ color: c.title }}>
                  {title}
                </div>
                {text && <div className="mt-0.5 font-display text-lg leading-snug text-ink">{text}</div>}
              </button>
            </div>
            <div className="flex shrink-0 flex-wrap items-center justify-end gap-3 max-sm:w-full max-sm:[&>*]:flex-1 max-sm:[&_button]:w-full">{children}</div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/* ------------------------------------------------------------------ */
/*  Ghost hand – shows a first-timer what to do                         */
/* ------------------------------------------------------------------ */

export function GhostHand({ from, to, show }: { from: string; to: string; show: boolean }) {
  const { calm } = useSettings()
  const [pts, setPts] = useState<{ a: { x: number; y: number }; b: { x: number; y: number } } | null>(null)
  useEffect(() => {
    if (!show) {
      setPts(null)
      return
    }
    const t = window.setTimeout(() => {
      const ea = document.querySelector(from)
      const eb = document.querySelector(to)
      if (!ea || !eb) return
      const ra = ea.getBoundingClientRect()
      const rb = eb.getBoundingClientRect()
      setPts({ a: { x: ra.left + ra.width / 2, y: ra.top + ra.height / 2 }, b: { x: rb.left + rb.width / 2, y: rb.top + rb.height / 2 } })
    }, 1100)
    return () => clearTimeout(t)
  }, [from, to, show])
  if (!show || !pts) return null
  const { a, b } = pts
  const vars = { '--ax': `${a.x}px`, '--ay': `${a.y}px`, '--bx': `${b.x}px`, '--by': `${b.y}px` } as React.CSSProperties
  return (
    <div className="pointer-events-none fixed inset-0 z-40" aria-hidden>
      <div
        className={calm ? 'absolute left-0 top-0' : 'ghost-hand absolute left-0 top-0'}
        style={calm ? { transform: `translate(${a.x}px, ${a.y}px)` } : vars}
      >
        <svg viewBox="0 0 48 56" width="70" height="82" style={{ transform: 'translate(-26px,-6px)', filter: 'drop-shadow(0 6px 8px rgba(30,40,90,0.35))' }}>
          <path
            d="M18 4c3 0 5 2 5 5v17l2-1c2.5-1 5 0 5.5 2.5 2-1.5 5-.5 5.5 2 2.5-1 5 .5 5 3.5V44c0 7-5 12-12 12h-6c-5 0-8-2-11-6L4 37c-1.5-2.5-.5-5 2-6s5 .5 6.5 2.5L13 34V9c0-3 2-5 5-5z"
            fill="#fff"
            stroke="#2b2f4a"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path d="M23 27v8M30 29v7M36 31v6" stroke="#c7cde0" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      </div>
    </div>
  )
}

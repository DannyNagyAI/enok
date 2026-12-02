import { forwardRef, type CSSProperties, type ReactNode } from 'react'
import type { WordClass } from '../lib/words'

// Word-class colours. Tuned so white text reaches ≥4:1 contrast (WCAG large text needs 3:1).
// These colours are reserved for word blocks only – buttons never reuse them.
export const CLASS_STYLE: Record<WordClass | 'letter' | 'vowel', { bg: string; edge: string; text: string; label: string }> = {
  noun: { bg: 'linear-gradient(180deg,#4386f2 0%,#2a64d0 100%)', edge: '#1d4ca6', text: '#fff', label: 'Vem eller vad' },
  verb: { bg: 'linear-gradient(180deg,#e7780b 0%,#c95f00 100%)', edge: '#9a4800', text: '#fff', label: 'Gör vad' },
  adj: { bg: 'linear-gradient(180deg,#9d60e2 0%,#8448cc 100%)', edge: '#6533a6', text: '#fff', label: 'Hur' },
  small: { bg: 'linear-gradient(180deg,#22a464 0%,#168552 100%)', edge: '#0e6a40', text: '#fff', label: 'Småord' },
  phrase: { bg: 'linear-gradient(180deg,#1f9285 0%,#14796d 100%)', edge: '#0d5d54', text: '#fff', label: 'Ordgrupp' },
  punct: { bg: 'linear-gradient(180deg,#ffffff 0%,#eef1f7 100%)', edge: '#c7cde0', text: '#2b2f4a', label: 'Tecken' },
  letter: { bg: 'linear-gradient(180deg,#4386f2 0%,#2a64d0 100%)', edge: '#1d4ca6', text: '#fff', label: 'Konsonant' },
  vowel: { bg: 'linear-gradient(180deg,#ea4c74 0%,#cf2f58 100%)', edge: '#a32244', text: '#fff', label: 'Vokal' },
}

export interface BlockLookProps {
  text: string
  cls: WordClass | 'letter' | 'vowel'
  size?: 'md' | 'lg' | 'xl'
  state?: 'idle' | 'ok' | 'off' | 'ghost' | 'lifted' | 'hint' | 'locked' | 'reading'
  className?: string
  style?: CSSProperties
  children?: ReactNode
  neutral?: boolean
}

/** Purely visual block (used by draggable wrappers, overlays and the book). */
export const BlockLook = forwardRef<HTMLDivElement, BlockLookProps & React.HTMLAttributes<HTMLDivElement>>(function BlockLook(
  { text, cls, size = 'lg', state = 'idle', className = '', style, children, neutral, ...rest },
  ref,
) {
  const c = neutral ? CLASS_STYLE.punct : CLASS_STYLE[cls]
  const isPunct = cls === 'punct'
  // Sizes adapt: compact on phones, roomier on tablets, standard on computers.
  const pad =
    size === 'xl'
      ? 'min-w-[56px] h-[62px] px-4 text-[31px] sm:min-w-[72px] sm:h-[78px] sm:px-5 sm:text-[40px]'
      : size === 'lg'
        ? 'min-w-[46px] h-[52px] px-3 text-[23px] sm:min-w-[56px] sm:h-[62px] sm:px-4 sm:text-[28px] md:h-[68px] md:text-[31px] lg:h-[62px] lg:text-[28px]'
        : 'min-w-[40px] h-[46px] px-2.5 text-[20px] sm:min-w-[44px] sm:h-[50px] sm:px-3 sm:text-[22px]'
  const ring =
    state === 'ok'
      ? '0 0 0 4px #34c47c, '
      : state === 'off'
        ? '0 0 0 4px #ffcf3f, '
        : state === 'hint'
          ? '0 0 0 5px #ffcf3f, 0 0 24px 6px rgba(255,207,63,0.7), '
          : state === 'reading'
            ? '0 0 0 4px #fff, 0 0 20px 4px rgba(255,255,255,0.9), '
            : ''
  const lift = state === 'lifted'
  return (
    <div
      ref={ref}
      {...rest}
      className={`relative inline-flex select-none whitespace-nowrap items-center justify-center rounded-[18px] font-display font-semibold leading-none ${pad} ${
        isPunct ? 'min-w-[48px] px-2' : ''
      } ${state === 'ghost' ? 'opacity-30' : ''} ${className}`}
      style={{
        background: c.bg,
        color: c.text,
        boxShadow: `${ring}0 ${lift ? 12 : 6}px 0 0 ${c.edge}, 0 ${lift ? 26 : 12}px ${lift ? 30 : 18}px -6px rgba(30,40,90,${lift ? 0.45 : 0.32}), inset 0 2px 0 rgba(255,255,255,0.45)`,
        transform: lift ? 'translateY(-6px) rotate(-3deg) scale(1.06)' : state === 'reading' ? 'translateY(-4px)' : undefined,
        textShadow: isPunct ? 'none' : '0 2px 0 rgba(0,0,0,0.12)',
        transition: 'box-shadow .2s, transform .15s',
        ...style,
      }}
    >
      <span className="pointer-events-none absolute left-2 right-2 top-1.5 h-[30%] rounded-full bg-white/25" />
      <span className="relative">{text}</span>
      {children}
    </div>
  )
})

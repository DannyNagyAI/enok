import { forwardRef, type CSSProperties, type ReactNode } from 'react'
import type { WordClass } from '../lib/words'

export const CLASS_STYLE: Record<WordClass | 'letter' | 'vowel', { bg: string; edge: string; text: string; label: string }> = {
  noun: { bg: 'linear-gradient(180deg,#7aaeff 0%,#4f8df5 100%)', edge: '#2f6bd4', text: '#fff', label: 'Vem eller vad' },
  verb: { bg: 'linear-gradient(180deg,#ffbe63 0%,#ff9f2e 100%)', edge: '#d9770a', text: '#fff', label: 'Gör vad' },
  adj: { bg: 'linear-gradient(180deg,#cb9cff 0%,#b072f0 100%)', edge: '#874bcf', text: '#fff', label: 'Hur' },
  small: { bg: 'linear-gradient(180deg,#66dc9e 0%,#34c47c 100%)', edge: '#1f9e5f', text: '#fff', label: 'Småord' },
  phrase: { bg: 'linear-gradient(180deg,#5fd8c8 0%,#2bb3a3 100%)', edge: '#1c8a7d', text: '#fff', label: 'Ordgrupp' },
  punct: { bg: 'linear-gradient(180deg,#ffffff 0%,#eef1f7 100%)', edge: '#c7cde0', text: '#2b2f4a', label: 'Tecken' },
  letter: { bg: 'linear-gradient(180deg,#7aaeff 0%,#4f8df5 100%)', edge: '#2f6bd4', text: '#fff', label: 'Konsonant' },
  vowel: { bg: 'linear-gradient(180deg,#ff9cb5 0%,#ff6f91 100%)', edge: '#e04870', text: '#fff', label: 'Vokal' },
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
  const pad = size === 'xl' ? 'min-w-[72px] h-[78px] px-5 text-[40px]' : size === 'lg' ? 'min-w-[56px] h-[62px] px-4 text-[28px]' : 'min-w-[44px] h-[50px] px-3 text-[22px]'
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

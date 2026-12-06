import { useId, type CSSProperties } from 'react'
import { motion, type TargetAndTransition, type Transition } from 'motion/react'
import { Paint } from './paint'
import { STICKER_MAP } from './stickers'
import { BG_MAP, type BgId } from './backgrounds'

/* ------------------------------------------------------------------ */
/*  Single sticker                                                      */
/* ------------------------------------------------------------------ */

export function StickerArt({ id, idPrefix }: { id: string; idPrefix: string }) {
  const def = STICKER_MAP[id]
  if (!def) return null
  const p = new Paint(idPrefix)
  const body = def.paint(p)
  return (
    <>
      <defs>{p.defs}</defs>
      {body}
    </>
  )
}

export function Sticker({ id, size = 80, className, style, title }: { id: string; size?: number | string; className?: string; style?: CSSProperties; title?: string }) {
  const rid = useId()
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} style={{ overflow: 'visible', ...style }} role="img" aria-label={title ?? STICKER_MAP[id]?.label}>
      <StickerArt id={id} idPrefix={'s' + rid} />
    </svg>
  )
}

/* ------------------------------------------------------------------ */
/*  Scenes                                                              */
/* ------------------------------------------------------------------ */

export type AnimKind =
  | 'hop'
  | 'fly'
  | 'spin'
  | 'wiggle'
  | 'swim'
  | 'grow'
  | 'vanish'
  | 'appear'
  | 'launch'
  | 'roll'
  | 'float'
  | 'dance'
  | 'shake'
  | 'none'

export interface Actor {
  s: string
  x: number
  y: number
  size: number
  rot?: number
  flip?: boolean
  anim?: AnimKind
  /** target offset for fly/roll/swim */
  to?: [number, number]
  delay?: number
  /** unique key for editor */
  key?: string
}

export interface SceneSpec {
  bg: BgId
  actors: Actor[]
}

function aliveAnimation(a: Actor): { animate: TargetAndTransition; initial?: TargetAndTransition; transition: Transition } {
  const d = a.delay ?? 0
  const [tx, ty] = a.to ?? [0, 0]
  switch (a.anim) {
    case 'hop':
      return { animate: { y: [0, -50, 0, -30, 0], scaleY: [1, 1.05, 0.92, 1.04, 1] }, transition: { duration: 1.2, delay: d, ease: 'easeOut' } }
    case 'dance':
      return { animate: { rotate: [0, -12, 12, -12, 12, 0], y: [0, -14, 0, -14, 0, 0] }, transition: { duration: 1.4, delay: d } }
    case 'wiggle':
      return { animate: { rotate: [0, -10, 10, -8, 8, 0] }, transition: { duration: 0.9, delay: d } }
    case 'shake':
      return { animate: { x: [0, -6, 6, -6, 6, 0] }, transition: { duration: 0.6, delay: d } }
    case 'spin':
      return { animate: { rotate: [0, 360] }, transition: { duration: 1.1, delay: d, ease: 'easeInOut' } }
    case 'grow':
      return { animate: { scale: [1, 1.35, 1.2] }, transition: { duration: 0.9, delay: d, type: 'spring' } }
    case 'float':
      return { animate: { y: [0, -24, 0, -24, 0] }, transition: { duration: 2.2, delay: d, ease: 'easeInOut' } }
    case 'fly':
      return {
        animate: { x: [0, tx * 0.5, tx], y: [0, ty * 0.5 - 40, ty], rotate: [0, -8, 0] },
        transition: { duration: 1.6, delay: d, ease: 'easeInOut' },
      }
    case 'swim':
      return { animate: { x: [0, tx * 0.33, tx * 0.66, tx], y: [0, -14 + ty / 3, 14 + ty / 2, ty] }, transition: { duration: 1.8, delay: d, ease: 'easeInOut' } }
    case 'roll':
      return { animate: { x: [0, tx], rotate: [0, tx * 1.4] }, transition: { duration: 1.2, delay: d, ease: 'easeOut' } }
    case 'launch':
      return {
        animate: { x: [0, -3, 3, -3, tx * 0.3, tx], y: [0, 0, 0, 0, ty * 0.3, ty], rotate: [0, 0, 0, 0, 10, 20] },
        transition: { duration: 2, delay: d, ease: 'easeIn', times: [0, 0.08, 0.16, 0.24, 0.6, 1] },
      }
    case 'vanish':
      return { animate: { scale: [1, 1.15, 0], opacity: [1, 1, 0] }, transition: { duration: 0.8, delay: d || 0.6 } }
    case 'appear':
      return { initial: { scale: 0, opacity: 0 }, animate: { scale: [0, 1.25, 1], opacity: 1 }, transition: { duration: 0.8, delay: d || 0.4 } }
    default:
      return { animate: {}, transition: {} }
  }
}

export function SceneSvg({
  scene,
  alive = false,
  animated = true,
  idle = true,
  idPrefix,
  className,
  style,
  xmlns,
  title,
}: {
  scene: SceneSpec
  alive?: boolean
  animated?: boolean
  idle?: boolean
  idPrefix?: string
  className?: string
  style?: CSSProperties
  xmlns?: boolean
  title?: string
}) {
  const rid = useId()
  const pre = (idPrefix ?? 'sc' + rid).replace(/[^a-zA-Z0-9_-]/g, '')
  const bg = BG_MAP[scene.bg] ?? BG_MAP.meadow
  return (
    <svg
      viewBox="0 0 800 500"
      className={className}
      style={style}
      role="img"
      aria-label={title ?? bg.label}
      preserveAspectRatio="xMidYMid slice"
      {...(xmlns ? { xmlns: 'http://www.w3.org/2000/svg' } : {})}
    >
      {bg.render(pre + 'bg')}
      {scene.actors.map((a, i) => {
        const inner = (
          <g transform={`rotate(${a.rot ?? 0}) scale(${a.flip ? -1 : 1} 1)`}>
            <svg x={-a.size / 2} y={-a.size / 2} width={a.size} height={a.size} viewBox="0 0 100 100" overflow="visible">
              <StickerArt id={a.s} idPrefix={`${pre}a${i}`} />
            </svg>
          </g>
        )
        if (!animated) {
          const hidden = a.anim === 'appear'
          return (
            <g key={a.key ?? i} transform={`translate(${a.x} ${a.y})`} opacity={hidden && !alive ? 0 : 1}>
              {inner}
            </g>
          )
        }
        const al = aliveAnimation(a)
        const idleAnim: TargetAndTransition = idle && a.anim !== 'appear' ? { y: [0, -4, 0] } : {}
        return (
          <g key={a.key ?? i} transform={`translate(${a.x} ${a.y})`}>
            <motion.g
              initial={al.initial ?? false}
              animate={alive ? al.animate : a.anim === 'appear' ? { scale: 0, opacity: 0 } : idleAnim}
              transition={alive ? al.transition : { duration: 3 + (i % 3) * 0.6, repeat: Infinity, ease: 'easeInOut', delay: i * 0.3 }}
              style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
            >
              {inner}
            </motion.g>
          </g>
        )
      })}
    </svg>
  )
}

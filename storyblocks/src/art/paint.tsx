import type { ReactElement, ReactNode } from 'react'

/** Mix a hex colour with white (amt>0) or black (amt<0). */
export function shade(hex: string, amt: number): string {
  const h = hex.replace('#', '')
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16)
  let r = (n >> 16) & 255
  let g = (n >> 8) & 255
  let b = n & 255
  const t = amt > 0 ? 255 : 0
  const p = Math.abs(amt)
  r = Math.round(r + (t - r) * p)
  g = Math.round(g + (t - g) * p)
  b = Math.round(b + (t - b) * p)
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)
}

/**
 * A tiny "paint" helper that registers soft-3D radial gradients while a
 * sticker renders. Each sticker instance gets its own id prefix so many
 * copies can live in one SVG (needed for PDF rasterising).
 */
export class Paint {
  defs: ReactElement[] = []
  private cache = new Map<string, string>()
  private prefix: string
  constructor(prefix: string) {
    this.prefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '')
  }
  /** soft ball-like gradient (light top-left → base → darker edge) */
  g(base: string, opts: { cx?: number; cy?: number; light?: number; dark?: number } = {}): string {
    const key = `r${base}${opts.cx ?? ''}${opts.cy ?? ''}${opts.light ?? ''}${opts.dark ?? ''}`
    const hit = this.cache.get(key)
    if (hit) return hit
    const id = `${this.prefix}-g${this.defs.length}`
    this.defs.push(
      <radialGradient key={id} id={id} cx={`${opts.cx ?? 35}%`} cy={`${opts.cy ?? 30}%`} r="78%">
        <stop offset="0%" stopColor={shade(base, opts.light ?? 0.45)} />
        <stop offset="55%" stopColor={base} />
        <stop offset="100%" stopColor={shade(base, -(opts.dark ?? 0.22))} />
      </radialGradient>,
    )
    const url = `url(#${id})`
    this.cache.set(key, url)
    return url
  }
  /** vertical linear gradient */
  v(top: string, bottom: string): string {
    const key = `v${top}${bottom}`
    const hit = this.cache.get(key)
    if (hit) return hit
    const id = `${this.prefix}-g${this.defs.length}`
    this.defs.push(
      <linearGradient key={id} id={id} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={top} />
        <stop offset="100%" stopColor={bottom} />
      </linearGradient>,
    )
    const url = `url(#${id})`
    this.cache.set(key, url)
    return url
  }
}

/* ---------- little reusable face parts ---------- */

export function Eye({ x, y, r = 4.2, look = 0 }: { x: number; y: number; r?: number; look?: number }) {
  return (
    <g>
      <ellipse cx={x} cy={y} rx={r} ry={r * 1.12} fill="#fff" />
      <ellipse cx={x + look * r * 0.25} cy={y + r * 0.12} rx={r * 0.66} ry={r * 0.76} fill="#2b2140" />
      <circle cx={x + look * r * 0.25 - r * 0.25} cy={y - r * 0.2} r={r * 0.26} fill="#fff" />
    </g>
  )
}

export function Smile({ x, y, w = 8, open = false }: { x: number; y: number; w?: number; open?: boolean }) {
  if (open)
    return (
      <path
        d={`M${x - w / 2} ${y} Q${x} ${y + w * 0.9} ${x + w / 2} ${y} Z`}
        fill="#7a2e3a"
        stroke="#4a1d2a"
        strokeWidth={0.8}
        strokeLinejoin="round"
      />
    )
  return <path d={`M${x - w / 2} ${y} Q${x} ${y + w * 0.6} ${x + w / 2} ${y}`} fill="none" stroke="#3a2a40" strokeWidth={1.8} strokeLinecap="round" />
}

export function Blush({ x, y, r = 3.2 }: { x: number; y: number; r?: number }) {
  return <ellipse cx={x} cy={y} rx={r} ry={r * 0.62} fill="#ff7d9c" opacity={0.45} />
}

/** glossy highlight to sell the soft-3D look */
export function Shine({ x, y, rx, ry, rot = -25, o = 0.55 }: { x: number; y: number; rx: number; ry: number; rot?: number; o?: number }) {
  return <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="#fff" opacity={o} transform={`rotate(${rot} ${x} ${y})`} />
}

export function GroundShadow({ x = 50, y = 94, rx = 30 }: { x?: number; y?: number; rx?: number }) {
  return <ellipse cx={x} cy={y} rx={rx} ry={rx * 0.14} fill="#1d2550" opacity={0.16} />
}

export type Painter = (p: Paint) => ReactNode

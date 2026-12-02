import { createHash, randomBytes, randomInt, scrypt as scryptCb, timingSafeEqual } from 'node:crypto'
import type { MiddlewareHandler } from 'hono'
import { config } from './config.ts'

/* ---------------- passwords & PINs (scrypt, no native deps) ---------------- */

const N = 2 ** 15
const R = 8
const P = 1
const KEYLEN = 32

function scrypt(secret: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scryptCb(secret, salt, KEYLEN, { N, r: R, p: P, maxmem: 256 * N * R }, (err, key) => (err ? reject(err) : resolve(key))),
  )
}

export async function hashSecret(secret: string): Promise<string> {
  const salt = randomBytes(16)
  const key = await scrypt(secret, salt)
  return `scrypt$${N}$${R}$${P}$${salt.toString('base64')}$${key.toString('base64')}`
}

export async function verifySecret(secret: string, stored: string): Promise<boolean> {
  const [alg, , , , saltB64, keyB64] = stored.split('$')
  if (alg !== 'scrypt' || !saltB64 || !keyB64) return false
  const key = await scrypt(secret, Buffer.from(saltB64, 'base64'))
  const expected = Buffer.from(keyB64, 'base64')
  return key.length === expected.length && timingSafeEqual(key, expected)
}

/** Verified against when an account doesn't exist, so the response time doesn't reveal it. */
let dummy: Promise<string> | null = null
export const dummyHash = () => (dummy ??= hashSecret('timing-equaliser'))

/* ---------------- tokens & codes ---------------- */

export const newToken = () => randomBytes(32).toString('base64url')
export const sha256 = (s: string) => createHash('sha256').update(s).digest('hex')

/** Class codes avoid look-alike characters (0/O, 1/I/L) so children can type them. */
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
export function newClassCode() {
  return Array.from({ length: 6 }, () => CODE_CHARS[randomInt(CODE_CHARS.length)]).join('')
}

/** Picture PIN: 4 pictures out of 9 (6 561 combinations), protected by lockout. */
export const PIN_PICTURES = ['sun', 'moon', 'star', 'tree', 'flower', 'apple', 'ball', 'car', 'boat'] as const
export const newPin = (): string[] => Array.from({ length: 4 }, () => PIN_PICTURES[randomInt(PIN_PICTURES.length)])

/** Avatars a student can be. Unique within a class. */
export const AVATARS = [
  'fox', 'dino', 'cat', 'dog', 'rabbit', 'mouse', 'bird', 'fish', 'whale', 'frog', 'robot', 'alien',
  'astronaut', 'unicorn', 'dragon', 'snowman', 'rocket', 'star', 'sun', 'moon', 'flower', 'mushroom',
  'apple', 'strawberry', 'icecream', 'cake', 'car', 'boat', 'ball', 'crown',
] as const

/* ---------------- rate limiting (in-memory; use Redis if running several instances) ---------------- */

const buckets = new Map<string, { count: number; reset: number }>()
setInterval(() => {
  const now = Date.now()
  for (const [k, v] of buckets) if (v.reset < now) buckets.delete(k)
}, 60_000).unref()

/** Counts an attempt. Returns seconds to wait, or 0 if allowed. */
export function hit(key: string, max: number, windowMs: number): number {
  const now = Date.now()
  const b = buckets.get(key)
  if (!b || b.reset < now) {
    buckets.set(key, { count: 1, reset: now + windowMs })
    return 0
  }
  b.count++
  return b.count > max ? Math.ceil((b.reset - now) / 1000) : 0
}
export const clearHits = (key: string) => buckets.delete(key)
export const resetAllLimits = () => buckets.clear()

/* ---------------- HTTP hardening ---------------- */

export const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  // React/Motion set styles through the DOM; inline style attributes are needed for SVG art.
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "media-src 'self' blob: data:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ')

export const securityHeaders: MiddlewareHandler = async (c, next) => {
  await next()
  c.header('Content-Security-Policy', CSP)
  c.header('X-Content-Type-Options', 'nosniff')
  c.header('Referrer-Policy', 'no-referrer')
  c.header('X-Frame-Options', 'DENY')
  c.header('Cross-Origin-Opener-Policy', 'same-origin')
  c.header('Cross-Origin-Resource-Policy', 'same-origin')
  c.header('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()')
  if (config.cookieSecure) c.header('Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
}

/**
 * CSRF: every state-changing API call must carry a custom header (a cross-site page
 * can't add it without a CORS preflight, which we never allow), and if the browser
 * sends Origin it must be our own host.
 */
export const csrf: MiddlewareHandler = async (c, next) => {
  if (!['GET', 'HEAD', 'OPTIONS'].includes(c.req.method)) {
    if (c.req.header('x-storyblocks') !== '1') return c.json({ error: 'csrf' }, 403)
    const origin = c.req.header('origin')
    if (origin) {
      let ok = false
      try {
        ok = new URL(origin).host === c.req.header('host')
      } catch {
        ok = false
      }
      if (!ok) return c.json({ error: 'csrf' }, 403)
    }
  }
  await next()
}

export const clientIp = (h: (n: string) => string | undefined) => h('x-forwarded-for')?.split(',')[0].trim() || h('x-real-ip') || 'local'

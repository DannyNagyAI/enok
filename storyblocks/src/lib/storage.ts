// Small, defensive localStorage wrapper.
// Without an account everything lives on this device only. When a student logs in,
// their data is kept under its own scope and wiped from the device on logout
// (important on shared classroom computers).
const BASE = 'storyblocks:'
let PREFIX = BASE

export function setScope(scope: string | null) {
  PREFIX = scope ? `${BASE}${scope}:` : BASE
}

/** Remove everything stored for one scope (used on logout). */
export function clearScope(scope: string) {
  try {
    const p = `${BASE}${scope}:`
    Object.keys(localStorage)
      .filter((k) => k.startsWith(p))
      .forEach((k) => localStorage.removeItem(k))
  } catch {
    /* ignore */
  }
}

export function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    if (raw == null) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function save<T>(key: string, value: T) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch {
    /* storage full or blocked – fail silently */
  }
}

export function remove(key: string) {
  try {
    localStorage.removeItem(PREFIX + key)
  } catch {
    /* ignore */
  }
}

export function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
}

export function shuffle<T>(arr: T[], seed?: number): T[] {
  const a = [...arr]
  let s = seed ?? Math.floor(Math.random() * 1e9)
  const rnd = () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

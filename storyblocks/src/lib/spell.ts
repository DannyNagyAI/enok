/* ------------------------------------------------------------------ */
/*  Gentle spelling check for the write levels                          */
/* ------------------------------------------------------------------ */

function editDistance(a: string, b: string) {
  const d = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    let prev = d[0]
    d[0] = i
    for (let j = 1; j <= b.length; j++) {
      const tmp = d[j]
      d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1))
      prev = tmp
    }
  }
  return d[b.length]
}

/** The first word that looks misspelled: close to (but not) one of the exercise's words,
 *  or not a word at all (no vowel, the same letter 3+ times). Own words are fine. */
export function spellCheck(text: string, known: string[]): { typed: string; want: string } | null {
  const lower = new Map(known.flatMap((w) => w.replace(/[{}]/g, '').split(/\s+/)).filter(Boolean).map((w) => [w.toLowerCase(), w]))
  for (const raw of text.split(/\s+/)) {
    const w = raw.replace(/[.,!?:;"”]/g, '')
    if (!w) continue
    const lw = w.toLowerCase()
    if (lower.has(lw)) continue
    if (/^\p{L}+$/u.test(w) && (!/[aeiouyåäö]/i.test(w) || /(\p{L})\1\1/iu.test(w))) return { typed: w, want: '' }
    if (lw.length < 3) continue
    let best = ''
    let bestD = 99
    for (const [k, orig] of lower) {
      const max = k.length >= 6 ? 2 : 1
      const dist = editDistance(lw, k)
      if (dist <= max && dist < bestD) {
        best = orig
        bestD = dist
      }
    }
    if (best) return { typed: w, want: w[0] === w[0].toUpperCase() ? best[0].toUpperCase() + best.slice(1) : best.toLowerCase() }
  }
  return null
}

export function replaceWord(text: string, from: string, to: string) {
  const esc = from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return text.replace(new RegExp(`(^|[\\s])${esc}(?=$|[\\s.,!?])`, 'u'), `$1${to}`)
}

// Swedish read-aloud using the Web Speech API.
let enabled = true
let voice: SpeechSynthesisVoice | null = null
let voicesLoaded = false
/** Voices for other languages (Ordmagi in Norwegian and English), picked on demand */
const otherVoices = new Map<string, SpeechSynthesisVoice | null>()

function voiceFor(lang: string): SpeechSynthesisVoice | null {
  if (otherVoices.has(lang)) return otherVoices.get(lang)!
  const all = window.speechSynthesis.getVoices()
  if (!all.length) return null
  const base = lang.slice(0, 2).toLowerCase()
  // Norwegian voices are tagged nb, no or nn
  const want = base === 'nb' ? ['nb', 'no', 'nn'] : [base]
  const list = all.filter((v) => want.some((w) => v.lang?.toLowerCase().startsWith(w)))
  const v = list.find((x) => x.lang === lang && /google|natural/i.test(x.name)) || list.find((x) => x.lang === lang) || list.find((x) => /google|natural/i.test(x.name)) || list[0] || null
  otherVoices.set(lang, v)
  return v
}

export function setSpeechEnabled(v: boolean) {
  enabled = v
  if (!v) stopSpeaking()
}

function pickVoice() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
  const voices = window.speechSynthesis.getVoices()
  if (!voices.length) return
  voicesLoaded = true
  const sv = voices.filter((v) => v.lang?.toLowerCase().startsWith('sv'))
  voice =
    sv.find((v) => /google/i.test(v.name)) ||
    sv.find((v) => /(alva|klara|sofie|hillevi|natural)/i.test(v.name)) ||
    sv[0] ||
    null
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  pickVoice()
  window.speechSynthesis.onvoiceschanged = () => {
    otherVoices.clear()
    pickVoice()
  }
}

export function speechSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

export function hasSwedishVoice() {
  if (!voicesLoaded) pickVoice()
  return !!voice
}

let last = { text: '', at: 0 }

export function speak(text: string, opts: { rate?: number; onEnd?: () => void; force?: boolean; lang?: string } = {}) {
  if ((!enabled && !opts.force) || !speechSupported()) {
    opts.onEnd?.()
    return
  }
  const clean = text.replace(/\s+([.,!?])/g, '$1').trim()
  if (!clean) return
  // The same words asked for again within a moment (e.g. two components reacting to one
  // event) would restart the voice and sound stuttery – keep the one already playing.
  const now = Date.now()
  const again = clean === last.text && !opts.onEnd
  if (again && (now - last.at < 400 || (now - last.at < 1500 && window.speechSynthesis.speaking))) return
  last = { text: clean, at: now }
  window.speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(clean)
  if (opts.lang && opts.lang !== 'sv-SE') {
    u.lang = opts.lang
    const v = voiceFor(opts.lang)
    if (v) u.voice = v
  } else {
    u.lang = 'sv-SE'
    if (!voice) pickVoice()
    if (voice) u.voice = voice
  }
  u.rate = opts.rate ?? 0.88
  u.pitch = 1.08
  if (opts.onEnd) {
    u.onend = () => opts.onEnd?.()
    u.onerror = () => opts.onEnd?.()
  }
  window.speechSynthesis.speak(u)
}

export function stopSpeaking() {
  if (speechSupported()) window.speechSynthesis.cancel()
}

/** Speak a list of texts one after another. */
export function speakSequence(texts: string[], onEach?: (i: number) => void, onDone?: () => void) {
  let i = 0
  const next = () => {
    if (i >= texts.length) {
      onDone?.()
      return
    }
    onEach?.(i)
    const t = texts[i++]
    speak(t, { onEnd: () => setTimeout(next, 350) })
  }
  next()
}

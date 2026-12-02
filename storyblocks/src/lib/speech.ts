// Swedish read-aloud using the Web Speech API.
let enabled = true
let voice: SpeechSynthesisVoice | null = null
let voicesLoaded = false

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
  window.speechSynthesis.onvoiceschanged = pickVoice
}

export function speechSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

export function hasSwedishVoice() {
  if (!voicesLoaded) pickVoice()
  return !!voice
}

let last = { text: '', at: 0 }

export function speak(text: string, opts: { rate?: number; onEnd?: () => void; force?: boolean } = {}) {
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
  u.lang = 'sv-SE'
  if (!voice) pickVoice()
  if (voice) u.voice = voice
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

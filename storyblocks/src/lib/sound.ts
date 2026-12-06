// Synthesised, soft sound effects – no audio files needed, works offline.
let ctx: AudioContext | null = null
let enabled = true

export function setSoundEnabled(v: boolean) {
  enabled = v
}

function ac(): AudioContext | null {
  if (!enabled) return null
  try {
    if (!ctx) ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
    if (ctx.state === 'suspended') void ctx.resume()
    return ctx
  } catch {
    return null
  }
}

function tone(freq: number, dur: number, opts: { type?: OscillatorType; gain?: number; delay?: number; slideTo?: number } = {}) {
  const a = ac()
  if (!a) return
  const t0 = a.currentTime + (opts.delay ?? 0)
  const osc = a.createOscillator()
  const g = a.createGain()
  osc.type = opts.type ?? 'sine'
  osc.frequency.setValueAtTime(freq, t0)
  if (opts.slideTo) osc.frequency.exponentialRampToValueAtTime(opts.slideTo, t0 + dur)
  const peak = opts.gain ?? 0.18
  g.gain.setValueAtTime(0.0001, t0)
  g.gain.exponentialRampToValueAtTime(peak, t0 + 0.012)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  osc.connect(g).connect(a.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.05)
}

function noise(dur: number, freq: number, gain = 0.08, delay = 0) {
  const a = ac()
  if (!a) return
  const t0 = a.currentTime + delay
  const buf = a.createBuffer(1, Math.floor(a.sampleRate * dur), a.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length)
  const src = a.createBufferSource()
  src.buffer = buf
  const f = a.createBiquadFilter()
  f.type = 'bandpass'
  f.frequency.value = freq
  f.Q.value = 0.8
  const g = a.createGain()
  g.gain.value = gain
  src.connect(f).connect(g).connect(a.destination)
  src.start(t0)
}

export const sfx = {
  /** soft click when picking up a block */
  pick: () => tone(520, 0.07, { type: 'triangle', gain: 0.1, slideTo: 640 }),
  /** satisfying plop when a block snaps into place */
  snap: () => {
    // a tiny haptic tick on tablets/phones
    try {
      if (enabled && 'vibrate' in navigator) navigator.vibrate(8)
    } catch {
      /* not supported */
    }
    tone(300, 0.12, { type: 'sine', gain: 0.22, slideTo: 620 })
    tone(900, 0.05, { type: 'triangle', gain: 0.06, delay: 0.02 })
  },
  /** returning a block to the tray */
  unsnap: () => tone(560, 0.1, { type: 'sine', gain: 0.12, slideTo: 300 }),
  tap: () => tone(700, 0.05, { type: 'triangle', gain: 0.08 }),
  /** gentle "not quite" – never harsh */
  hmm: () => {
    tone(440, 0.12, { type: 'sine', gain: 0.1 })
    tone(392, 0.16, { type: 'sine', gain: 0.1, delay: 0.12 })
  },
  /** sentence complete */
  success: () => {
    const notes = [523.25, 659.25, 783.99, 1046.5]
    notes.forEach((n, i) => tone(n, 0.35, { type: 'triangle', gain: 0.14, delay: i * 0.085 }))
    tone(1568, 0.5, { type: 'sine', gain: 0.05, delay: 0.36 })
  },
  sparkle: () => {
    ;[1318, 1568, 2093].forEach((n, i) => tone(n, 0.18, { type: 'sine', gain: 0.05, delay: i * 0.05 }))
  },
  whoosh: () => noise(0.35, 900, 0.1),
  page: () => noise(0.22, 2400, 0.07),
  pop: () => tone(880, 0.08, { type: 'sine', gain: 0.14, slideTo: 1400 }),
  fanfare: () => {
    const seq = [523.25, 659.25, 783.99, 659.25, 783.99, 1046.5]
    seq.forEach((n, i) => tone(n, 0.3, { type: 'triangle', gain: 0.12, delay: i * 0.12 }))
  },
}

import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { WordWorld, WorldScene } from './WordWorld'
import { BlockLook } from './WordBlock'
import { Btn, Confetti, Dialog, Icon, IconBtn } from './ui'
import { sfx } from '../lib/sound'
import { speak, stopSpeaking } from '../lib/speech'
import { useSettings } from '../lib/settings'
import { load, save } from '../lib/storage'
import { newBook, saveBook } from '../lib/books'
import { go } from '../lib/router'
import { START, sentence, toBookScene, tokens, type WorldState } from '../lib/wordworld'
import { speechLang, useWordLang, type Lang } from '../lib/wordworld-lang'

/* Ordfilm: three sentences – a beginning, a middle and an end – become a little film.
   The child changes a word or two between scenes and sees the story move. */

const FILM: Record<Lang, { parts: string[]; prompts: string[]; presents: string; title: string; end: string; scene: string; again: string; save: string; done: string; later: string; next: string; play: string; restart: string; restartQ: string; restartText: string; keep: string; yes: string; scenes: string }> = {
  sv: {
    parts: ['Början', 'Mitten', 'Slutet'],
    prompts: ['Vem handlar filmen om? Var är den?', 'Vad händer sen? Byt ett ord!', 'Hur slutar det? Byt ett ord till!'],
    presents: 'Storyblocks presenterar', title: 'Min ordfilm', end: 'Slut', scene: 'Scen', again: 'Spela igen', save: 'Spara som bok', done: 'Klar',
    later: 'Kommer sen', next: 'Nästa', play: 'Spela filmen', restart: 'Börja om filmen', restartQ: 'Börja om filmen?',
    restartText: 'Då försvinner scenerna du har gjort. Böcker du har sparat finns kvar.', keep: 'Nej, behåll', yes: 'Ja, börja om', scenes: 'Filmens scener',
  },
  nb: {
    parts: ['Starten', 'Midten', 'Slutten'],
    prompts: ['Hvem handler filmen om? Hvor er den?', 'Hva skjer så? Bytt et ord!', 'Hvordan slutter det? Bytt et ord til!'],
    presents: 'Storyblocks presenterer', title: 'Min ordfilm', end: 'Slutt', scene: 'Scene', again: 'Spill igjen', save: 'Lagre som bok', done: 'Ferdig',
    later: 'Kommer senere', next: 'Neste', play: 'Spill filmen', restart: 'Start filmen på nytt', restartQ: 'Starte filmen på nytt?',
    restartText: 'Da forsvinner scenene du har laget. Bøker du har lagret, blir værende.', keep: 'Nei, behold', yes: 'Ja, start på nytt', scenes: 'Filmens scener',
  },
  en: {
    parts: ['Beginning', 'Middle', 'End'],
    prompts: ['Who is the film about? Where are they?', 'What happens next? Change a word!', 'How does it end? Change one more word!'],
    presents: 'Storyblocks presents', title: 'My word film', end: 'The End', scene: 'Scene', again: 'Play again', save: 'Save as a book', done: 'Done',
    later: 'Coming soon', next: 'Next', play: 'Play the film', restart: 'Start the film over', restartQ: 'Start the film over?',
    restartText: 'The scenes you made will disappear. Books you have saved will stay.', keep: 'No, keep it', yes: 'Yes, start over', scenes: 'The film’s scenes',
  },
}
type Frames = (WorldState | null)[]

/* ------------------------------------------------------------------ */
/*  The cinema                                                          */
/* ------------------------------------------------------------------ */

function Curtain({ open, calm }: { open: boolean; calm: boolean }) {
  const cloth = 'repeating-linear-gradient(90deg,#b3122f 0px,#d61f3e 18px,#9c0e27 36px)'
  const t = calm ? { duration: 0 } : { duration: 1.1, ease: [0.7, 0, 0.3, 1] as const }
  return (
    <>
      <motion.div className="pointer-events-none absolute inset-y-0 left-0 z-20 w-1/2 shadow-[8px_0_30px_rgba(0,0,0,0.5)]" style={{ background: cloth }} initial={false} animate={{ x: open ? '-102%' : '0%' }} transition={t} />
      <motion.div className="pointer-events-none absolute inset-y-0 right-0 z-20 w-1/2 shadow-[-8px_0_30px_rgba(0,0,0,0.5)]" style={{ background: cloth }} initial={false} animate={{ x: open ? '102%' : '0%' }} transition={t} />
    </>
  )
}

export function FilmPlayer({ frames, onClose, onSave }: { frames: WorldState[]; onClose: () => void; onSave?: () => void }) {
  const { calm } = useSettings()
  const lang = useWordLang()
  const T = FILM[lang]
  // -1 = title card, frames.length = the end
  const [step, setStep] = useState(-1)
  const [word, setWord] = useState(-1)
  const [run, setRun] = useState(0)
  const timers = useRef<number[]>([])
  const clear = () => {
    timers.current.forEach((t) => window.clearTimeout(t))
    timers.current = []
  }
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms))
  const end = step >= frames.length

  const close = useCallback(() => {
    clear()
    stopSpeaking()
    onClose()
  }, [onClose])

  // Title card → each scene (read aloud with karaoke subtitles) → the end
  useEffect(() => {
    clear()
    setWord(-1)
    if (step === -1) {
      sfx.fanfare()
      later(() => setStep(0), calm ? 1200 : 2600)
      return clear
    }
    if (end) {
      sfx.success()
      return clear
    }
    const s = frames[step]
    const toks = tokens(s, lang)
    let spoken = false
    let shown = false
    let alive = true
    const next = () => alive && spoken && shown && setStep((x) => x + 1)
    later(() => {
      if (step > 0) sfx.whoosh()
      toks.forEach((_, i) => later(() => setWord(i), 300 + i * 430))
      speak(sentence(s, lang), {
        force: true,
        lang: speechLang(lang),
        onEnd: () => {
          spoken = true
          next()
        },
      })
    }, 700)
    const minMs = Math.max(4200, 1500 + toks.length * 430 + 1400)
    later(() => {
      shown = true
      next()
    }, minMs)
    // Some browsers never report that the voice finished – the film must never get stuck
    later(() => {
      spoken = true
      next()
    }, minMs + 6000)
    return () => {
      alive = false
      clear()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, run])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [close])

  const replay = () => {
    setStep(-1)
    setRun((r) => r + 1)
  }

  const scene = step >= 0 && !end ? frames[step] : null
  return (
    <div role="dialog" aria-modal="true" aria-label={lang === 'en' ? 'Word film' : 'Ordfilm'} className="fixed inset-0 z-[60] flex flex-col items-center justify-center gap-4 bg-[radial-gradient(circle_at_50%_30%,#2d3156,#12142a)] p-3 sm:p-6">
      <IconBtn icon="close" label="Stäng filmen" onClick={close} className="absolute right-3 top-3 z-30" />
      <div className="relative w-full overflow-hidden rounded-[24px] border-[6px] border-[#2b2f4a] bg-black shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)]" style={{ maxWidth: 'min(1100px, calc((100dvh - 190px) * 1.6))' }}>
        <div className="relative aspect-[16/10]">
          <AnimatePresence initial={false}>
            {scene && (
              <motion.div
                key={`${run}-${step}`}
                className="absolute inset-0"
                initial={{ opacity: 0, scale: calm ? 1 : 1.04 }}
                animate={{ opacity: 1, scale: calm ? 1 : 1.1 }}
                exit={{ opacity: 0 }}
                transition={{ opacity: { duration: 0.6 }, scale: { duration: 7, ease: 'linear' } }}
              >
                <WorldScene state={scene} className="block h-full w-full" />
              </motion.div>
            )}
          </AnimatePresence>
          {/* title and end cards */}
          <AnimatePresence>
            {(step === -1 || end) && (
              <motion.div key={end ? 'end' : 'title'} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-30 grid place-items-center text-center">
                <div>
                  <div className="font-display text-sm font-semibold uppercase tracking-[0.3em] text-[#ffd24d] sm:text-base">{end ? '' : T.presents}</div>
                  <div className="mt-2 font-display text-5xl font-bold text-white drop-shadow-[0_4px_0_rgba(0,0,0,0.4)] sm:text-7xl">{end ? T.end : T.title}</div>
                  {!end && <div className="mt-3 text-lg text-white/80">✦ ✦ ✦</div>}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <Curtain open={step >= 0 && !end} calm={calm} />
          {scene && (
            <div className="absolute left-3 top-3 z-10 rounded-full bg-black/55 px-3 py-1 font-display text-sm font-semibold text-white">
              {T.parts[step] ?? `${T.scene} ${step + 1}`}
            </div>
          )}
        </div>
      </div>
      {/* subtitles */}
      <div className="flex min-h-[64px] flex-wrap items-center justify-center gap-2" aria-live="polite" data-testid="film-subtitle">
        {scene &&
          tokens(scene).map((t, i) => (
            <motion.span key={`${run}-${step}-${i}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <BlockLook text={t.text} cls={t.cls} size="md" state={word === i ? 'reading' : 'idle'} className={word === i ? '' : 'opacity-90'} />
            </motion.span>
          ))}
        {end && (
          <div className="flex flex-wrap justify-center gap-3">
            <Btn tone="orange" size="lg" onClick={replay}>
              <Icon name="restart" /> {T.again}
            </Btn>
            {onSave && (
              <Btn tone="white" size="lg" onClick={onSave}>
                <Icon name="book" /> {T.save}
              </Btn>
            )}
            <Btn tone="green" size="lg" onClick={close}>
              {T.done}
            </Btn>
          </div>
        )}
      </div>
      <Confetti show={end} />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Making the film                                                     */
/* ------------------------------------------------------------------ */

export function FilmMaker() {
  const [frames, setFrames] = useState<Frames>(() => load<Frames>('ordmagi:film', [START, null, null]))
  const [index, setIndex] = useState(0)
  const [version, setVersion] = useState(0)
  const [playing, setPlaying] = useState(false)
  const made = frames.filter(Boolean) as WorldState[]

  const update = (i: number, s: WorldState) =>
    setFrames((f) => {
      const next = f.map((x, k) => (k === i ? s : x))
      save('ordmagi:film', next)
      return next
    })

  const open = (i: number) => {
    sfx.tap()
    if (!frames[i]) {
      // A new scene starts as a copy of the one before – change a word or two and the story moves on
      const prev = [...frames.slice(0, i)].reverse().find(Boolean) ?? START
      update(i, prev)
    }
    setIndex(i)
    setVersion((v) => v + 1)
  }

  const saveAsBook = () => {
    const book = newBook(
      'magic',
      made.map((s) => ({ scene: toBookScene(s), text: sentence(s, lang), tokens: tokens(s, lang).map((t) => t.text), mode: 'blocks' as const })),
    )
    book.title = T.title
    book.cover = { ...book.cover, sticker: made[0].subject }
    saveBook(book)
    sfx.success()
    stopSpeaking()
    go(`bok/${book.id}`)
  }

  const [confirmReset, setConfirmReset] = useState(false)
  const { settings } = useSettings()
  const lang = useWordLang()
  const T = FILM[lang]
  const PARTS = T.parts
  const PROMPTS = T.prompts
  // Each part asks one clear question – read aloud when the child arrives at it
  useEffect(() => {
    if (settings.autoRead) speak(`${PARTS[index]}. ${PROMPTS[index]}`, { lang: speechLang(lang) })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, version])

  const startOver = () => {
    sfx.tap()
    setConfirmReset(false)
    const fresh: Frames = [START, null, null]
    save('ordmagi:film', fresh)
    setFrames(fresh)
    setIndex(0)
    setVersion((v) => v + 1)
  }

  const last = index === PARTS.length - 1
  const canPlay = index > 0 || !!frames[1]

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-stretch gap-2 sm:gap-3" role="list" aria-label={T.scenes}>
        {PARTS.map((p, i) => {
          const f = frames[i]
          const can = !!f || !!frames[i - 1]
          return (
            <div key={p} role="listitem" className="flex min-w-0 flex-1 sm:max-w-[240px]">
              <button
                disabled={!can}
                onClick={() => open(i)}
                aria-current={index === i ? 'step' : undefined}
                className={`relative flex w-full min-w-0 flex-col overflow-hidden rounded-[20px] bg-white text-left shadow-[0_4px_0_rgba(0,0,0,0.1)] transition-all disabled:opacity-40 ${
                  index === i && f ? 'ring-4 ring-[#ffcf3f]' : ''
                }`}
              >
                <span className="absolute left-2 top-2 z-10 rounded-full bg-[#2b2f4a] px-2 py-0.5 font-display text-[11px] font-bold text-white sm:text-xs">
                  {i + 1}. {p}
                  <span className="sr-only">: </span>
                </span>
                {f ? (
                  <span aria-hidden="true" className="block">
                    <WorldScene state={f} still className="pointer-events-none block aspect-[16/10] w-full" />
                  </span>
                ) : (
                  <span className="grid aspect-[16/10] w-full place-items-center bg-[#f1f3f9] text-ink-soft">
                    <Icon name="plus" size={30} />
                  </span>
                )}
                <span className="line-clamp-2 min-h-[2.6em] px-2 py-1.5 text-xs leading-snug text-ink-soft sm:text-sm">{f ? sentence(f, lang) : T.later}</span>
              </button>
            </div>
          )
        })}
      </div>

      {/* One question, one next step */}
      <div className="flex flex-wrap items-center gap-3 rounded-[22px] bg-white/85 px-3 py-2.5 shadow-[0_3px_0_rgba(0,0,0,0.08)]" data-testid="film-prompt">
        <button onClick={() => speak(`${PARTS[index]}. ${PROMPTS[index]}`, { force: true, lang: speechLang(lang) })} className="flex min-w-0 flex-1 items-center gap-2 text-left font-display text-lg font-bold text-ink sm:text-xl">
          <span className="shrink-0 rounded-full bg-[#ffcf3f] px-2.5 py-0.5 text-sm">
            {index + 1}. {PARTS[index]}
          </span>
          <span className="min-w-0">{PROMPTS[index]}</span>
          <Icon name="speaker" size={18} className="shrink-0 text-sky-deep" />
        </button>
        <div className="flex flex-wrap items-center gap-2 max-sm:w-full max-sm:[&>*]:flex-1">
          {!last && (
            <Btn tone="green" onClick={() => open(index + 1)}>
              {T.next}: {PARTS[index + 1]} <Icon name="arrow" />
            </Btn>
          )}
          {canPlay && (
            <Btn tone={last ? 'green' : 'white'} onClick={() => (stopSpeaking(), setPlaying(true))} className="whitespace-nowrap">
              <Icon name="play" /> {T.play}
            </Btn>
          )}
        </div>
      </div>

      <WordWorld key={`film-${index}-${version}`} start={frames[index] ?? START} onChange={(s) => update(index, s)} />
      <div className="flex justify-center">
        <button onClick={() => (sfx.tap(), setConfirmReset(true))} className="rounded-xl px-3 py-1.5 font-display text-sm font-semibold text-ink-soft hover:bg-white/60">
          {T.restart}
        </button>
      </div>
      <Dialog open={confirmReset} onClose={() => setConfirmReset(false)} title={T.restartQ}>
        <p className="text-lg text-ink-soft">{T.restartText}</p>
        <div className="mt-5 flex flex-wrap justify-end gap-3">
          <Btn tone="white" onClick={() => setConfirmReset(false)}>
            {T.keep}
          </Btn>
          <Btn tone="pink" onClick={startOver}>
            {T.yes}
          </Btn>
        </div>
      </Dialog>
      {playing && <FilmPlayer frames={made} onClose={() => setPlaying(false)} onSave={saveAsBook} />}
    </div>
  )
}

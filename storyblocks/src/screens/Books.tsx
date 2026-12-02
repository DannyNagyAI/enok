import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { SceneSvg, Sticker } from '../art/Scene'
import { STICKER_MAP } from '../art/stickers'
import type { Theme } from '../data/themes'
import { Btn, Dialog, Icon, IconBtn, Mascot, TopBar } from '../components/ui'
import { COVER_COLORS, deleteBook, getBook, loadBooks, saveBook, type Book, type Cover } from '../lib/books'
import { go } from '../lib/router'
import { sfx } from '../lib/sound'
import { speak, stopSpeaking } from '../lib/speech'
import { useSettings } from '../lib/settings'
import { capitalize } from '../lib/words'
import { downloadPdf, miniBookPdf, pasteSheetPdf, printPdf, shadeHex } from '../lib/pdf'

/* ================================================================== */
/*  Cover                                                               */
/* ================================================================== */

function Pattern({ p }: { p: Cover['pattern'] }) {
  if (p === 'none') return null
  return (
    <svg className="absolute inset-0 h-full w-full opacity-20" aria-hidden>
      <defs>
        <pattern id={`pat-${p}`} width="40" height="40" patternUnits="userSpaceOnUse" patternTransform={p === 'stripes' ? 'rotate(30)' : undefined}>
          {p === 'dots' && <circle cx="10" cy="10" r="4" fill="#fff" />}
          {p === 'stripes' && <rect width="14" height="40" fill="#fff" />}
          {p === 'stars' && <path d="M20 8l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#fff" />}
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#pat-${p})`} />
    </svg>
  )
}

export function BookCover({ book, className = '', size = 'md' }: { book: Book; className?: string; size?: 'sm' | 'md' | 'lg' }) {
  const t = size === 'lg' ? 'text-4xl' : size === 'sm' ? 'text-lg' : 'text-2xl'
  return (
    <div
      className={`relative aspect-[3/4] overflow-hidden rounded-r-[22px] rounded-l-[8px] shadow-[8px_14px_30px_-10px_rgba(30,40,90,0.55)] ${className}`}
      style={{ background: `linear-gradient(145deg, ${book.cover.color}, ${shadeHex(book.cover.color, -0.25)})` }}
    >
      <Pattern p={book.cover.pattern} />
      <div className="absolute inset-y-0 left-0 w-[7%] bg-black/15" />
      <div className="absolute inset-[6%] rounded-[16px] border-[3px] border-white/50" />
      <div className="relative flex h-full flex-col items-center px-[10%] pb-[9%] pt-[12%] text-center text-white">
        <div className={`font-display font-bold leading-tight drop-shadow-[0_3px_0_rgba(0,0,0,0.2)] ${t}`}>{book.title || 'Min saga'}</div>
        <div className="grid flex-1 place-items-center">
          <Sticker id={book.cover.sticker} size="80%" style={{ filter: 'drop-shadow(0 10px 12px rgba(0,0,0,0.25))', maxWidth: 260 }} />
        </div>
        {book.author && <div className={`font-display font-semibold opacity-95 ${size === 'sm' ? 'text-sm' : 'text-lg'}`}>av {book.author}</div>}
      </div>
    </div>
  )
}

/* ================================================================== */
/*  Cover designer                                                      */
/* ================================================================== */

export function CoverDesigner({ book, theme, onChange, onSave }: { book: Book; theme: Theme; onChange: (b: Book) => void; onSave: (b: Book) => void }) {
  const used = useMemo(() => Array.from(new Set(book.pages.flatMap((p) => p.scene.actors.map((a) => a.s)))), [book])
  const stickers = Array.from(new Set([...used, ...theme.stickers])).slice(0, 12)
  const main = used[0] ? STICKER_MAP[used[0]] : null
  const suggestions = Array.from(
    new Set(
      [
        main ? `${capitalize(main.def)}${main.def.endsWith('s') ? '' : 's'} äventyr` : null,
        main ? `Den modiga ${main.def}` : null,
        theme.id === 'space' ? 'Resan till månen' : null,
        theme.id === 'magic' ? 'Det magiska landet' : null,
        theme.id === 'dino' ? 'Det hemliga ägget' : null,
        theme.id === 'football' ? 'Den stora matchen' : null,
        theme.id === 'robots' ? 'Roboten som ville dansa' : null,
        theme.id === 'animals' ? 'Djuren i skogen' : null,
        'Min första saga',
      ].filter(Boolean) as string[],
    ),
  ).slice(0, 4)
  const set = (p: Partial<Book>) => onChange({ ...book, ...p })
  const setCover = (p: Partial<Cover>) => onChange({ ...book, cover: { ...book.cover, ...p } })

  return (
    <main className="mx-auto grid max-w-5xl gap-8 px-4 pb-16 md:grid-cols-[340px_1fr]">
      <div className="flex flex-col items-center gap-4">
        <motion.div initial={{ rotateY: -40, scale: 0.9 }} animate={{ rotateY: 0, scale: 1 }} transition={{ type: 'spring' }} className="w-full max-w-[320px]">
          <BookCover book={book} size="lg" />
        </motion.div>
      </div>
      <div className="flex flex-col gap-5">
        <Mascot text="Nu ska din bok få ett namn och ett omslag!" size={80} />
        <section>
          <label htmlFor="title" className="mb-2 block font-display text-xl font-bold">
            Titel
          </label>
          <input
            id="title"
            value={book.title}
            maxLength={40}
            onChange={(e) => set({ title: e.target.value })}
            placeholder="Vad heter din bok?"
            className="w-full rounded-2xl border-0 bg-white px-4 py-3 font-display text-3xl shadow-inner outline-none ring-[#ffcf3f] focus:ring-4"
          />
          <div className="mt-2 flex flex-wrap gap-2">
            {suggestions.map((s) => (
              <button key={s} onClick={() => (sfx.tap(), set({ title: s }))} className="rounded-full bg-white/80 px-3 py-1.5 font-display text-ink-soft shadow-sm hover:bg-white">
                {s}
              </button>
            ))}
          </div>
        </section>
        <section>
          <label htmlFor="author" className="mb-2 block font-display text-xl font-bold">
            Skriven av <span className="text-base font-normal text-ink-soft">(valfritt – sparas bara på den här datorn)</span>
          </label>
          <input
            id="author"
            value={book.author}
            maxLength={30}
            onChange={(e) => set({ author: e.target.value })}
            placeholder="Ditt förnamn"
            className="w-full max-w-sm rounded-2xl border-0 bg-white px-4 py-2 font-display text-2xl shadow-inner outline-none ring-[#ffcf3f] focus:ring-4"
          />
        </section>
        <section>
          <div className="mb-2 font-display text-xl font-bold">Färg</div>
          <div className="flex flex-wrap gap-3">
            {COVER_COLORS.map((c) => (
              <button
                key={c}
                aria-label={`Färg ${c}`}
                onClick={() => (sfx.pop(), setCover({ color: c }))}
                className={`h-12 w-12 rounded-full shadow-[0_4px_0_rgba(0,0,0,0.15)] ${book.cover.color === c ? 'ring-4 ring-ink ring-offset-2' : ''}`}
                style={{ background: c }}
              />
            ))}
          </div>
        </section>
        <section>
          <div className="mb-2 font-display text-xl font-bold">Bild</div>
          <div className="flex flex-wrap gap-2">
            {stickers.map((s) => (
              <button
                key={s}
                aria-label={STICKER_MAP[s].label}
                onClick={() => (sfx.pop(), setCover({ sticker: s }))}
                className={`rounded-2xl bg-white p-1.5 shadow ${book.cover.sticker === s ? 'ring-4 ring-[#ffcf3f]' : ''}`}
              >
                <Sticker id={s} size={54} />
              </button>
            ))}
          </div>
        </section>
        <section>
          <div className="mb-2 font-display text-xl font-bold">Mönster</div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['stars', '★ Stjärnor'],
                ['dots', '● Prickar'],
                ['stripes', '▤ Ränder'],
                ['none', 'Inget'],
              ] as const
            ).map(([p, l]) => (
              <button
                key={p}
                onClick={() => (sfx.tap(), setCover({ pattern: p }))}
                className={`rounded-2xl px-4 py-2 font-display font-semibold shadow ${book.cover.pattern === p ? 'bg-[#ffcf3f]' : 'bg-white'}`}
              >
                {l}
              </button>
            ))}
          </div>
        </section>
        <div>
          <Btn tone="green" size="lg" onClick={() => onSave({ ...book, title: book.title.trim() || 'Min saga' })}>
            <Icon name="check" /> Spara min bok
          </Btn>
        </div>
      </div>
    </main>
  )
}

/* ================================================================== */
/*  Bookshelf                                                           */
/* ================================================================== */

export function Bookshelf() {
  const [books, setBooks] = useState(loadBooks)
  const { calm } = useSettings()
  useEffect(() => setBooks(loadBooks()), [])
  const shelves: Book[][] = []
  for (let i = 0; i < Math.max(books.length + 1, 1); i += 4) shelves.push(books.slice(i, i + 4))
  return (
    <div className="min-h-full">
      <TopBar title="Mina böcker" onBack={() => go('')} />
      <main className="mx-auto max-w-5xl px-4 pb-16">
        <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
          <Mascot text={books.length ? 'Här är din bokhylla! Vilken bok vill du läsa?' : 'Din bokhylla är tom. Ska vi skriva en saga?'} size={100} />
          <Btn tone="purple" size="lg" onClick={() => go('saga')}>
            <Icon name="plus" /> Ny saga
          </Btn>
        </div>
        <div className="mt-6 flex flex-col gap-10">
          {(books.length ? shelves : [[]]).map((row, ri) => (
            <div key={ri} className="relative">
              <div className="grid min-h-[200px] grid-cols-2 items-end gap-6 px-6 sm:grid-cols-4">
                {row.map((b, i) => (
                  <motion.button
                    key={b.id}
                    initial={calm ? false : { y: 30, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: i * 0.06 }}
                    whileHover={calm ? undefined : { y: -10, rotate: -2 }}
                    onClick={() => (sfx.page(), go(`bok/${b.id}`))}
                    aria-label={`Öppna ${b.title}`}
                    className="text-left"
                  >
                    <BookCover book={b} size="sm" />
                  </motion.button>
                ))}
                {!books.length && (
                  <button onClick={() => go('saga')} className="dashed-slot grid aspect-[3/4] place-items-center rounded-2xl bg-white/50 font-display text-xl text-ink-soft">
                    <span className="flex flex-col items-center gap-2">
                      <Icon name="plus" size={40} /> Skriv din första bok
                    </span>
                  </button>
                )}
              </div>
              <div className="mt-[-6px] h-5 rounded-xl bg-gradient-to-b from-[#d9a873] to-[#b3814e] shadow-[0_10px_18px_-8px_rgba(80,50,20,0.6)]" />
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}

/* ================================================================== */
/*  Reader                                                              */
/* ================================================================== */

export function BookReader({ id }: { id?: string }) {
  const book = id ? getBook(id) : undefined
  const [page, setPage] = useState(0) // 0 = cover, 1..n = pages, n+1 = end
  const [dir, setDir] = useState(1)
  const [autoRead, setAutoRead] = useState(false)
  const [printOpen, setPrintOpen] = useState(false)
  const [delOpen, setDelOpen] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const { calm } = useSettings()
  const total = book ? book.pages.length + 2 : 0

  const flip = (d: number) => {
    if (!book) return
    const n = Math.max(0, Math.min(total - 1, page + d))
    if (n === page) return
    sfx.page()
    stopSpeaking()
    setDir(d)
    setPage(n)
  }

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'INPUT') return
      if (e.key === 'ArrowRight') flip(1)
      if (e.key === 'ArrowLeft') flip(-1)
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  })

  const textFor = (p: number) => {
    if (!book) return ''
    if (p === 0) return `${book.title}.${book.author ? ` Av ${book.author}.` : ''}`
    if (p === total - 1) return 'Slut.'
    return book.pages[p - 1].text
  }

  useEffect(() => {
    if (!autoRead || !book) return
    speak(textFor(page), {
      force: true,
      onEnd: () => {
        if (page < total - 1) setTimeout(() => flip(1), 700)
        else setAutoRead(false)
      },
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoRead, page])

  useEffect(() => () => stopSpeaking(), [])

  if (!book)
    return (
      <div className="min-h-full">
        <TopBar title="Bok" onBack={() => go('bocker')} />
        <div className="p-10 text-center font-display text-2xl">Boken hittades inte.</div>
      </div>
    )

  const run = async (kind: 'mini' | 'sheet', action: 'download' | 'print') => {
    setBusy(`${kind}-${action}`)
    try {
      const pdf = kind === 'mini' ? await miniBookPdf(book) : await pasteSheetPdf(book)
      const name = book.title + (kind === 'sheet' ? ' – klistra in' : '')
      if (action === 'download') await downloadPdf(pdf, name)
      else await printPdf(pdf, name)
    } finally {
      setBusy(null)
    }
  }

  const cur = page >= 1 && page <= book.pages.length ? book.pages[page - 1] : null

  return (
    <div className="min-h-full">
      <TopBar
        title=""
        onBack={() => go('bocker')}
        center={<div className="max-w-[40vw] truncate font-display text-xl font-bold text-ink">{book.title}</div>}
        right={
          <>
            <IconBtn icon="edit" label="Redigera" onClick={() => go(`saga/${book.id}`)} />
            <IconBtn icon="print" label="Skriv ut / PDF" onClick={() => setPrintOpen(true)} />
          </>
        }
      />
      <main className="mx-auto flex max-w-5xl flex-col items-center gap-5 px-4 pb-12">
        <div className="relative flex w-full items-center justify-center gap-3" style={{ perspective: 1600 }}>
          <IconBtn icon="back" label="Föregående sida" onClick={() => flip(-1)} disabled={page === 0} className="shrink-0" />
          <div className="relative w-full max-w-[640px]">
            <AnimatePresence mode="wait" custom={dir}>
              <motion.div
                key={page}
                custom={dir}
                initial={calm ? { opacity: 0 } : { rotateY: dir > 0 ? 70 : -70, opacity: 0, x: dir > 0 ? 60 : -60 }}
                animate={{ rotateY: 0, opacity: 1, x: 0 }}
                exit={calm ? { opacity: 0 } : { rotateY: dir > 0 ? -70 : 70, opacity: 0, x: dir > 0 ? -60 : 60 }}
                transition={{ duration: 0.35, ease: 'easeInOut' }}
                style={{ transformOrigin: dir > 0 ? 'left center' : 'right center' }}
              >
                {page === 0 ? (
                  <div className="mx-auto w-full max-w-[380px]">
                    <BookCover book={book} size="lg" />
                  </div>
                ) : cur ? (
                  <div className="paper-card overflow-hidden rounded-[28px] p-4">
                    <SceneSvg scene={cur.scene} alive={!calm} animated={!calm} className="block aspect-[16/10] w-full rounded-[20px]" />
                    <button
                      onClick={() => speak(cur.text, { force: true })}
                      className="block w-full rounded-2xl px-4 pb-1 pt-4 text-center font-display text-[30px] font-semibold leading-snug text-ink hover:bg-white/60"
                      title="Lyssna"
                    >
                      {cur.text || <span className="text-ink-soft/50">(ingen text)</span>} <Icon name="speaker" size={24} className="-mt-1 inline text-sky-deep" />
                    </button>
                    <div className="text-center font-display text-ink-soft">{page}</div>
                  </div>
                ) : (
                  <div className="paper-card flex aspect-[16/12] flex-col items-center justify-center gap-4 rounded-[28px] p-6 text-center">
                    <Sticker id="star" size={140} />
                    <div className="font-display text-5xl font-bold">Slut</div>
                    <div className="font-display text-xl text-ink-soft">En bok av {book.author || 'en riktig författare'} ✨</div>
                    <div className="flex flex-wrap justify-center gap-3">
                      <Btn tone="white" onClick={() => (setDir(-1), setPage(0))}>
                        Läs igen
                      </Btn>
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
          <IconBtn icon="arrow" label="Nästa sida" onClick={() => flip(1)} disabled={page === total - 1} className="shrink-0" />
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          <Btn
            tone={autoRead ? 'orange' : 'blue'}
            onClick={() => {
              if (autoRead) {
                setAutoRead(false)
                stopSpeaking()
              } else setAutoRead(true)
            }}
          >
            {autoRead ? '⏸ Stoppa' : '▶ Läs boken för mig'}
          </Btn>
        </div>
        <div className="flex gap-1.5">
          {Array.from({ length: total }, (_, i) => (
            <span key={i} className={`h-2.5 rounded-full transition-all ${i === page ? 'w-8 bg-[#ffcf3f]' : 'w-2.5 bg-white/80'}`} />
          ))}
        </div>
        <button onClick={() => setDelOpen(true)} className="mt-4 text-sm text-ink-soft/70 hover:underline">
          Ta bort boken
        </button>
      </main>

      <Dialog open={printOpen} onClose={() => setPrintOpen(false)} title="Skriv ut din bok" wide>
        <div className="grid gap-4 md:grid-cols-2">
          {(
            [
              ['mini', 'Illustrerad minibok', 'Två sidor per A4-ark. Klipp på linjen och häfta ihop.', 'book'],
              ['sheet', 'Klistra in-ark', 'Ett A4-ark med bilder och meningar till din skrivbok.', 'gift'],
            ] as const
          ).map(([k, t, d, s]) => (
            <div key={k} className="flex flex-col gap-3 rounded-3xl bg-white p-4 shadow">
              <div className="flex items-center gap-3">
                <Sticker id={s} size={56} />
                <div>
                  <div className="font-display text-xl font-bold">{t}</div>
                  <div className="text-sm text-ink-soft">{d}</div>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Btn tone="blue" size="sm" disabled={!!busy} onClick={() => run(k, 'print')}>
                  <Icon name="print" size={18} /> {busy === `${k}-print` ? 'Förbereder…' : 'Skriv ut'}
                </Btn>
                <Btn tone="white" size="sm" disabled={!!busy} onClick={() => run(k, 'download')}>
                  <Icon name="download" size={18} /> {busy === `${k}-download` ? 'Förbereder…' : 'Ladda ner PDF'}
                </Btn>
              </div>
            </div>
          ))}
        </div>
      </Dialog>

      <Dialog open={delOpen} onClose={() => setDelOpen(false)} title="Ta bort boken?">
        <p className="mb-4 text-lg">Boken försvinner från bokhyllan på den här datorn.</p>
        <div className="flex gap-3">
          <Btn tone="white" onClick={() => setDelOpen(false)}>
            Nej, behåll
          </Btn>
          <Btn
            tone="pink"
            onClick={() => {
              deleteBook(book.id)
              go('bocker')
            }}
          >
            <Icon name="trash" /> Ja, ta bort
          </Btn>
        </div>
      </Dialog>
    </div>
  )
}

export { saveBook }

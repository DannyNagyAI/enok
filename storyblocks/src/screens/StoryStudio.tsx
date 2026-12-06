import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, arrayMove, rectSortingStrategy, sortableKeyboardCoordinates, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { BG_MAP, type BgId } from '../art/backgrounds'
import { shade } from '../art/paint'
import { SceneSvg, Sticker, StickerArt, type Actor, type SceneSpec } from '../art/Scene'
import { STICKER_MAP } from '../art/stickers'
import { ADVENTURES, PUNCT, SMALL_WORDS, STARTERS, STORY_GUIDE, THEMES, THEME_MAP, type Theme } from '../data/themes'
import { BlockLook } from '../components/WordBlock'
import { Btn, Burst, Icon, IconBtn, Mascot, TopBar } from '../components/ui'
import { BookCover, CoverDesigner } from './Books'
import { COVER_COLORS, getBook, loadDraft, newBook, saveBook, saveDraft, type Book, type BookPage, type StoryDraft } from '../lib/books'
import { go } from '../lib/router'
import { sfx } from '../lib/sound'
import { speak } from '../lib/speech'
import { capitalize, joinTokens, tokenize, wordClass } from '../lib/words'
import { uid } from '../lib/storage'
import { useSettings } from '../lib/settings'

type Role = 'intro' | 'middle' | 'end'
const TAB_DOT: Record<string, string> = { 'Börja med': '#14796d', 'Från bilden': '#2a64d0', Gör: '#c95f00', Hur: '#8448cc', Småord: '#168552' }
const roleOf = (i: number, n: number): Role => (i === 0 ? 'intro' : i === n - 1 ? 'end' : 'middle')

/* ================================================================== */
/*  Entry                                                               */
/* ================================================================== */

export function StoryStudio({ editId }: { editId?: string }) {
  const [draft, setDraft] = useState<StoryDraft | null>(() => {
    if (editId) {
      const b = getBook(editId)
      if (b) return { bookId: b.id, theme: b.theme, pages: b.pages, index: 0 }
    }
    return null
  })
  const existing = !editId ? loadDraft() : null

  useEffect(() => {
    if (draft) saveDraft(draft)
  }, [draft])

  if (!draft) return <ThemePicker existing={existing} onResume={() => setDraft(existing)} onStart={(d) => setDraft(d)} />
  return <Studio draft={draft} setDraft={setDraft} />
}

/* ================================================================== */
/*  Theme picker                                                        */
/* ================================================================== */

function ThemePicker({ existing, onResume, onStart }: { existing: StoryDraft | null; onResume: () => void; onStart: (d: StoryDraft) => void }) {
  const [theme, setTheme] = useState<Theme | null>(null)
  const { calm } = useSettings()
  const start = (n: 3 | 6) => {
    if (!theme) return
    sfx.whoosh()
    const pages: BookPage[] = Array.from({ length: n }, (_, i) => ({
      scene: { bg: theme.bgs[i % theme.bgs.length], actors: [] },
      text: '',
      tokens: [],
      mode: 'blocks',
    }))
    onStart({ theme: theme.id, pages, index: 0 })
  }
  return (
    <div className="min-h-full">
      <TopBar title="Skapa en saga" onBack={() => (theme ? setTheme(null) : go(''))} />
      <main className="mx-auto max-w-6xl px-4 pb-16">
        <AnimatePresence mode="wait">
          {!theme ? (
            <motion.div key="themes" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className="flex flex-col items-center justify-between gap-4 py-2 md:flex-row">
                <Mascot text="Vad ska din saga handla om?" size={110} />
                {existing && existing.pages.some((p) => p.text || p.scene.actors.length) && (
                  <button onClick={onResume} className="btn-3d flex items-center gap-3 rounded-[24px] bg-gradient-to-b from-[#fff3c4] to-[#ffe48a] px-5 py-3 text-left">
                    <Sticker id="book" size={54} />
                    <div>
                      <div className="font-display text-xl font-bold">Fortsätt din saga</div>
                      <div className="text-ink-soft">
                        {THEME_MAP[existing.theme]?.title} · scen {existing.index + 1} av {existing.pages.length}
                      </div>
                    </div>
                  </button>
                )}
              </div>
              <div className="mt-2 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {THEMES.map((t, i) => (
                  <motion.button
                    key={t.id}
                    initial={calm ? false : { opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    whileHover={calm ? undefined : { y: -6 }}
                    onClick={() => {
                      sfx.pop()
                      setTheme(t)
                    }}
                    className="relative overflow-hidden rounded-[30px] bg-white p-2.5 text-left shadow-[var(--shadow-card)]"
                  >
                    <div className="relative overflow-hidden rounded-[22px]">
                      <SceneSvg
                        animated={false}
                        scene={{ bg: t.bgs[0], actors: [{ s: t.icon, x: 400, y: 300, size: 300 }] }}
                        className="block aspect-[16/10] w-full"
                      />
                      {ADVENTURES.includes(t.id) && (
                        <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 font-display text-sm font-semibold text-ink shadow">⭐ Äventyr<span className="sr-only">: </span></span>
                      )}
                    </div>
                    <div className="px-2 pb-1 pt-3 font-display text-2xl font-bold" style={{ color: shade(t.color, -0.42) }}>
                      {t.title}
                    </div>
                  </motion.button>
                ))}
              </div>
            </motion.div>
          ) : (
            <motion.div key="len" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center gap-6 pt-4">
              <div className="paper-card w-full max-w-2xl overflow-hidden rounded-[32px]">
                <SceneSvg scene={{ bg: theme.bgs[0], actors: [{ s: theme.icon, x: 400, y: 300, size: 300, anim: 'hop' }] }} alive className="block aspect-[16/8] w-full" />
                <div className="p-5 text-center">
                  <div className="font-display text-3xl font-bold" style={{ color: shade(theme.color, -0.42) }}>
                    {theme.title}
                  </div>
                  <div className="mt-1 text-xl italic text-ink-soft">{theme.intro}</div>
                </div>
              </div>
              <Mascot text="Hur lång ska sagan vara?" size={90} />
              <div className="flex flex-wrap justify-center gap-5">
                {([3, 6] as const).map((n) => (
                  <button key={n} onClick={() => start(n)} className="btn-3d flex w-56 flex-col items-center gap-2 rounded-[28px] bg-white p-5">
                    <div className="flex gap-1.5">
                      {Array.from({ length: n }, (_, i) => (
                        <div key={i} className="h-10 w-7 rounded-md" style={{ background: theme.color, opacity: 0.4 + (i / n) * 0.6 }} />
                      ))}
                    </div>
                    <div className="font-display text-2xl font-bold">{n} scener</div>
                    <div className="text-ink-soft">{n === 3 ? 'Början, mitten, slut' : 'En längre saga'}</div>
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  )
}

/* ================================================================== */
/*  Studio                                                              */
/* ================================================================== */

function Studio({ draft, setDraft }: { draft: StoryDraft; setDraft: (d: StoryDraft | null) => void }) {
  const theme = THEME_MAP[draft.theme] ?? THEMES[0]
  const [step, setStep] = useState<'edit' | 'make' | 'cover'>('edit')
  const [book, setBook] = useState<Book | null>(null)
  const page = draft.pages[draft.index]
  const n = draft.pages.length
  const role = roleOf(draft.index, n)

  const setPage = (p: Partial<BookPage>) => {
    const pages = draft.pages.map((x, i) => (i === draft.index ? { ...x, ...p } : x))
    setDraft({ ...draft, pages })
  }
  const goto = (i: number) => {
    sfx.page()
    setDraft({ ...draft, index: i })
  }

  const finish = () => {
    const existing = draft.bookId ? getBook(draft.bookId) : null
    const b = existing ? { ...existing, pages: draft.pages } : newBook(theme.id, draft.pages)
    if (!existing) b.cover.color = theme.color && COVER_COLORS.includes(theme.color) ? theme.color : COVER_COLORS[THEMES.indexOf(theme) % COVER_COLORS.length]
    setBook(b)
    setStep('make')
    sfx.whoosh()
  }

  if (step === 'make' && book) return <BookMagic pages={draft.pages} onDone={() => setStep('cover')} />
  if (step === 'cover' && book)
    return (
      <div className="min-h-full">
        <TopBar title="Din bok" onBack={() => setStep('edit')} />
        <CoverDesigner
          book={book}
          theme={theme}
          onChange={setBook}
          onSave={(b) => {
            saveBook(b)
            setDraft(null)
            saveDraft(null)
            sfx.fanfare()
            go(`bok/${b.id}`)
          }}
        />
      </div>
    )

  return (
    <div className="min-h-full">
      <TopBar
        title=""
        onBack={() => go('')}
        center={
          <div className="flex items-center gap-2">
            {draft.pages.map((p, i) => (
              <button
                key={i}
                onClick={() => goto(i)}
                aria-label={`Scen ${i + 1}`}
                className={`grid h-10 min-w-10 place-items-center rounded-xl px-2 font-display font-bold shadow-[0_3px_0_rgba(0,0,0,0.15)] ${
                  i === draft.index ? 'bg-[#ffcf3f] text-ink' : p.text ? 'bg-[#34c47c] text-white' : 'bg-white/80 text-ink-soft'
                }`}
              >
                {p.text && i !== draft.index ? <Icon name="check" size={18} /> : i + 1}
              </button>
            ))}
          </div>
        }
      />
      <SceneEditor key={draft.index} page={page} theme={theme} role={role} index={draft.index} total={n} setPage={setPage} />
      <div className="mx-auto flex max-w-[1180px] items-center justify-between gap-3 px-4 pb-10">
        <Btn tone="white" disabled={draft.index === 0} onClick={() => goto(draft.index - 1)}>
          <Icon name="back" /> Förra scenen
        </Btn>
        {draft.index < n - 1 ? (
          <Btn tone="green" size="lg" onClick={() => goto(draft.index + 1)}>
            Nästa scen <Icon name="arrow" />
          </Btn>
        ) : (
          <Btn tone="purple" size="lg" onClick={finish}>
            <Icon name="book" /> Gör min bok!
          </Btn>
        )}
      </div>
    </div>
  )
}

/* ================================================================== */
/*  Scene editor: canvas + sentence                                     */
/* ================================================================== */

function SceneEditor({
  page,
  theme,
  role,
  index,
  total,
  setPage,
}: {
  page: BookPage
  theme: Theme
  role: Role
  index: number
  total: number
  setPage: (p: Partial<BookPage>) => void
}) {
  const [tab, setTab] = useState<'stickers' | 'bg'>('stickers')
  const [selected, setSelected] = useState<string | null>(null)
  const scene = page.scene
  const guide = STORY_GUIDE[role]
  const setScene = (s: SceneSpec) => setPage({ scene: s })

  const add = (id: string, x = 400 + (Math.random() * 160 - 80), y = 320 + (Math.random() * 60 - 30)) => {
    sfx.pop()
    speak(STICKER_MAP[id].indef)
    const key = uid()
    setScene({ ...scene, actors: [...scene.actors, { s: id, x, y, size: 170, rot: 0, key }] })
    setSelected(key)
  }

  const panel = (wide: boolean) => (
    <>
        <div className="flex rounded-2xl bg-[#eef1f7] p-1">
          {(
            [
              ['stickers', 'Stickers'],
              ['bg', 'Bakgrund'],
            ] as const
          ).map(([k, l]) => (
            <button
              key={k}
              onClick={() => (sfx.tap(), setTab(k))}
              className={`flex-1 rounded-xl py-2 font-display text-lg font-semibold ${tab === k ? 'bg-white text-ink shadow' : 'text-ink-soft'}`}
            >
              {l}
            </button>
          ))}
        </div>
        {tab === 'stickers' ? (
          <>
            <p className="text-center text-sm text-ink-soft">Dra in eller tryck för att lägga till</p>
            <StickerTray ids={theme.stickers} onAdd={add} wide={wide} />
          </>
        ) : (
          <div className={`grid gap-3 ${wide ? 'grid-cols-3 sm:grid-cols-4' : 'grid-cols-2'}`}>
            {Array.from(new Set([...theme.bgs, 'meadow', 'night', 'snow', 'city'] as BgId[])).map((b) => (
              <button
                key={b}
                onClick={() => {
                  sfx.whoosh()
                  setScene({ ...scene, bg: b })
                }}
                className={`overflow-hidden rounded-2xl bg-white text-center shadow ${scene.bg === b ? 'ring-4 ring-[#ffcf3f]' : ''}`}
              >
                <SceneSvg scene={{ bg: b, actors: [] }} animated={false} className="block aspect-[16/10] w-full" />
                <div className="py-1 font-display text-sm font-semibold">{BG_MAP[b].label}</div>
              </button>
            ))}
          </div>
        )}
    </>
  )

  return (
    <section aria-label={`Scen ${index + 1} av ${total}`} className="mx-auto grid w-full max-w-[1180px] gap-4 px-4 pb-4 lg:grid-cols-[1fr_330px]">
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <Mascot
            text={`${guide.title}: ${guide.question}`}
            size={70}
            className="[&_button]:mb-2 [&_button]:max-w-[520px]"
          />
          <div className="ml-auto hidden items-center gap-1.5 rounded-full bg-white/70 px-3 py-1.5 font-display text-sm text-[#1f9e5f] md:flex">
            <Icon name="check" size={16} /> Sparas automatiskt
          </div>
        </div>
        <StickerCanvas scene={scene} setScene={setScene} selected={selected} setSelected={setSelected} onDropSticker={add} />
        <div className="paper-card flex flex-col gap-3 rounded-[28px] p-4 lg:hidden">{panel(true)}</div>
        <SentenceArea page={page} theme={theme} role={role} setPage={setPage} />
      </div>

      <aside className="paper-card hidden h-fit flex-col gap-3 self-start rounded-[28px] p-4 lg:sticky lg:top-4 lg:flex">
        {panel(false)}
      </aside>
    </section>
  )
}

/* ---------- Sticker tray with pointer-drag onto canvas ---------- */

function StickerTray({ ids, onAdd, wide }: { ids: string[]; onAdd: (id: string, x?: number, y?: number) => void; wide?: boolean }) {
  const [ghost, setGhost] = useState<{ id: string; x: number; y: number } | null>(null)
  const start = useRef<{ x: number; y: number; id: string; moved: boolean } | null>(null)

  useEffect(() => {
    const move = (e: PointerEvent) => {
      const s = start.current
      if (!s) return
      if (!s.moved && Math.hypot(e.clientX - s.x, e.clientY - s.y) > 6) s.moved = true
      if (s.moved) setGhost({ id: s.id, x: e.clientX, y: e.clientY })
    }
    const up = (e: PointerEvent) => {
      const s = start.current
      if (!s) return
      start.current = null
      setGhost(null)
      if (!s.moved) {
        onAdd(s.id)
        return
      }
      const svg = document.getElementById('story-canvas') as unknown as SVGSVGElement | null
      if (!svg) return
      const r = svg.getBoundingClientRect()
      if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
        const pt = svg.createSVGPoint()
        pt.x = e.clientX
        pt.y = e.clientY
        const p = pt.matrixTransform(svg.getScreenCTM()!.inverse())
        onAdd(s.id, p.x, p.y)
      }
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
  }, [onAdd])

  return (
    <>
      <div className={`grid gap-2 ${wide ? 'grid-cols-4 sm:grid-cols-5' : 'grid-cols-3'}`}>
        {ids.map((id) => (
          <button
            key={id}
            onPointerDown={(e) => {
              e.preventDefault()
              start.current = { x: e.clientX, y: e.clientY, id, moved: false }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onAdd(id)
              }
            }}
            className="group grid touch-none place-items-center rounded-2xl bg-white p-1.5 shadow-[0_3px_0_rgba(0,0,0,0.08)] hover:bg-[#fff8e1]"
            aria-label={`Lägg till ${STICKER_MAP[id].label}`}
            title={STICKER_MAP[id].label}
          >
            <Sticker id={id} size={70} className="transition-transform group-hover:scale-110" />
            <span className="text-xs font-semibold text-ink-soft">{STICKER_MAP[id].label}</span>
          </button>
        ))}
      </div>
      {ghost && (
        <div className="pointer-events-none fixed z-50" style={{ left: ghost.x - 60, top: ghost.y - 60 }}>
          <Sticker id={ghost.id} size={120} style={{ filter: 'drop-shadow(0 14px 14px rgba(30,40,90,0.35))', transform: 'rotate(-6deg) scale(1.1)' }} />
        </div>
      )}
    </>
  )
}

/* ---------- Canvas ---------- */

function StickerCanvas({
  scene,
  setScene,
  selected,
  setSelected,
  onDropSticker,
}: {
  scene: SceneSpec
  setScene: (s: SceneSpec) => void
  selected: string | null
  setSelected: (k: string | null) => void
  onDropSticker: (id: string, x: number, y: number) => void
}) {
  void onDropSticker
  const svgRef = useRef<SVGSVGElement>(null)
  const drag = useRef<{ key: string; dx: number; dy: number } | null>(null)
  const bg = BG_MAP[scene.bg] ?? BG_MAP.meadow
  const sel = scene.actors.find((a) => a.key === selected)

  const toSvg = (cx: number, cy: number) => {
    const svg = svgRef.current!
    const pt = svg.createSVGPoint()
    pt.x = cx
    pt.y = cy
    return pt.matrixTransform(svg.getScreenCTM()!.inverse())
  }
  const update = (key: string, patch: Partial<Actor>) => setScene({ ...scene, actors: scene.actors.map((a) => (a.key === key ? { ...a, ...patch } : a)) })
  const remove = (key: string) => {
    sfx.unsnap()
    setScene({ ...scene, actors: scene.actors.filter((a) => a.key !== key) })
    setSelected(null)
  }
  const front = (key: string) => {
    const a = scene.actors.find((x) => x.key === key)!
    setScene({ ...scene, actors: [...scene.actors.filter((x) => x.key !== key), a] })
  }

  const onKey = (e: React.KeyboardEvent) => {
    if (!sel?.key) return
    const k = sel.key
    const step = e.shiftKey ? 30 : 10
    const m: Record<string, () => void> = {
      ArrowLeft: () => update(k, { x: sel.x - step }),
      ArrowRight: () => update(k, { x: sel.x + step }),
      ArrowUp: () => update(k, { y: sel.y - step }),
      ArrowDown: () => update(k, { y: sel.y + step }),
      '+': () => update(k, { size: Math.min(420, sel.size + 20) }),
      '-': () => update(k, { size: Math.max(50, sel.size - 20) }),
      r: () => update(k, { rot: (sel.rot ?? 0) + 15 }),
      f: () => update(k, { flip: !sel.flip }),
      Delete: () => remove(k),
      Backspace: () => remove(k),
      Escape: () => setSelected(null),
    }
    if (m[e.key]) {
      e.preventDefault()
      m[e.key]()
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="relative overflow-hidden rounded-[28px] border-[6px] border-white bg-white shadow-[var(--shadow-card)]">
        <svg
          id="story-canvas"
          ref={svgRef}
          viewBox="0 0 800 500"
          className="block aspect-[16/10] w-full touch-none select-none"
          tabIndex={0}
          aria-label="Din scen. Välj en sticker och flytta med piltangenterna."
          onKeyDown={onKey}
          onPointerDown={(e) => {
            if (e.target === e.currentTarget || (e.target as Element).closest('[data-bg]')) setSelected(null)
          }}
          onPointerMove={(e) => {
            const d = drag.current
            if (!d) return
            const p = toSvg(e.clientX, e.clientY)
            update(d.key, { x: Math.max(0, Math.min(800, p.x - d.dx)), y: Math.max(0, Math.min(500, p.y - d.dy)) })
          }}
          onPointerUp={() => {
            if (drag.current) sfx.snap()
            drag.current = null
          }}
        >
          <g data-bg>{bg.render('studio-bg')}</g>
          {scene.actors.map((a) => (
            <g
              key={a.key}
              transform={`translate(${a.x} ${a.y})`}
              style={{ cursor: 'grab' }}
              onPointerDown={(e) => {
                e.stopPropagation()
                ;(e.currentTarget.ownerSVGElement as SVGSVGElement).setPointerCapture(e.pointerId)
                const p = toSvg(e.clientX, e.clientY)
                drag.current = { key: a.key!, dx: p.x - a.x, dy: p.y - a.y }
                setSelected(a.key!)
                sfx.pick()
              }}
            >
              <motion.g initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 16 }}>
                <g transform={`rotate(${a.rot ?? 0}) scale(${a.flip ? -1 : 1} 1)`}>
                  {selected === a.key && (
                    <rect
                      x={-a.size / 2 - 8}
                      y={-a.size / 2 - 8}
                      width={a.size + 16}
                      height={a.size + 16}
                      rx="18"
                      fill="rgba(255,255,255,0.25)"
                      stroke="#ffcf3f"
                      strokeWidth="4"
                      strokeDasharray="12 8"
                    />
                  )}
                  <svg x={-a.size / 2} y={-a.size / 2} width={a.size} height={a.size} viewBox="0 0 100 100" overflow="visible">
                    <StickerArt id={a.s} idPrefix={`st${a.key}`} />
                  </svg>
                </g>
              </motion.g>
            </g>
          ))}
        </svg>
        {scene.actors.length === 0 && (
          <div className="pointer-events-none absolute inset-x-0 bottom-6 text-center">
            <span className="rounded-full bg-white/85 px-4 py-2 font-display text-lg text-ink-soft shadow">Dra in stickers hit 👉</span>
          </div>
        )}
      </div>
      {/* Selection toolbar – always in the same place */}
      <div className={`flex min-h-[60px] flex-wrap items-center justify-center gap-2 rounded-2xl bg-white/50 p-2 transition-opacity ${sel ? 'opacity-100' : 'opacity-50'}`}>
        {sel ? (
          <>
            <span className="mr-2 flex items-center gap-2 font-display font-semibold">
              <Sticker id={sel.s} size={36} /> {capitalize(STICKER_MAP[sel.s].label)}
            </span>
            <IconBtn icon="rotl" label="Snurra vänster" onClick={() => update(sel.key!, { rot: (sel.rot ?? 0) - 15 })} />
            <IconBtn icon="rotr" label="Snurra höger" onClick={() => update(sel.key!, { rot: (sel.rot ?? 0) + 15 })} />
            <IconBtn icon="minus" label="Mindre" onClick={() => update(sel.key!, { size: Math.max(50, sel.size - 25) })} />
            <IconBtn icon="plus" label="Större" onClick={() => update(sel.key!, { size: Math.min(420, sel.size + 25) })} />
            <IconBtn icon="flip" label="Vänd" onClick={() => update(sel.key!, { flip: !sel.flip })} />
            <IconBtn icon="front" label="Lägg överst" onClick={() => front(sel.key!)} />
            <IconBtn icon="trash" label="Ta bort" tone="pink" onClick={() => remove(sel.key!)} />
          </>
        ) : (
          <span className="font-display text-ink-soft">Tryck på en sticker för att flytta, snurra eller ändra storlek.</span>
        )}
      </div>
    </div>
  )
}

/* ---------- Sentence area ---------- */

function SortableToken({ id, text, onRemove }: { id: string; text: string; onRemove: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id })
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 10 : undefined }}>
      <BlockLook
        text={text}
        cls={wordClass(text)}
        size="md"
        state={isDragging ? 'lifted' : 'idle'}
        {...attributes}
        {...listeners}
        role="button"
        tabIndex={0}
        aria-label={`${text} – tryck för att ta bort`}
        onClick={onRemove}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === 'Delete') {
            e.preventDefault()
            onRemove()
          } else listeners?.onKeyDown?.(e)
        }}
        className="cursor-grab touch-none"
      />
    </div>
  )
}

function displayTokens(tokens: string[]) {
  return tokens.map((t, i) => (i === 0 || /[.!?]$/.test(tokens[i - 1] ?? '') ? capitalize(t) : t === 'Saga' ? t : t[0].toLowerCase() + t.slice(1)))
}

function SentenceArea({ page, theme, role, setPage }: { page: BookPage; theme: Theme; role: Role; setPage: (p: Partial<BookPage>) => void }) {
  const mode = page.mode ?? 'blocks'
  const [ids, setIds] = useState<string[]>(() => (page.tokens ?? tokenize(page.text)).map(() => uid()))
  const tokens = page.tokens ?? tokenize(page.text)
  const shown = displayTokens(tokens)
  const textRef = useRef<HTMLTextAreaElement>(null)
  const [burst, setBurst] = useState(false)
  const [tab, setTab] = useState<string | null>(null)
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))

  const bank = useMemo(() => {
    const fromPic = Array.from(new Set(page.scene.actors.flatMap((a) => [STICKER_MAP[a.s].def, STICKER_MAP[a.s].indef])))
    return [
      { label: 'Börja med', words: STARTERS[role] },
      { label: 'Från bilden', words: [...fromPic, BG_MAP[page.scene.bg].where] },
      { label: 'Gör', words: theme.verbs },
      { label: 'Hur', words: theme.adjectives },
      { label: 'Småord', words: SMALL_WORDS },
      { label: 'Tecken', words: PUNCT },
    ]
  }, [page.scene, role, theme])

  const activeTab = tab ?? (tokens.length === 0 ? 'Börja med' : page.scene.actors.length ? 'Från bilden' : 'Gör')

  const setTokens = (t: string[], newIds = ids) => {
    setIds(newIds)
    setPage({ tokens: t, text: joinTokens(displayTokens(t)) })
  }

  const addWord = (w: string) => {
    if (activeTab === 'Börja med') setTab(null)
    sfx.snap()
    speak(w)
    if (mode === 'write') {
      const el = textRef.current
      const cur = page.text
      const pos = el?.selectionStart ?? cur.length
      const before = cur.slice(0, pos)
      const ins = (before && !/\s$/.test(before) && !/^[.!?,]$/.test(w) ? ' ' : '') + w + (/^[.!?,]$/.test(w) ? ' ' : ' ')
      const next = before + ins + cur.slice(pos)
      setPage({ text: next.replace(/\s+([.!?,])/g, '$1'), tokens: undefined })
      requestAnimationFrame(() => el?.focus())
      return
    }
    const last = tokens[tokens.length - 1]
    const isP = /^[.!?,]$/.test(w)
    if (!isP && last && /^[.!?]$/.test(last)) {
      // add before the final punctuation
      setTokens([...tokens.slice(0, -1), w, last], [...ids.slice(0, -1), uid(), ids[ids.length - 1]])
    } else setTokens([...tokens, w], [...ids, uid()])
    if (isP && w !== ',') {
      setBurst(true)
      sfx.sparkle()
      setTimeout(() => setBurst(false), 1200)
    }
  }

  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return
    const from = ids.indexOf(String(e.active.id))
    const to = ids.indexOf(String(e.over.id))
    sfx.snap()
    setTokens(arrayMove(tokens, from, to), arrayMove(ids, from, to))
  }

  const switchMode = (m: 'blocks' | 'write') => {
    sfx.tap()
    if (m === 'blocks') {
      const t = tokenize(page.text)
      setIds(t.map(() => uid()))
      setPage({ mode: m, tokens: t })
    } else setPage({ mode: m, text: page.text })
  }

  return (
    <div className="paper-card relative flex flex-col gap-3 rounded-[28px] p-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex rounded-2xl bg-[#eef1f7] p-1">
          <button onClick={() => switchMode('blocks')} className={`rounded-xl px-4 py-2 font-display font-semibold ${mode === 'blocks' ? 'bg-white shadow' : 'text-ink-soft'}`}>
            🧩 Ordblock
          </button>
          <button onClick={() => switchMode('write')} className={`rounded-xl px-4 py-2 font-display font-semibold ${mode === 'write' ? 'bg-white shadow' : 'text-ink-soft'}`}>
            ✏️ Skriv själv
          </button>
        </div>
        <div className="ml-auto flex gap-2">
          <IconBtn icon="speaker" label="Lyssna" showLabel tone="blue" onClick={() => speak(page.text || 'Bygg en mening om bilden.', { force: true })} />

        </div>
      </div>

      {mode === 'blocks' ? (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={ids} strategy={rectSortingStrategy}>
            <div className="relative flex min-h-[78px] flex-wrap items-center gap-2.5 rounded-2xl bg-[repeating-linear-gradient(transparent,transparent_70px,#dbe3f5_70px,#dbe3f5_73px)] p-2">
              {tokens.length === 0 && <span className="px-2 font-display text-xl text-ink-soft/60">Tryck på orden nedanför för att bygga en mening…</span>}
              {tokens.map((_t, i) => (
                <SortableToken
                  key={ids[i]}
                  id={ids[i]}
                  text={shown[i]}
                  onRemove={() => {
                    sfx.unsnap()
                    setTokens(
                      tokens.filter((_, k) => k !== i),
                      ids.filter((_, k) => k !== i),
                    )
                  }}
                />
              ))}
              <Burst show={burst} count={12} />
            </div>
          </SortableContext>
        </DndContext>
      ) : (
        <textarea
          ref={textRef}
          value={page.text}
          onChange={(e) => setPage({ text: e.target.value, tokens: undefined })}
          rows={2}
          placeholder="Skriv din mening här…"
          className="w-full resize-none rounded-2xl bg-[repeating-linear-gradient(transparent,transparent_44px,#dbe3f5_44px,#dbe3f5_46px)] px-3 font-display text-[28px] leading-[46px] outline-none placeholder:text-ink-soft/40"
          aria-label="Skriv din mening"
        />
      )}

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Ordgrupper">
          {bank
            .filter((g) => g.label !== 'Tecken' && g.words.length)
            .map((g) => {
              const on = g.label === activeTab
              return (
                <button
                  key={g.label}
                  role="tab"
                  aria-selected={on}
                  onClick={() => (sfx.tap(), setTab(g.label))}
                  className={`flex items-center gap-2 rounded-full px-4 py-2 font-display font-semibold transition-colors ${on ? 'bg-ink text-white' : 'bg-[#eef1f7] text-ink-soft hover:bg-white'}`}
                >
                  <span className="h-3 w-3 rounded-full" style={{ background: TAB_DOT[g.label] }} />
                  {g.label}
                </button>
              )
            })}
        </div>
        <div className="flex flex-wrap items-start gap-3">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              role="tabpanel"
              className="flex min-h-[56px] flex-1 flex-wrap items-center gap-2.5"
            >
              {(bank.find((g) => g.label === activeTab)?.words ?? []).map((w) => (
                <button key={w} onClick={() => addWord(w)} aria-label={`Lägg till ${w}`} className="transition-transform hover:-translate-y-0.5 active:translate-y-0.5">
                  <BlockLook text={w} cls={wordClass(w)} size="md" />
                </button>
              ))}
            </motion.div>
          </AnimatePresence>
          <div className="flex items-center gap-2 border-l-2 border-dashed border-[#dbe3f5] pl-3">
            {PUNCT.map((w) => (
              <button key={w} onClick={() => addWord(w)} aria-label={`Lägg till ${w}`} className="transition-transform hover:-translate-y-0.5 active:translate-y-0.5">
                <BlockLook text={w} cls="punct" size="md" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

/* ================================================================== */
/*  The magic: scenes become a book                                     */
/* ================================================================== */

function BookMagic({ pages, onDone }: { pages: BookPage[]; onDone: () => void }) {
  const { calm } = useSettings()
  useEffect(() => {
    sfx.sparkle()
    const t1 = setTimeout(() => sfx.page(), 900)
    const t2 = setTimeout(() => sfx.fanfare(), 1700)
    const t3 = setTimeout(onDone, calm ? 900 : 3000)
    return () => [t1, t2, t3].forEach(clearTimeout)
  }, [onDone, calm])
  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-hidden bg-[radial-gradient(circle_at_center,#fff6d8_0%,#ffd9ec_45%,#b8a4ff_100%)]">
      <div className="relative h-[360px] w-[520px]">
        {pages.map((p, i) => {
          const angle = (i / pages.length) * Math.PI * 2
          return (
            <motion.div
              key={i}
              className="absolute left-1/2 top-1/2 w-[300px] overflow-hidden rounded-2xl border-4 border-white shadow-xl"
              initial={{ x: Math.cos(angle) * 420 - 150, y: Math.sin(angle) * 260 - 95, rotate: (i % 2 ? 1 : -1) * 20, opacity: 0 }}
              animate={{ x: -150, y: -95, rotate: (i - pages.length / 2) * 2, opacity: [0, 1, 1, 0] }}
              transition={{ duration: 1.6, delay: i * 0.12, ease: 'easeInOut', opacity: { times: [0, 0.2, 0.85, 1], duration: 1.9, delay: i * 0.12 } }}
            >
              <SceneSvg scene={p.scene} animated={false} className="block aspect-[16/10] w-full" />
            </motion.div>
          )
        })}
        <motion.div
          className="absolute left-1/2 top-1/2"
          initial={{ x: -110, y: -140, scale: 0, rotate: -20 }}
          animate={{ scale: [0, 1.15, 1], rotate: [-20, 6, 0] }}
          transition={{ delay: 1.5, duration: 0.8, type: 'spring' }}
        >
          <div className="h-[280px] w-[220px] rounded-r-2xl rounded-l-md bg-gradient-to-br from-[#b072f0] to-[#7a4fd0] shadow-2xl">
            <div className="grid h-full place-items-center">
              <Sticker id="star" size={110} />
            </div>
          </div>
        </motion.div>
        <Burst show count={28} />
      </div>
      <motion.div
        className="absolute bottom-[14%] text-center font-display text-5xl font-bold text-ink"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.9 }}
      >
        Du är författare! ✨
      </motion.div>
    </div>
  )
}

export { BookCover }

import { useState } from 'react'
import { SceneSvg, Sticker } from '../art/Scene'
import { BACKGROUNDS, type BgId } from '../art/backgrounds'
import { STICKERS, STICKER_MAP } from '../art/stickers'
import { BlockLook } from '../components/WordBlock'
import { Btn, Icon } from '../components/ui'
import { checkSentence, newCustomId, toExercise, type CustomExercise } from '../lib/custom'
import { tokenize, wordClass } from '../lib/words'

const field = 'w-full rounded-xl border border-[#d8dcea] bg-white px-3 py-2.5 text-base outline-none focus:border-[#2b2f4a] focus:ring-2 focus:ring-[#2b2f4a]/20'
const EXAMPLES = ['Klassen åker buss till skogen.', 'Kalle har en röd cykel.', 'Hunden springer på stranden.']
const FIGURES = STICKERS.filter((s) => s.id !== 'goal')

/** Create and manage teacher-made "build the sentence" exercises. */
export function ExerciseEditor({
  exercises,
  onSave,
  onDelete,
  where,
}: {
  exercises: CustomExercise[]
  onSave: (e: CustomExercise) => Promise<void> | void
  onDelete: (id: string) => Promise<void> | void
  /** e.g. "klass 2B" or "den här datorn" */
  where: string
}) {
  const [sentence, setSentence] = useState('')
  const [extraText, setExtraText] = useState('')
  const [bg, setBg] = useState<BgId>('meadow')
  const [stickers, setStickers] = useState<string[]>([])
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)

  const extra = extraText
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean)
  const problems = sentence.trim() ? checkSentence(sentence, extra) : []
  const draft: CustomExercise = { id: 'preview', sentence: sentence.trim(), bg, stickers, extra, createdAt: Date.now() }
  const preview = toExercise(draft)
  const ready = sentence.trim().length > 0 && problems.length === 0

  const toggleSticker = (id: string) =>
    setStickers((s) => (s.includes(id) ? s.filter((x) => x !== id) : s.length >= 3 ? s : [...s, id]))

  const save = async () => {
    if (!ready) return
    setBusy(true)
    try {
      await onSave({ ...draft, id: newCustomId(), createdAt: Date.now() })
      setSentence('')
      setExtraText('')
      setStickers([])
      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid gap-6">
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="grid content-start gap-4">
          <label className="grid gap-1.5">
            <span className="text-sm font-semibold">Mening</span>
            <input
              id="custom-sentence"
              className={`${field} font-display text-xl`}
              value={sentence}
              onChange={(e) => setSentence(e.target.value)}
              maxLength={160}
              placeholder="T.ex. Kalle har en röd cykel."
            />
            <span className="flex flex-wrap gap-2 text-sm text-ink-soft">
              Förslag:
              {EXAMPLES.map((x) => (
                <button key={x} type="button" className="rounded-full bg-[#eef1f7] px-2.5 py-0.5 hover:bg-[#e3e7f1]" onClick={() => setSentence(x)}>
                  {x}
                </button>
              ))}
            </span>
          </label>
          {problems.length > 0 && (
            <ul className="rounded-xl bg-[#fff5d6] px-4 py-2 text-sm text-[#7a5200]">
              {problems.map((p) => (
                <li key={p}>• {p}</li>
              ))}
            </ul>
          )}
          <label className="grid gap-1.5">
            <span className="text-sm font-semibold">
              Lockord <span className="font-normal text-ink-soft">(valfritt, separera med komma – ord som inte hör till meningen)</span>
            </span>
            <input id="custom-extra" className={field} value={extraText} onChange={(e) => setExtraText(e.target.value)} placeholder="t.ex. blå, springer" maxLength={90} />
          </label>
          <div>
            <span className="text-sm font-semibold">Bakgrund</span>
            <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-7">
              {BACKGROUNDS.map((b) => (
                <button
                  type="button"
                  key={b.id}
                  onClick={() => setBg(b.id)}
                  aria-pressed={bg === b.id}
                  title={b.label}
                  className={`overflow-hidden rounded-xl ${bg === b.id ? 'ring-4 ring-[#2b2f4a]' : 'ring-1 ring-black/5'}`}
                >
                  <SceneSvg scene={{ bg: b.id, actors: [] }} animated={false} className="block aspect-[16/10] w-full" title={b.label} />
                </button>
              ))}
            </div>
          </div>
          <div>
            <span className="text-sm font-semibold">
              Figurer <span className="font-normal text-ink-soft">(upp till tre)</span>
            </span>
            <div className="mt-2 flex max-h-44 flex-wrap gap-1.5 overflow-y-auto">
              {FIGURES.map((s) => (
                <button
                  type="button"
                  key={s.id}
                  onClick={() => toggleSticker(s.id)}
                  aria-pressed={stickers.includes(s.id)}
                  aria-label={s.label}
                  title={s.label}
                  className={`grid h-12 w-12 place-items-center rounded-xl ${stickers.includes(s.id) ? 'bg-[#ffe58f] ring-2 ring-[#2b2f4a]' : 'bg-[#f4f6fb] hover:bg-[#e8ecf5]'}`}
                >
                  <Sticker id={s.id} size={36} />
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid content-start gap-3 rounded-2xl bg-[#f6f7fb] p-4">
          <div className="text-sm font-semibold text-ink-soft">Så här ser eleven den</div>
          <div className="overflow-hidden rounded-2xl border-4 border-white shadow">
            <SceneSvg scene={preview.scene} animated={false} className="block aspect-[16/9] w-full" />
          </div>
          <div className="flex min-h-[52px] flex-wrap gap-1.5">
            {sentence.trim() ? (
              [...tokenize(sentence.trim()), ...extra].map((t, i) => <BlockLook key={i} text={t} cls={wordClass(t)} size="md" style={{ height: 40, fontSize: 18 }} />)
            ) : (
              <span className="text-sm text-ink-soft">Skriv en mening så visas ordblocken här.</span>
            )}
          </div>
          <div className="flex items-center gap-3">
            <Btn tone="green" onClick={() => void save()} disabled={!ready || busy}>
              <Icon name="plus" size={18} /> Spara övning
            </Btn>
            {saved && <span className="font-semibold text-[#168552]">Sparad för {where}!</span>}
          </div>
        </div>
      </div>

      <div>
        <h4 className="font-display text-lg font-bold">
          Sparade övningar <span className="font-normal text-ink-soft">({exercises.length})</span>
        </h4>
        {exercises.length === 0 ? (
          <p className="mt-1 text-ink-soft">Inga egna övningar än. De dyker upp hos eleverna som ”Från din lärare” i Bygg meningar.</p>
        ) : (
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {exercises.map((e) => (
              <li key={e.id} className="flex items-center gap-3 rounded-2xl border border-[#e6e8f0] bg-white p-2">
                <div className="w-24 shrink-0 overflow-hidden rounded-xl">
                  <SceneSvg scene={toExercise(e).scene} animated={false} className="block aspect-[16/10] w-full" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-display font-semibold">{e.sentence}</div>
                  <div className="truncate text-xs text-ink-soft">
                    {e.stickers.map((s) => STICKER_MAP[s]?.label).join(', ') || 'Inga figurer'}
                    {e.extra.length ? ` · lockord: ${e.extra.join(', ')}` : ''}
                  </div>
                </div>
                <button className="rounded-lg px-2 py-1 text-sm text-[#b3261e] hover:bg-[#fff0f0]" onClick={() => void onDelete(e.id)} aria-label={`Ta bort ${e.sentence}`}>
                  <Icon name="trash" size={18} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

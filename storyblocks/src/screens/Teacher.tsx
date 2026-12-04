import { useRef, useState } from 'react'
import { SENTENCES, SENTENCE_TYPES, TYPE_INFO } from '../data/sentences'
import { WORDS, WORD_TYPES, WORD_TYPE_INFO } from '../data/words'
import { AUTHORS } from '../data/authors'
import { Btn, Dialog, Icon, TopBar } from '../components/ui'
import { LEVELS } from '../components/SentenceBuilder'
import { go } from '../lib/router'
import { TeacherAccount } from './TeacherAccount'
import { ExerciseEditor } from './ExerciseEditor'
import { loadCustom, saveCustom } from '../lib/custom'
import { useAccount } from '../lib/account'
import { LearningLog } from './LearningLog'

/** Without a teacher login: exercises are kept on this computer for everyone who uses it. */
function LocalExercises() {
  const { me } = useAccount()
  const [list, setList] = useState(loadCustom)
  if (me?.role === 'teacher') return null
  return (
    <section className="rounded-3xl bg-white p-6 shadow-sm">
      <h2 className="font-display text-2xl font-bold">Egna övningar</h2>
      <p className="mb-4 text-ink-soft">Skriv meningar med klassens egna ord. De sparas på den här datorn och syns under ”Från din lärare” i Bygg meningar.</p>
      <ExerciseEditor
        where="den här datorn"
        exercises={list}
        onSave={(e) => {
          const next = [...list, e]
          saveCustom(next)
          setList(next)
        }}
        onDelete={(id) => {
          const next = list.filter((x) => x.id !== id)
          saveCustom(next)
          setList(next)
        }}
      />
    </section>
  )
}
import { getPlan, savePlan, type TeacherPlan } from '../lib/session'
import { useSettings } from '../lib/settings'
import { hasSwedishVoice, speechSupported } from '../lib/speech'

/**
 * Lgr22 – avsedd koppling till det centrala innehållet i svenska åk 1–3.
 * PRELIMINÄRT: formuleringarna är sammanfattningar och ska granskas
 * pedagogiskt mot Skolverkets text innan de används skarpt.
 */
const LGR22 = [
  { area: 'Läsa och skriva', item: 'Sambandet mellan ljud och bokstav', where: 'Lek med ord: Pussla ordet, Lyssna och bygg, Bokstaven som saknas' },
  { area: 'Läsa och skriva', item: 'Stor och liten bokstav, punkt, frågetecken och utropstecken', where: 'Bygg meningar: Stor bokstav & tecken, Bygg en mening' },
  { area: 'Läsa och skriva', item: 'Meningsbyggnad: ordföljd (verbet på andra plats) och att binda ihop meningar med sambandsord', where: 'Bygg meningar: Slå ihop meningar, Bygg en mening (Plötsligt…, På natten…) · Ordmagi: Vem?, Gör vad?, Hur? och Var? bygger ihop en mening' },
  { area: 'Läsa och skriva', item: 'Stavning av vanliga ord', where: 'Lek med ord: Stavning, Pussla ordet · Skriv själv' },
  { area: 'Läsa och skriva', item: 'Strategier för att skriva olika typer av texter, t.ex. berättande och beskrivande', where: 'Skapa en saga (början–mitten–slut) · Beskriv bilden' },
  { area: 'Läsa och skriva', item: 'Skapande av texter där ord och bild samspelar', where: 'Skapa en saga · Min egen bok' },
  { area: 'Läsa och skriva', item: 'Skriva med digitala verktyg', where: 'Skriv själv · Skapa en saga (Skriv själv-läge)' },
  { area: 'Berättande texter', item: 'Berättande texters uppbyggnad med inledning, händelseförlopp och avslutning', where: 'Skapa en saga: Början, Mitten, Slutet' },
  { area: 'Språkbruk', item: 'Ord och begrepp – ordförråd, sammansatta ord, rim', where: 'Lek med ord: Ord och bild, Sammansatta ord, Rim · Ordet som saknas · Ordmagi: verb, adjektiv och lägesord blir synliga i bilden' },
  { area: 'Läsa och skriva', item: 'Lässtrategier – att förstå och tolka texter', where: 'Ordmagi: uppdragen (läs instruktionen, gör det texten säger)' },
  { area: 'Tala, lyssna och samtala', item: 'Lyssna och återberätta', where: 'Uppläsning av ord, meningar och böcker' },
]

function Gate({ onOpen }: { onOpen: () => void }) {
  const [p, setP] = useState(0)
  const t = useRef<number | undefined>(undefined)
  const start = () => {
    const t0 = Date.now()
    t.current = window.setInterval(() => {
      const v = Math.min(1, (Date.now() - t0) / 2000)
      setP(v)
      if (v >= 1) {
        clearInterval(t.current)
        onOpen()
      }
    }, 30)
  }
  const stop = () => {
    clearInterval(t.current)
    setP(0)
  }
  return (
    <div className="flex flex-col items-center gap-4 pt-16 text-center">
      <Icon name="lock" size={48} className="text-ink-soft" />
      <h2 className="font-display text-3xl font-bold">Lärarsidan</h2>
      <p className="max-w-md text-lg text-ink-soft">Håll inne knappen i två sekunder för att öppna.</p>
      <button
        onPointerDown={start}
        onPointerUp={stop}
        onPointerLeave={stop}
        onKeyDown={(e) => e.key === 'Enter' && onOpen()}
        className="relative h-16 w-64 overflow-hidden rounded-2xl bg-white font-display text-xl font-semibold shadow-[0_5px_0_rgba(0,0,0,0.15)]"
      >
        <span className="absolute inset-y-0 left-0 bg-[#ffcf3f]" style={{ width: `${p * 100}%` }} />
        <span className="relative">Håll inne</span>
      </button>
    </div>
  )
}

export function Teacher() {
  const [open, setOpen] = useState(false)
  const [plan, setPlan] = useState<TeacherPlan>(getPlan)
  const [saved, setSaved] = useState(false)
  const [wipe, setWipe] = useState(false)
  const { settings, update } = useSettings()
  const set = (p: Partial<TeacherPlan>) => {
    setPlan({ ...plan, ...p })
    setSaved(false)
  }
  const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v])

  return (
    <div className="min-h-full bg-[#f6f4ef]">
      <TopBar title="För lärare" onBack={() => go('')} />
      {!open ? (
        <Gate onOpen={() => setOpen(true)} />
      ) : (
        <main className="mx-auto max-w-5xl space-y-6 px-4 pb-16 font-body">
          <TeacherAccount />
          <LocalExercises />
          <section className="rounded-3xl bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-bold">Dagens uppdrag</h2>
                <p className="text-ink-soft">Välj övningar, stödnivå och antal. Eleverna ser uppdraget som ett kort i Bygg meningar och Lek med ord.</p>
              </div>
              <label className="flex items-center gap-3 font-display text-lg font-semibold">
                <input type="checkbox" className="h-6 w-6 accent-[#34c47c]" checked={plan.active} onChange={(e) => set({ active: e.target.checked })} />
                Visa uppdraget
              </label>
            </div>

            <h3 className="mt-6 font-display text-lg font-bold">Meningsövningar</h3>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {SENTENCE_TYPES.map((t) => (
                <label key={t} className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[#e6e8f0] p-3 hover:bg-[#fafbff]">
                  <input type="checkbox" className="mt-1 h-5 w-5 accent-[#4f8df5]" checked={plan.sentenceTypes.includes(t)} onChange={() => set({ sentenceTypes: toggle(plan.sentenceTypes, t) })} />
                  <span>
                    <span className="block font-semibold">
                      {TYPE_INFO[t].title} <span className="text-sm font-normal text-ink-soft">({SENTENCES.filter((s) => s.type === t).length} st)</span>
                    </span>
                    <span className="text-sm text-ink-soft">Lgr22 (prel.): {TYPE_INFO[t].lgr.join(' · ')}</span>
                  </span>
                </label>
              ))}
            </div>

            <h3 className="mt-6 font-display text-lg font-bold">Ordövningar</h3>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {WORD_TYPES.map((t) => (
                <label key={t} className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[#e6e8f0] p-3 hover:bg-[#fafbff]">
                  <input type="checkbox" className="mt-1 h-5 w-5 accent-[#ff6f91]" checked={plan.wordTypes.includes(t)} onChange={() => set({ wordTypes: toggle(plan.wordTypes, t) })} />
                  <span>
                    <span className="block font-semibold">
                      {WORD_TYPE_INFO[t].title} <span className="text-sm font-normal text-ink-soft">({WORDS.filter((s) => s.type === t).length} st)</span>
                    </span>
                    <span className="text-sm text-ink-soft">Lgr22 (prel.): {WORD_TYPE_INFO[t].lgr.join(' · ')}</span>
                  </span>
                </label>
              ))}
            </div>

            <div className="mt-6 grid gap-6 md:grid-cols-2">
              <div>
                <h3 className="font-display text-lg font-bold">Stödnivå (start)</h3>
                <div className="mt-2 grid gap-2">
                  {LEVELS.map((l) => (
                    <label key={l.level} className="flex cursor-pointer items-center gap-3 rounded-2xl border border-[#e6e8f0] p-3">
                      <input type="radio" name="lvl" className="h-5 w-5" checked={plan.level === l.level} onChange={() => set({ level: l.level })} />
                      <span>
                        {l.icon} <b>{l.label}</b> – {l.desc}
                      </span>
                    </label>
                  ))}
                </div>
                <p className="mt-2 text-sm text-ink-soft">Eleven kan alltid välja mer eller mindre stöd mitt i en övning, utan att börja om.</p>
              </div>
              <div>
                <h3 className="font-display text-lg font-bold">Antal uppgifter</h3>
                <div className="mt-2 flex gap-3">
                  {([3, 6] as const).map((n) => (
                    <button key={n} onClick={() => set({ count: n })} className={`h-14 w-20 rounded-2xl font-display text-2xl font-bold ${plan.count === n ? 'bg-[#ffcf3f]' : 'bg-[#eef1f7]'}`}>
                      {n}
                    </button>
                  ))}
                </div>
                <h3 className="mt-6 font-display text-lg font-bold">Standard för hela klassen på den här datorn</h3>
                <label className="mt-2 flex items-center gap-3">
                  <input type="checkbox" className="h-5 w-5" checked={settings.focusMode} onChange={(e) => update({ focusMode: e.target.checked })} /> Fokusläge
                </label>
                <label className="mt-2 flex items-center gap-3">
                  <input type="checkbox" className="h-5 w-5" checked={!settings.animations} onChange={(e) => update({ animations: !e.target.checked })} /> Reducerad rörelse
                </label>
                <label className="mt-2 flex items-center gap-3">
                  <input type="checkbox" className="h-5 w-5" checked={settings.speech} onChange={(e) => update({ speech: e.target.checked })} /> Uppläsning
                </label>
              </div>
            </div>
            <div className="mt-6 flex items-center gap-3">
              <Btn
                tone="green"
                onClick={() => {
                  savePlan(plan)
                  update({ supportLevel: plan.level })
                  setSaved(true)
                }}
              >
                <Icon name="check" /> Spara uppdrag
              </Btn>
              {saved && <span className="font-semibold text-[#1f9e5f]">Sparat!</span>}
            </div>
          </section>

          <LearningLog />

          <section className="rounded-3xl bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="font-display text-2xl font-bold">Koppling till Lgr22</h2>
              <span className="rounded-full bg-[#fff0c2] px-3 py-1 text-sm font-semibold text-[#8a6a00]">Preliminär – ej pedagogiskt granskad</span>
            </div>
            <p className="mt-1 text-ink-soft">
              Avsedd koppling till centralt innehåll i svenska för årskurs 1–3. Formuleringarna är sammanfattningar och ska stämmas av mot Skolverkets kursplan innan de används i planering eller bedömning.
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-[15px]">
                <thead>
                  <tr className="border-b border-[#e6e8f0] text-ink-soft">
                    <th className="py-2 pr-4">Område</th>
                    <th className="py-2 pr-4">Centralt innehåll (sammanfattat)</th>
                    <th className="py-2">I Storyblocks</th>
                  </tr>
                </thead>
                <tbody>
                  {LGR22.map((r, i) => (
                    <tr key={i} className="border-b border-[#f0f1f6] align-top">
                      <td className="py-2 pr-4 font-semibold">{r.area}</td>
                      <td className="py-2 pr-4">{r.item}</td>
                      <td className="py-2 text-ink-soft">{r.where}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="rounded-3xl bg-white p-6 shadow-sm">
            <h2 className="font-display text-2xl font-bold">Innehåll och kvalitet</h2>
            <ul className="mt-2 list-disc space-y-1 pl-6 text-ink-soft">
              <li>
                {SENTENCES.length} meningsövningar och {WORDS.length} ordövningar med handskrivna, granskningsbara facit. Ingen generativ AI används för att skapa svar.
              </li>
              <li>Flera korrekta svar accepteras där uppgiften tillåter det. Felaktiga försök ger aldrig bestraffning – bara mjuka ledtrådar.</li>
              <li>
                Författarhemligheter: {AUTHORS.filter((a) => !a.reviewed).length} av {AUTHORS.length} kort väntar på faktagranskning före publicering. Inga citat används.
              </li>
              <li>
                Uppläsning: {speechSupported() ? (hasSwedishVoice() ? 'svensk röst hittad ✔' : 'ingen svensk röst hittad – installera en svensk röst i operativsystemet för bästa resultat') : 'stöds inte i den här webbläsaren'}.
              </li>
            </ul>
          </section>

          <section className="rounded-3xl bg-white p-6 shadow-sm">
            <h2 className="font-display text-2xl font-bold">Integritet</h2>
            <p className="mt-1 text-ink-soft">
              Utan server: ingen inloggning, allt sparas bara i webbläsaren på den här datorn. Med server: elever har bara smeknamn och figur (ingen e-post), lösenord och bildkoder lagras hashade, och du kan exportera eller radera varje elevs data.
            </p>
            <Btn tone="pink" size="sm" className="mt-3" onClick={() => setWipe(true)}>
              <Icon name="trash" size={18} /> Radera all lokal data
            </Btn>
          </section>
          <Dialog open={wipe} onClose={() => setWipe(false)} title="Radera all data?">
            <p className="mb-4">Alla böcker, inställningar och framsteg på den här datorn tas bort.</p>
            <div className="flex gap-3">
              <Btn tone="white" onClick={() => setWipe(false)}>
                Avbryt
              </Btn>
              <Btn
                tone="pink"
                onClick={() => {
                  Object.keys(localStorage)
                    .filter((k) => k.startsWith('storyblocks:'))
                    .forEach((k) => localStorage.removeItem(k))
                  window.location.hash = '#/'
                  window.location.reload()
                }}
              >
                Radera
              </Btn>
            </div>
          </Dialog>
        </main>
      )}
    </div>
  )
}

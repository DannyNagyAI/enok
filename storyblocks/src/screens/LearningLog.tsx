import { useState } from 'react'
import { Btn, Dialog, Icon } from '../components/ui'
import { LEVELS } from '../components/SentenceBuilder'
import { clearLog, entries, exportCsv, thenAndNow, weekly } from '../lib/metrics'
import { saveBlob } from '../lib/pdf'

const pct = (x: number) => `${Math.round(x * 100)} %`
const num = (x: number | null) => (x == null ? '–' : x.toFixed(1).replace('.', ','))
const levelName = (l?: number) => LEVELS.find((x) => x.level === l)?.label ?? '–'

/** Lärlogg: is the writing growing? Measured on this device – no names, no text leaves it. */
export function LearningLog() {
  const [version, setVersion] = useState(0)
  const [confirm, setConfirm] = useState(false)
  const log = entries()
  const weeks = weekly(log).slice(-8)
  const tn = thenAndNow(log)
  void version

  return (
    <section className="rounded-3xl bg-white p-6 shadow-sm" data-testid="learning-log">
      <h2 className="font-display text-2xl font-bold">Lärlogg – växer skrivandet?</h2>
      <p className="mt-1 text-ink-soft">Mäts bara på den här enheten. Inga namn sparas, och inga meningar lämnar enheten.</p>

      {log.length === 0 ? (
        <p className="mt-4 rounded-2xl bg-[#f6f8fc] p-4 text-ink-soft">Här syns utvecklingen när eleven har byggt några meningar eller löst några uppdrag i Ordmagi.</p>
      ) : (
        <>
          {tn && (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <figure className="rounded-2xl bg-[#f6f8fc] p-4">
                <figcaption className="font-display text-sm font-semibold text-ink-soft">Första meningen · {new Date(tn.first.t).toLocaleDateString('sv-SE')}</figcaption>
                <blockquote className="mt-1 font-display text-lg font-bold">”{tn.first.text}”</blockquote>
                <p className="mt-1 text-sm text-ink-soft">
                  {tn.first.words} ord · {levelName(tn.first.level)}
                </p>
              </figure>
              <figure className="rounded-2xl bg-[#e9f8ef] p-4">
                <figcaption className="font-display text-sm font-semibold text-[#11683f]">Längsta sedan dess · {new Date(tn.best.t).toLocaleDateString('sv-SE')}</figcaption>
                <blockquote className="mt-1 font-display text-lg font-bold">”{tn.best.text}”</blockquote>
                <p className="mt-1 text-sm text-ink-soft">
                  {tn.best.words} ord · {levelName(tn.best.level)}
                </p>
              </figure>
            </div>
          )}
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[420px] text-left text-[15px]">
              <caption className="sr-only">Utveckling per vecka</caption>
              <thead>
                <tr className="text-ink-soft">
                  <th className="py-2 pr-3 font-semibold">Vecka</th>
                  <th className="px-3 py-2 text-right font-semibold">Uppgifter</th>
                  <th className="px-3 py-2 text-right font-semibold">Ord per mening</th>
                  <th className="px-3 py-2 text-right font-semibold">Utan ledtråd</th>
                  <th className="py-2 pl-3 text-right font-semibold">Stödnivå</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {weeks.map((w) => (
                  <tr key={w.week} className="border-t border-[#eef0f6]">
                    <td className="py-2 pr-3 font-semibold">{w.week.replace(/^\d+-W0?/, 'v. ')}</td>
                    <td className="px-3 py-2 text-right">{w.n}</td>
                    <td className="px-3 py-2 text-right">{num(w.words)}</td>
                    <td className="px-3 py-2 text-right">{pct(w.noHint)}</td>
                    <td className="py-2 pl-3 text-right">{num(w.level)} av 4</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-sm text-ink-soft">Stödnivå: 1 = Pussel med alla ord, 4 = skriver helt själv.</p>
        </>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <Btn tone="white" size="sm" disabled={!log.length} onClick={() => saveBlob('storyblocks-larlogg.csv', new Blob([exportCsv(log)], { type: 'text/csv;charset=utf-8' }))}>
          <Icon name="download" size={18} /> Ladda ner anonymt (CSV)
        </Btn>
        {log.length > 0 && (
          <Btn tone="white" size="sm" onClick={() => setConfirm(true)}>
            Rensa loggen
          </Btn>
        )}
      </div>
      <p className="mt-2 text-sm text-ink-soft">Exporten innehåller bara siffror per uppgift och en slumpad kod för enheten – inga namn och inga meningar.</p>

      <Dialog open={confirm} onClose={() => setConfirm(false)} title="Rensa lärloggen?">
        <p className="text-lg text-ink-soft">All mätning på den här enheten försvinner. Elevens böcker och övningar påverkas inte.</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Btn tone="white" onClick={() => setConfirm(false)}>
            Nej, behåll
          </Btn>
          <Btn
            tone="pink"
            onClick={() => {
              clearLog()
              setConfirm(false)
              setVersion((v) => v + 1)
            }}
          >
            Ja, rensa
          </Btn>
        </div>
      </Dialog>
    </section>
  )
}

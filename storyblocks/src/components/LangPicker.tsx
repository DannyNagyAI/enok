import { LANGS, type Lang } from '../lib/wordworld-lang'
import { sfx } from '../lib/sound'
import { stopSpeaking } from '../lib/speech'

/** Svenska · Norsk · English – the picture stays, only the words change. */
export function LangPicker({ lang, onChange, label = 'Språk', className = '' }: { lang: Lang; onChange: (l: Lang) => void; label?: string; className?: string }) {
  return (
    <div className={`inline-flex gap-1 rounded-2xl bg-white/45 p-1 ${className}`} role="radiogroup" aria-label={label}>
      {LANGS.map((l) => (
        <button
          key={l.id}
          role="radio"
          aria-checked={lang === l.id}
          lang={l.speech}
          onClick={() => {
            if (l.id === lang) return
            sfx.tap()
            stopSpeaking()
            onChange(l.id)
          }}
          className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 font-display text-sm font-semibold leading-none ${
            lang === l.id ? 'bg-white text-ink shadow-[0_3px_0_rgba(0,0,0,0.1)]' : 'text-ink-soft hover:bg-white/60'
          }`}
        >
          <span aria-hidden className="text-base leading-none">
            {l.flag}
          </span>
          {l.label}
        </button>
      ))}
    </div>
  )
}

import { motion } from 'motion/react'
import { AUTHORS } from '../data/authors'
import { Sticker } from '../art/Scene'
import { Btn, Icon, Mascot, TopBar } from '../components/ui'
import { go } from '../lib/router'
import { sfx } from '../lib/sound'
import { speak } from '../lib/speech'
import { useSettings } from '../lib/settings'

export function AuthorSecrets({ openId }: { openId?: string }) {
  const { calm } = useSettings()
  const card = AUTHORS.find((a) => a.id === openId)

  if (card)
    return (
      <div className="min-h-full">
        <TopBar title="Författarhemlighet" onBack={() => go('hemligheter')} />
        <main className="mx-auto max-w-3xl px-4 pb-16">
          <motion.article
            initial={calm ? false : { rotateY: 90, opacity: 0 }}
            animate={{ rotateY: 0, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 160, damping: 20 }}
            className="paper-card overflow-hidden rounded-[36px]"
          >
            <div className="flex items-center gap-5 p-6" style={{ background: card.color + '2a' }}>
              <div className="grid h-32 w-32 shrink-0 place-items-center rounded-[28px] bg-white shadow">
                <Sticker id={card.sticker} size={110} />
              </div>
              <div>
                <div className="font-display text-lg text-ink-soft">
                  {card.name} · {card.years}
                </div>
                <h2 className="font-display text-4xl font-bold leading-tight" style={{ color: card.color }}>
                  {card.secret}
                </h2>
              </div>
            </div>
            <div className="space-y-3 p-6 text-[22px] leading-relaxed">
              {card.story.map((s, i) => (
                <p key={i}>{s}</p>
              ))}
            </div>
            <div className="mx-6 mb-6 rounded-3xl bg-[#fff6cf] p-5">
              <div className="mb-1 flex items-center gap-2 font-display text-xl font-bold">
                <Icon name="sparkle" className="text-[#ff9f2e]" /> Din utmaning
              </div>
              <p className="text-[22px]">{card.challenge}</p>
            </div>
            <div className="flex flex-wrap gap-3 px-6 pb-6">
              <Btn tone="blue" onClick={() => speak([...card.story, 'Din utmaning:', card.challenge].join(' '), { force: true })}>
                <Icon name="speaker" /> Lyssna
              </Btn>
              <Btn tone="purple" onClick={() => go('saga')}>
                <Icon name="book" /> Prova i sagostugan
              </Btn>
            </div>
          </motion.article>
        </main>
      </div>
    )

  return (
    <div className="min-h-full">
      <TopBar title="Författarhemligheter" onBack={() => go('')} />
      <main className="mx-auto max-w-6xl px-4 pb-16">
        <Mascot text="Riktiga författare har små hemligheter. Vill du veta dem?" size={100} />
        <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {AUTHORS.map((a, i) => (
            <motion.button
              key={a.id}
              initial={calm ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              whileHover={calm ? undefined : { y: -6, rotate: i % 2 ? 1 : -1 }}
              onClick={() => (sfx.page(), go(`hemligheter/${a.id}`))}
              className="relative overflow-hidden rounded-[30px] bg-white text-left shadow-[var(--shadow-card)]"
            >
              <div className="grid h-40 place-items-center" style={{ background: a.color + '33' }}>
                <Sticker id={a.sticker} size={120} />
              </div>
              <div className="p-5">
                <div className="font-display text-ink-soft">{a.name}<span className="sr-only">: </span></div>
                <div className="font-display text-2xl font-bold leading-tight">{a.secret}</div>
              </div>
            </motion.button>
          ))}
        </div>
      </main>
    </div>
  )
}

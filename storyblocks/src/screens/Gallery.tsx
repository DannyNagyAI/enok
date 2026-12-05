import { STICKERS } from '../art/stickers'
import { BACKGROUNDS } from '../art/backgrounds'
import { SceneSvg, Sticker } from '../art/Scene'

/** Internal art gallery (#/galleri) – handy for design review. */
export function Gallery() {
  return (
    <div className="p-6">
      <div className="grid grid-cols-8 gap-3">
        {STICKERS.map((s) => (
          <div key={s.id} className="rounded-2xl bg-white p-2 text-center">
            <Sticker id={s.id} size={110} />
            <div className="text-sm">{s.id}</div>
          </div>
        ))}
      </div>
      <div className="mt-6 grid grid-cols-4 gap-3">
        {BACKGROUNDS.map((b) => (
          <div key={b.id} className="overflow-hidden rounded-2xl bg-white">
            <SceneSvg scene={{ bg: b.id, actors: [] }} animated={false} className="block w-full" />
            <div className="p-1 text-center text-sm">{b.id}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

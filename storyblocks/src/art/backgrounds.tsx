import type { ReactNode } from 'react'

/** All backgrounds are drawn in an 800×500 coordinate system. */
export type BgId =
  | 'meadow'
  | 'jungle'
  | 'space'
  | 'moon'
  | 'sea'
  | 'beach'
  | 'forest'
  | 'stadium'
  | 'magic'
  | 'lab'
  | 'room'
  | 'snow'
  | 'night'
  | 'city'

export interface BgDef {
  id: BgId
  label: string
  /** a phrase usable in a sentence: "på ängen" */
  where: string
  render: (id: string) => ReactNode
}

function sky(id: string, top: string, bottom: string) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset="1" stopColor={bottom} />
        </linearGradient>
      </defs>
      <rect width="800" height="500" fill={`url(#${id}-sky)`} />
    </>
  )
}

function lin(id: string, name: string, a: string, b: string) {
  return (
    <linearGradient id={`${id}-${name}`} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor={a} />
      <stop offset="1" stopColor={b} />
    </linearGradient>
  )
}

const Cloud = ({ x, y, s = 1, o = 0.95 }: { x: number; y: number; s?: number; o?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>
    <ellipse cx="0" cy="0" rx="46" ry="20" fill="#fff" />
    <ellipse cx="-24" cy="-8" rx="24" ry="20" fill="#fff" />
    <ellipse cx="14" cy="-16" rx="28" ry="24" fill="#fff" />
  </g>
)

const Stars = ({ n = 40, seed = 3, h = 330 }: { n?: number; seed?: number; h?: number }) => {
  let s = seed
  const r = () => {
    s = (s * 9301 + 49297) % 233280
    return s / 233280
  }
  return (
    <g>
      {Array.from({ length: n }, (_, i) => (
        <circle key={i} cx={r() * 800} cy={r() * h} r={r() * 2.2 + 0.6} fill="#fff" opacity={0.5 + r() * 0.5} />
      ))}
    </g>
  )
}

const Bush = ({ x, y, s = 1, c = '#4fb35c' }: { x: number; y: number; s?: number; c?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx="-20" cy="0" rx="26" ry="22" fill={c} />
    <ellipse cx="14" cy="-8" rx="30" ry="28" fill={c} />
    <ellipse cx="40" cy="4" rx="22" ry="18" fill={c} />
    <ellipse cx="6" cy="-18" rx="12" ry="7" fill="#fff" opacity="0.18" />
  </g>
)

export const BACKGROUNDS: BgDef[] = [
  {
    id: 'meadow',
    label: 'Ängen',
    where: 'på ängen',
    render: (id) => (
      <>
        {sky(id, '#8fd3ff', '#dff4ff')}
        <circle cx="680" cy="90" r="46" fill="#fff3a8" opacity="0.9" />
        <Cloud x={150} y={90} />
        <Cloud x={470} y={60} s={0.8} />
        <path d="M0 300 Q200 230 420 290 Q620 340 800 270 V500 H0 Z" fill="#9be08a" />
        <path d="M0 360 Q260 300 520 360 Q680 395 800 350 V500 H0 Z" fill="#7ed06d" />
        <path d="M0 420 Q300 390 800 430 V500 H0 Z" fill="#6cc25d" />
        {[80, 230, 600, 720, 380].map((x, i) => (
          <g key={i} transform={`translate(${x} ${430 + (i % 2) * 20})`}>
            <circle r="6" fill={['#ff8fb8', '#ffd23f', '#fff', '#b072f0', '#ff8fb8'][i]} />
            <circle r="2.5" fill="#ffb03a" />
          </g>
        ))}
      </>
    ),
  },
  {
    id: 'jungle',
    label: 'Djungeln',
    where: 'i djungeln',
    render: (id) => (
      <>
        {sky(id, '#a8e6cf', '#f4ffd8')}
        <path d="M520 300 L610 120 L700 300 Z" fill="#b38b6d" />
        <path d="M585 170 L610 120 L635 170 Q620 160 610 175 Q600 160 585 170 Z" fill="#ff8a3d" />
        <path d="M0 320 Q200 260 400 310 Q600 350 800 300 V500 H0 Z" fill="#8bd17c" />
        {[60, 760].map((x, i) => (
          <g key={i}>
            <path d={`M${x} 500 Q${x + (i ? -10 : 10)} 300 ${x + (i ? -30 : 30)} 170`} stroke="#9a6a42" strokeWidth="16" fill="none" />
            <g transform={`translate(${x + (i ? -30 : 30)} 170)`}>
              {[0, 60, 120, 180, 240, 300].map((a) => (
                <ellipse key={a} cx="45" cy="0" rx="50" ry="14" fill="#3fa85a" transform={`rotate(${a})`} />
              ))}
            </g>
          </g>
        ))}
        <path d="M0 410 Q260 370 520 410 Q680 435 800 400 V500 H0 Z" fill="#6cc25d" />
        <Bush x={240} y={400} s={1.1} c="#3fa85a" />
        <Bush x={560} y={420} c="#4fb35c" />
      </>
    ),
  },
  {
    id: 'space',
    label: 'Rymden',
    where: 'i rymden',
    render: (id) => (
      <>
        {sky(id, '#1b1f4b', '#4a2e7a')}
        <Stars n={70} h={500} />
        <circle cx="130" cy="380" r="70" fill="#6a5acd" opacity="0.5" />
        <circle cx="660" cy="110" r="34" fill="#ff9ad5" opacity="0.55" />
        <ellipse cx="660" cy="110" rx="58" ry="10" fill="none" stroke="#ffd23f" strokeWidth="4" opacity="0.6" />
        <path d="M0 470 Q400 430 800 470" stroke="#9b6bf0" strokeWidth="60" opacity="0.12" fill="none" />
      </>
    ),
  },
  {
    id: 'moon',
    label: 'Månen',
    where: 'på månen',
    render: (id) => (
      <>
        {sky(id, '#151a3d', '#2e2a68')}
        <Stars n={60} seed={11} />
        <circle cx="620" cy="110" r="44" fill="#5aa9f0" />
        <path d="M590 100 Q610 80 630 96 Q650 120 640 140 Q610 130 590 100 Z" fill="#6cc25d" />
        <path d="M0 340 Q200 300 400 330 Q600 360 800 320 V500 H0 Z" fill="#cfd3e6" />
        <path d="M0 400 Q300 370 800 410 V500 H0 Z" fill="#b8bdd6" />
        {[
          [140, 380, 34],
          [460, 420, 26],
          [680, 390, 40],
          [300, 460, 18],
        ].map(([x, y, r], i) => (
          <g key={i}>
            <ellipse cx={x} cy={y} rx={r} ry={r * 0.35} fill="#9fa5c4" />
            <ellipse cx={x} cy={y + 2} rx={r * 0.8} ry={r * 0.25} fill="#8b91b3" />
          </g>
        ))}
      </>
    ),
  },
  {
    id: 'sea',
    label: 'Havet',
    where: 'i havet',
    render: (id) => (
      <>
        {sky(id, '#5ec8f2', '#1a6fb8')}
        <defs>{lin(id, 'ray', 'rgba(255,255,255,0.35)', 'rgba(255,255,255,0)')}</defs>
        {[120, 320, 560].map((x) => (
          <path key={x} d={`M${x} 0 L${x + 60} 0 L${x + 160} 420 L${x + 40} 420 Z`} fill={`url(#${id}-ray)`} />
        ))}
        {[
          [90, 380],
          [200, 300],
          [700, 340],
          [620, 200],
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={6 + (i % 3) * 3} fill="none" stroke="#bfe8ff" strokeWidth="2" opacity="0.7" />
        ))}
        <path d="M0 420 Q200 390 400 420 Q600 450 800 410 V500 H0 Z" fill="#f2d49b" />
        {[60, 140, 680, 740].map((x, i) => (
          <path key={x} d={`M${x} 440 Q${x - 20} 380 ${x} 330 Q${x + 20} 380 ${x + 4} 440`} stroke={i % 2 ? '#3fa85a' : '#2f9e6e'} strokeWidth="10" fill="none" strokeLinecap="round" />
        ))}
        <path d="M520 450 q10 -40 30 -10 q10 -30 24 0 q16 -30 20 10 Z" fill="#ff8fb8" />
      </>
    ),
  },
  {
    id: 'beach',
    label: 'Stranden',
    where: 'på stranden',
    render: (id) => (
      <>
        {sky(id, '#7fd0ff', '#e0f6ff')}
        <circle cx="120" cy="90" r="48" fill="#ffe680" />
        <Cloud x={520} y={80} s={0.9} />
        <path d="M0 260 H800 V340 H0 Z" fill="#3fb0e8" />
        <path d="M0 300 Q100 290 200 300 T400 300 T600 300 T800 300 V340 H0 Z" fill="#6fd0f5" />
        <path d="M0 330 Q400 300 800 340 V500 H0 Z" fill="#ffe3a3" />
        <path d="M0 400 Q400 380 800 410 V500 H0 Z" fill="#f7d38a" />
        <circle cx="560" cy="440" r="6" fill="#ff8fb8" />
        <path d="M200 450 l10 -6 l10 6 l-10 6 z" fill="#ffb03a" />
      </>
    ),
  },
  {
    id: 'forest',
    label: 'Skogen',
    where: 'i skogen',
    render: (id) => (
      <>
        {sky(id, '#b6e3ff', '#effae0')}
        {[40, 170, 300, 520, 650, 760].map((x, i) => (
          <g key={x} transform={`translate(${x} ${250 + (i % 2) * 20})`}>
            <rect x="-8" y="40" width="16" height="70" fill="#8a5a35" />
            <path d="M0 -80 L55 40 H-55 Z" fill={i % 2 ? '#3f9a55' : '#2f8a4a'} />
            <path d="M0 -110 L42 -10 H-42 Z" fill={i % 2 ? '#4fb35c' : '#3fa85a'} />
          </g>
        ))}
        <path d="M0 360 Q300 330 800 370 V500 H0 Z" fill="#7ec46a" />
        <path d="M0 430 Q400 400 800 440 V500 H0 Z" fill="#6cb85a" />
        <path d="M380 500 Q400 420 430 360" stroke="#d9b98a" strokeWidth="60" fill="none" opacity="0.7" />
      </>
    ),
  },
  {
    id: 'stadium',
    label: 'Fotbollsplanen',
    where: 'på fotbollsplanen',
    render: (id) => (
      <>
        {sky(id, '#8fd3ff', '#e6f6ff')}
        <path d="M0 120 Q400 70 800 120 V250 H0 Z" fill="#5a77c8" />
        {Array.from({ length: 40 }, (_, i) => (
          <circle key={i} cx={10 + i * 20} cy={160 + (i % 3) * 22} r="7" fill={['#ff5b6e', '#ffd23f', '#fff', '#34c47c'][i % 4]} opacity="0.8" />
        ))}
        <rect y="240" width="800" height="260" fill="#5fc46a" />
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <rect key={i} x={i * 100} y="240" width="50" height="260" fill="#6ad076" />
        ))}
        <path d="M400 240 V500" stroke="#fff" strokeWidth="5" opacity="0.8" />
        <ellipse cx="400" cy="370" rx="90" ry="40" fill="none" stroke="#fff" strokeWidth="5" opacity="0.8" />
      </>
    ),
  },
  {
    id: 'magic',
    label: 'Sagolandet',
    where: 'i sagolandet',
    render: (id) => (
      <>
        {sky(id, '#c9a4ff', '#ffd6ec')}
        <Stars n={20} seed={7} h={200} />
        <Cloud x={160} y={110} s={0.9} o={0.8} />
        <Cloud x={640} y={70} s={0.7} o={0.8} />
        <path d="M0 320 Q160 240 320 300 Q500 360 800 280 V500 H0 Z" fill="#a6e3b8" />
        <path d="M0 400 Q300 350 600 400 Q700 420 800 390 V500 H0 Z" fill="#8bd6a0" />
        {['#ff6f91', '#ffb03a', '#ffd23f', '#5fc46a', '#4f8df5', '#9b6bf0'].map((c, i) => (
          <path key={c} d={`M${520 + i * 9} 330 A${150 - i * 9} ${150 - i * 9} 0 0 1 ${820 - i * 9} 330`} stroke={c} strokeWidth="9" fill="none" opacity="0.55" />
        ))}
      </>
    ),
  },
  {
    id: 'lab',
    label: 'Robotverkstaden',
    where: 'i verkstaden',
    render: (id) => (
      <>
        {sky(id, '#dfe9f5', '#c4d4e8')}
        {[0, 1, 2, 3].map((i) => (
          <rect key={i} x={60 + i * 190} y="60" width="130" height="90" rx="12" fill="#a9c2e0" stroke="#fff" strokeWidth="6" />
        ))}
        <circle cx="120" cy="105" r="22" fill="#5ff2e0" opacity="0.5" />
        <rect x="0" y="330" width="800" height="170" fill="#8ea3bd" />
        <rect x="0" y="330" width="800" height="14" fill="#b8c8dc" />
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <circle key={i} cx={50 + i * 100} cy="420" r="8" fill="#7a8ea8" />
        ))}
        <g transform="translate(680 230)">
          <circle r="36" fill="none" stroke="#ffb03a" strokeWidth="14" strokeDasharray="14 10" />
          <circle r="12" fill="#ffb03a" />
        </g>
      </>
    ),
  },
  {
    id: 'room',
    label: 'Rummet',
    where: 'i rummet',
    render: (id) => (
      <>
        {sky(id, '#ffe9d6', '#ffd9c2')}
        {Array.from({ length: 10 }, (_, i) => (
          <rect key={i} x={i * 80} y="0" width="40" height="340" fill="#fff" opacity="0.25" />
        ))}
        <rect x="520" y="60" width="200" height="150" rx="14" fill="#9ad7ff" stroke="#fff" strokeWidth="12" />
        <path d="M620 60 V210 M520 135 H720" stroke="#fff" strokeWidth="8" />
        <Cloud x={590} y={110} s={0.4} />
        <rect x="0" y="340" width="800" height="160" fill="#d9a873" />
        {Array.from({ length: 8 }, (_, i) => (
          <path key={i} d={`M${i * 100} 340 V500`} stroke="#c9955f" strokeWidth="3" />
        ))}
        <ellipse cx="300" cy="440" rx="200" ry="40" fill="#ff9ab8" opacity="0.75" />
        <rect x="80" y="120" width="120" height="16" rx="4" fill="#b38b6d" />
        <rect x="90" y="84" width="14" height="36" rx="2" fill="#4f8df5" />
        <rect x="108" y="90" width="14" height="30" rx="2" fill="#ff5b6e" />
        <rect x="126" y="80" width="14" height="40" rx="2" fill="#34c47c" />
      </>
    ),
  },
  {
    id: 'snow',
    label: 'Snölandet',
    where: 'i snön',
    render: (id) => (
      <>
        {sky(id, '#a9d8ff', '#eef8ff')}
        {Array.from({ length: 40 }, (_, i) => (
          <circle key={i} cx={(i * 97) % 800} cy={(i * 53) % 330} r={2 + (i % 3)} fill="#fff" opacity="0.9" />
        ))}
        <path d="M80 330 L220 120 L360 330 Z" fill="#dfeefc" />
        <path d="M180 180 L220 120 L260 180 Q240 170 220 186 Q200 170 180 180 Z" fill="#fff" />
        <path d="M0 330 Q300 290 800 330 V500 H0 Z" fill="#ffffff" />
        <path d="M0 420 Q400 390 800 430 V500 H0 Z" fill="#e8f2fc" />
      </>
    ),
  },
  {
    id: 'night',
    label: 'Natten',
    where: 'på natten',
    render: (id) => (
      <>
        {sky(id, '#20285e', '#5a4a9a')}
        <Stars n={50} seed={5} h={280} />
        <circle cx="640" cy="100" r="44" fill="#fff1a8" />
        <circle cx="660" cy="90" r="40" fill="#2a3170" opacity="0.0" />
        <path d="M0 330 Q200 290 420 330 Q620 360 800 320 V500 H0 Z" fill="#2f6a5a" />
        <path d="M0 410 Q300 380 800 420 V500 H0 Z" fill="#285a4c" />
        {[120, 300, 520, 700].map((x, i) => (
          <circle key={x} cx={x} cy={300 + (i % 2) * 40} r="4" fill="#fff59a" opacity="0.9" />
        ))}
      </>
    ),
  },
  {
    id: 'city',
    label: 'Staden',
    where: 'i staden',
    render: (id) => (
      <>
        {sky(id, '#9ed8ff', '#e8f7ff')}
        <Cloud x={620} y={80} s={0.8} />
        {[
          [20, 140, '#ffb3c4'],
          [140, 90, '#ffd27a'],
          [260, 170, '#9ad7ff'],
          [380, 110, '#c9a4ff'],
          [500, 150, '#a6e3b8'],
          [620, 100, '#ffb3c4'],
          [700, 160, '#ffd27a'],
        ].map(([x, top, c], i) => (
          <g key={i}>
            <rect x={x as number} y={top as number} width="110" height={360 - (top as number)} rx="8" fill={c as string} />
            {Array.from({ length: 4 }, (_, r) =>
              [0, 1, 2].map((k) => (
                <rect key={`${r}-${k}`} x={(x as number) + 14 + k * 30} y={(top as number) + 20 + r * 40} width="18" height="22" rx="3" fill="#fff" opacity="0.7" />
              )),
            )}
          </g>
        ))}
        <rect y="360" width="800" height="140" fill="#9aa3b8" />
        <path d="M0 430 H800" stroke="#fff" strokeWidth="6" strokeDasharray="40 30" />
      </>
    ),
  },
]

export const BG_MAP = Object.fromEntries(BACKGROUNDS.map((b) => [b.id, b])) as Record<BgId, BgDef>

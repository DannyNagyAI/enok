import { Blush, Eye, GroundShadow, Shine, Smile, shade, type Painter } from './paint'

export type StickerCategory = 'figurer' | 'saker' | 'natur' | 'mat'

export interface StickerDef {
  id: string
  /** obestämd form utan artikel, t.ex. "dinosaurie" */
  label: string
  /** bestämd form, t.ex. "dinosaurien" */
  def: string
  /** obestämd form med artikel, t.ex. "en dinosaurie" */
  indef: string
  cat: StickerCategory
  paint: Painter
}

const S = (
  id: string,
  label: string,
  def: string,
  indef: string,
  cat: StickerCategory,
  paint: Painter,
): StickerDef => ({ id, label, def, indef, cat, paint })

/* ------------------------------------------------------------------ */
/*  FIGURER                                                            */
/* ------------------------------------------------------------------ */

const dino = S('dino', 'dinosaurie', 'dinosaurien', 'en dinosaurie', 'figurer', (p) => {
  const c = '#5fc46a'
  return (
    <>
      <GroundShadow rx={34} />
      <path d="M30 66 Q8 74 3 54 Q16 64 34 58 Z" fill={p.g(c)} />
      {[
        [30, 54],
        [40, 48],
        [51, 47],
        [61, 50],
      ].map(([x, y], i) => (
        <path key={i} d={`M${x - 5} ${y + 3} L${x} ${y - 8} L${x + 5} ${y + 3} Z`} fill={p.g('#ffb03a')} strokeLinejoin="round" />
      ))}
      <rect x="33" y="72" width="12" height="20" rx="6" fill={p.g(shade(c, -0.08))} />
      <rect x="57" y="72" width="12" height="20" rx="6" fill={p.g(shade(c, -0.08))} />
      <ellipse cx="50" cy="66" rx="27" ry="19" fill={p.g(c)} />
      <ellipse cx="53" cy="72" rx="16" ry="10" fill="#e6f6b4" opacity="0.9" />
      <path d="M62 60 Q64 42 66 32 L80 34 Q78 50 73 64 Z" fill={p.g(c)} />
      <ellipse cx="75" cy="27" rx="16" ry="13" fill={p.g(c)} />
      <Shine x={68} y={21} rx={5} ry={2.6} />
      <Shine x={38} y={56} rx={8} ry={3.5} o={0.35} />
      <Eye x={78} y={23} r={3.8} look={1} />
      <circle cx="88" cy="27" r="1" fill="#2b4a2e" />
      <Smile x={82} y={32} w={8} />
      <Blush x={72} y={31} />
    </>
  )
})

export type FoxExpression = 'idle' | 'blink' | 'happy' | 'think'

/** Saga the fox, with facial expressions (used by the mascot and as a sticker). */
export function foxPaint(expr: FoxExpression): Painter {
  return (p) => {
    const o = '#ff8a3d'
    const lid = (x: number) => <path d={`M${x - 4.5} 39.5 Q${x} 42 ${x + 4.5} 39.5`} stroke="#2b2140" strokeWidth="2.4" fill="none" strokeLinecap="round" />
    const arc = (x: number) => <path d={`M${x - 5} 41 Q${x} 33.5 ${x + 5} 41`} stroke="#2b2140" strokeWidth="2.8" fill="none" strokeLinecap="round" />
    return (
      <>
        <GroundShadow rx={30} />
        <path d="M60 84 Q96 82 92 50 Q86 68 66 70 Z" fill={p.g(o)} />
        <path d="M91 55 Q93 49 92 46 Q84 52 85 62 Z" fill="#fff6ea" />
        <ellipse cx="50" cy="72" rx="21" ry="19" fill={p.g(o)} />
        <ellipse cx="50" cy="76" rx="11" ry="12" fill={p.g('#fff4e4')} />
        <ellipse cx="41" cy="90" rx="7" ry="4.5" fill={p.g('#7a4630')} />
        <ellipse cx="59" cy="90" rx="7" ry="4.5" fill={p.g('#7a4630')} />
        <path d="M31 56 Q50 66 69 56 L66 62 Q50 70 34 62 Z" fill={p.g('#2bb3a3')} />
        <path d="M60 60 l8 12 l-7 1 z" fill={p.g('#2bb3a3')} />
        <path d="M29 30 L25 6 L46 22 Z" fill={p.g(o)} />
        <path d="M71 30 L75 6 L54 22 Z" fill={p.g(o)} />
        <path d="M31 26 L29 12 L41 22 Z" fill="#5a2e22" opacity="0.75" />
        <path d="M69 26 L71 12 L59 22 Z" fill="#5a2e22" opacity="0.75" />
        <ellipse cx="50" cy="40" rx="25" ry="21" fill={p.g(o)} />
        <path d="M26 44 Q50 72 74 44 Q62 56 50 56 Q38 56 26 44 Z" fill="#fff4e4" />
        <Shine x={40} y={27} rx={6} ry={3} />
        {expr === 'happy' ? (
          <>
            {arc(41)}
            {arc(59)}
          </>
        ) : expr === 'blink' ? (
          <>
            {lid(41)}
            {lid(59)}
          </>
        ) : expr === 'think' ? (
          <>
            <ellipse cx="41" cy="39" rx="4.4" ry="4.9" fill="#fff" />
            <ellipse cx="59" cy="39" rx="4.4" ry="4.9" fill="#fff" />
            <ellipse cx="42.5" cy="36.6" rx="2.9" ry="3.2" fill="#2b2140" />
            <ellipse cx="60.5" cy="36.6" rx="2.9" ry="3.2" fill="#2b2140" />
            <circle cx="41.6" cy="35.4" r="1.1" fill="#fff" />
            <circle cx="59.6" cy="35.4" r="1.1" fill="#fff" />
            <path d="M35 31.5 q5 -3 9 0 M56 31 q5 -2 9 1" stroke="#7a4630" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          </>
        ) : (
          <>
            <Eye x={41} y={39} r={4.4} />
            <Eye x={59} y={39} r={4.4} />
          </>
        )}
        <ellipse cx="50" cy="48" rx="3.6" ry="2.6" fill="#2b2140" />
        {expr === 'happy' ? (
          <>
            <path d="M43 51.5 Q50 61 57 51.5 Z" fill="#7a2e3a" stroke="#4a1d2a" strokeWidth="0.8" strokeLinejoin="round" />
            <path d="M46 55.5 Q50 58.5 54 55.5 Q50 54 46 55.5 Z" fill="#ff7d9c" />
          </>
        ) : expr === 'think' ? (
          <ellipse cx="53" cy="53.5" rx="2.4" ry="1.8" fill="#7a2e3a" />
        ) : (
          <Smile x={50} y={52} w={7} />
        )}
        <Blush x={34} y={48} r={expr === 'happy' ? 4.2 : 3.2} />
        <Blush x={66} y={48} r={expr === 'happy' ? 4.2 : 3.2} />
      </>
    )
  }
}

const fox = S('fox', 'räv', 'räven', 'en räv', 'figurer', foxPaint('idle'))

const cat = S('cat', 'katt', 'katten', 'en katt', 'figurer', (p) => {
  const c = '#9aa6c4'
  return (
    <>
      <GroundShadow rx={28} />
      <path d="M66 84 Q92 84 88 60 Q86 52 80 56 Q84 64 80 72 Q76 78 64 78 Z" fill={p.g(c)} />
      <ellipse cx="50" cy="72" rx="20" ry="19" fill={p.g(c)} />
      <ellipse cx="50" cy="76" rx="10" ry="11" fill="#eef1fa" />
      <ellipse cx="42" cy="90" rx="6.5" ry="4.2" fill={p.g('#eef1fa')} />
      <ellipse cx="58" cy="90" rx="6.5" ry="4.2" fill={p.g('#eef1fa')} />
      <path d="M28 34 L28 10 L46 24 Z" fill={p.g(c)} />
      <path d="M72 34 L72 10 L54 24 Z" fill={p.g(c)} />
      <path d="M31 28 L31 16 L41 24 Z" fill="#ffb3c4" />
      <path d="M69 28 L69 16 L59 24 Z" fill="#ffb3c4" />
      <ellipse cx="50" cy="40" rx="24" ry="20" fill={p.g(c)} />
      <path d="M44 22 l2 8 M50 21 v9 M56 22 l-2 8" stroke={shade(c, -0.25)} strokeWidth="2.2" strokeLinecap="round" />
      <Shine x={39} y={28} rx={6} ry={3} />
      <Eye x={41} y={40} r={4.4} />
      <Eye x={59} y={40} r={4.4} />
      <path d="M47.5 47 h5 l-2.5 3 z" fill="#ff7d9c" />
      <path d="M45 52 q2.5 3 5 0 q2.5 3 5 0" fill="none" stroke="#3a2a40" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M30 46 h-10 M30 50 l-9 3 M70 46 h10 M70 50 l9 3" stroke="#5b6283" strokeWidth="1.2" strokeLinecap="round" />
      <Blush x={35} y={49} />
      <Blush x={65} y={49} />
    </>
  )
})

const dog = S('dog', 'hund', 'hunden', 'en hund', 'figurer', (p) => {
  const c = '#d9a066'
  const d = '#8a5a35'
  return (
    <>
      <GroundShadow rx={28} />
      <path d="M68 74 Q84 70 86 56" stroke={c} strokeWidth="7" strokeLinecap="round" fill="none" />
      <ellipse cx="50" cy="72" rx="21" ry="19" fill={p.g(c)} />
      <ellipse cx="50" cy="76" rx="11" ry="11" fill="#fbe7cf" />
      <ellipse cx="42" cy="90" rx="7" ry="4.4" fill={p.g('#fbe7cf')} />
      <ellipse cx="58" cy="90" rx="7" ry="4.4" fill={p.g('#fbe7cf')} />
      <path d="M38 60 Q50 66 62 60" stroke="#e8414f" strokeWidth="5" fill="none" strokeLinecap="round" />
      <circle cx="50" cy="66" r="3.4" fill={p.g('#ffd23f')} />
      <ellipse cx="50" cy="40" rx="23" ry="21" fill={p.g(c)} />
      <ellipse cx="26" cy="42" rx="8" ry="16" fill={p.g(d)} transform="rotate(18 26 42)" />
      <ellipse cx="74" cy="42" rx="8" ry="16" fill={p.g(d)} transform="rotate(-18 74 42)" />
      <ellipse cx="58" cy="36" rx="8" ry="7" fill={d} opacity="0.35" />
      <ellipse cx="50" cy="51" rx="11" ry="8" fill="#fbe7cf" />
      <Shine x={40} y={28} rx={6} ry={3} />
      <Eye x={42} y={38} r={4.2} />
      <Eye x={58} y={38} r={4.2} />
      <ellipse cx="50" cy="47" rx="4.2" ry="3" fill="#2b2140" />
      <Smile x={50} y={52} w={8} open />
    </>
  )
})

const rabbit = S('rabbit', 'kanin', 'kaninen', 'en kanin', 'figurer', (p) => {
  const c = '#f4efe9'
  return (
    <>
      <GroundShadow rx={26} />
      <ellipse cx="40" cy="20" rx="7" ry="20" fill={p.g(c)} transform="rotate(-10 40 20)" />
      <ellipse cx="60" cy="20" rx="7" ry="20" fill={p.g(c)} transform="rotate(10 60 20)" />
      <ellipse cx="40" cy="21" rx="3.4" ry="14" fill="#ffc0cf" transform="rotate(-10 40 21)" />
      <ellipse cx="60" cy="21" rx="3.4" ry="14" fill="#ffc0cf" transform="rotate(10 60 21)" />
      <ellipse cx="50" cy="74" rx="20" ry="18" fill={p.g(c)} />
      <circle cx="70" cy="80" r="7" fill={p.g('#ffffff')} />
      <ellipse cx="42" cy="90" rx="7" ry="4.2" fill={p.g(c)} />
      <ellipse cx="58" cy="90" rx="7" ry="4.2" fill={p.g(c)} />
      <ellipse cx="50" cy="48" rx="20" ry="18" fill={p.g(c)} />
      <Eye x={43} y={46} r={4} />
      <Eye x={57} y={46} r={4} />
      <ellipse cx="50" cy="54" rx="2.6" ry="2" fill="#ff8fab" />
      <path d="M50 56 v3 M47 59 q3 2 6 0" stroke="#3a2a40" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      <rect x="47.5" y="59" width="5" height="4" rx="1" fill="#fff" stroke="#ddd" strokeWidth="0.6" />
      <Blush x={37} y={54} />
      <Blush x={63} y={54} />
    </>
  )
})

const bird = S('bird', 'fågel', 'fågeln', 'en fågel', 'figurer', (p) => {
  const c = '#5bb8f5'
  return (
    <>
      <path d="M18 54 L4 46 L8 60 Z" fill={p.g(shade(c, -0.15))} />
      <ellipse cx="48" cy="56" rx="32" ry="28" fill={p.g(c)} />
      <ellipse cx="54" cy="66" rx="18" ry="14" fill="#e6f6ff" />
      <path d="M34 56 Q22 72 44 74 Q48 62 34 56 Z" fill={p.g(shade(c, -0.12))} />
      <path d="M44 28 q4 -12 10 -4 q-2 -10 8 -6" stroke={shade(c, -0.2)} strokeWidth="3" fill="none" strokeLinecap="round" />
      <Shine x={38} y={38} rx={8} ry={4} />
      <Eye x={60} y={46} r={4.6} look={1} />
      <path d="M74 50 L90 55 L74 60 Z" fill={p.g('#ffb03a')} />
      <Blush x={66} y={58} />
      <path d="M40 84 v8 M54 84 v8" stroke="#ffb03a" strokeWidth="3" strokeLinecap="round" />
    </>
  )
})

const fish = S('fish', 'fisk', 'fisken', 'en fisk', 'figurer', (p) => {
  const c = '#ff8a5c'
  return (
    <>
      <path d="M22 50 L4 32 Q10 50 4 68 Z" fill={p.g(shade(c, -0.08))} />
      <path d="M46 26 Q56 14 66 26 Z" fill={p.g(shade(c, -0.05))} />
      <ellipse cx="52" cy="50" rx="34" ry="24" fill={p.g(c)} />
      <path d="M40 28 Q34 50 40 72" stroke="#fff" strokeWidth="5" fill="none" opacity="0.8" />
      <path d="M54 26 Q48 50 54 74" stroke="#fff" strokeWidth="4" fill="none" opacity="0.55" />
      <path d="M48 56 Q58 66 50 72 Q42 66 48 56 Z" fill={p.g(shade(c, -0.12))} />
      <Shine x={56} y={36} rx={9} ry={4} />
      <Eye x={72} y={44} r={5} look={1} />
      <Smile x={80} y={56} w={7} />
      <circle cx="94" cy="34" r="3" fill="#bfe8ff" stroke="#8fd3ff" />
      <circle cx="90" cy="22" r="2" fill="#bfe8ff" stroke="#8fd3ff" />
    </>
  )
})

const whale = S('whale', 'val', 'valen', 'en val', 'figurer', (p) => {
  const c = '#4e8fe0'
  return (
    <>
      <path d="M48 22 q-6 -12 -14 -10 M48 22 q2 -14 10 -14 M48 22 q8 -8 16 -4" stroke="#8fd3ff" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      <path d="M14 58 L0 40 Q4 56 2 70 Z" fill={p.g(c)} transform="rotate(-10 10 58)" />
      <path d="M12 62 Q14 30 52 30 Q92 30 92 62 Q92 86 54 86 Q20 86 12 62 Z" fill={p.g(c)} />
      <path d="M30 70 Q52 90 88 70 Q88 84 54 84 Q34 84 30 70 Z" fill="#d6ecff" />
      <path d="M44 74 q8 2 14 -2" stroke={shade(c, -0.2)} strokeWidth="1.5" fill="none" />
      <path d="M52 66 Q48 80 62 82 Q60 72 52 66 Z" fill={p.g(shade(c, -0.15))} />
      <Shine x={44} y={40} rx={12} ry={5} />
      <Eye x={74} y={54} r={4.4} look={1} />
      <Smile x={82} y={66} w={9} />
      <Blush x={78} y={62} />
    </>
  )
})

const frog = S('frog', 'groda', 'grodan', 'en groda', 'figurer', (p) => {
  const c = '#7ed957'
  return (
    <>
      <GroundShadow rx={32} />
      <ellipse cx="26" cy="86" rx="14" ry="6" fill={p.g(shade(c, -0.08))} />
      <ellipse cx="74" cy="86" rx="14" ry="6" fill={p.g(shade(c, -0.08))} />
      <ellipse cx="50" cy="66" rx="32" ry="24" fill={p.g(c)} />
      <ellipse cx="50" cy="74" rx="20" ry="13" fill="#f2fcd5" />
      <circle cx="34" cy="38" r="12" fill={p.g(c)} />
      <circle cx="66" cy="38" r="12" fill={p.g(c)} />
      <Eye x={34} y={37} r={6.6} />
      <Eye x={66} y={37} r={6.6} />
      <path d="M32 62 Q50 76 68 62" stroke="#2f5a25" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <Blush x={28} y={60} r={4} />
      <Blush x={72} y={60} r={4} />
      <Shine x={40} y={52} rx={8} ry={3} o={0.35} />
    </>
  )
})

const robot = S('robot', 'robot', 'roboten', 'en robot', 'figurer', (p) => {
  const c = '#a9bdd4'
  return (
    <>
      <GroundShadow rx={28} />
      <line x1="50" y1="14" x2="50" y2="4" stroke="#6b7a90" strokeWidth="3" />
      <circle cx="50" cy="5" r="5" fill={p.g('#ff5b6e')} />
      <rect x="30" y="66" width="12" height="24" rx="5" fill={p.g('#7f93ad')} />
      <rect x="58" y="66" width="12" height="24" rx="5" fill={p.g('#7f93ad')} />
      <rect x="12" y="56" width="10" height="22" rx="5" fill={p.g('#7f93ad')} transform="rotate(14 17 56)" />
      <rect x="78" y="56" width="10" height="22" rx="5" fill={p.g('#7f93ad')} transform="rotate(-14 83 56)" />
      <rect x="22" y="52" width="56" height="30" rx="10" fill={p.g(c)} />
      <circle cx="40" cy="66" r="4" fill={p.g('#ffd23f')} />
      <circle cx="52" cy="66" r="4" fill={p.g('#34c47c')} />
      <circle cx="64" cy="66" r="4" fill={p.g('#4f8df5')} />
      <rect x="20" y="12" width="60" height="42" rx="14" fill={p.g(c)} />
      <rect x="27" y="19" width="46" height="28" rx="9" fill={p.g('#1f3550', { light: 0.2 })} />
      <ellipse cx="40" cy="32" rx="4.5" ry="5.5" fill="#5ff2e0" />
      <ellipse cx="60" cy="32" rx="4.5" ry="5.5" fill="#5ff2e0" />
      <path d="M43 40 Q50 45 57 40" stroke="#5ff2e0" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <Shine x={32} y={16} rx={8} ry={2.5} o={0.6} />
    </>
  )
})

const alien = S('alien', 'utomjording', 'utomjordingen', 'en utomjording', 'figurer', (p) => {
  const c = '#8be08a'
  return (
    <>
      <GroundShadow rx={26} />
      <path d="M38 22 Q30 10 26 6 M62 22 Q70 10 74 6" stroke={shade(c, -0.15)} strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="26" cy="6" r="4.5" fill={p.g('#ff6fd0')} />
      <circle cx="74" cy="6" r="4.5" fill={p.g('#ff6fd0')} />
      <path d="M34 64 Q30 92 40 92 h20 Q70 92 66 64 Z" fill={p.g('#9b6bf0')} />
      <circle cx="50" cy="74" r="4" fill={p.g('#ffd23f')} />
      <ellipse cx="50" cy="42" rx="28" ry="24" fill={p.g(c)} />
      <Eye x={38} y={40} r={5} />
      <Eye x={50} y={30} r={4.2} />
      <Eye x={62} y={40} r={5} />
      <Smile x={50} y={52} w={10} open />
      <Shine x={38} y={26} rx={7} ry={3} />
    </>
  )
})

const astronaut = S('astronaut', 'astronaut', 'astronauten', 'en astronaut', 'figurer', (p) => {
  return (
    <>
      <GroundShadow rx={26} />
      <rect x="26" y="54" width="48" height="34" rx="14" fill={p.g('#f4f6fb')} />
      <rect x="18" y="56" width="10" height="24" rx="5" fill={p.g('#e7ebf4')} transform="rotate(14 23 56)" />
      <rect x="72" y="56" width="10" height="24" rx="5" fill={p.g('#e7ebf4')} transform="rotate(-14 77 56)" />
      <rect x="40" y="62" width="20" height="12" rx="3" fill={p.g('#4f8df5')} />
      <circle cx="45" cy="68" r="2" fill="#ff5b6e" />
      <circle cx="53" cy="68" r="2" fill="#ffd23f" />
      <rect x="31" y="84" width="14" height="10" rx="4" fill={p.g('#c7cde0')} />
      <rect x="55" y="84" width="14" height="10" rx="4" fill={p.g('#c7cde0')} />
      <circle cx="50" cy="34" r="26" fill={p.g('#f4f6fb')} />
      <ellipse cx="50" cy="36" rx="19" ry="16" fill={p.g('#2a3e7a', { light: 0.25 })} />
      <ellipse cx="50" cy="40" rx="11" ry="9" fill="#ffd9b8" />
      <circle cx="46" cy="39" r="1.8" fill="#2b2140" />
      <circle cx="54" cy="39" r="1.8" fill="#2b2140" />
      <Smile x={50} y={43} w={5} />
      <Shine x={42} y={26} rx={8} ry={4} o={0.7} />
    </>
  )
})

const unicorn = S('unicorn', 'enhörning', 'enhörningen', 'en enhörning', 'figurer', (p) => {
  const c = '#fbf6ff'
  return (
    <>
      <GroundShadow rx={32} />
      <path d="M20 58 Q4 60 6 78 Q12 66 22 68 Z" fill={p.g('#ff9ad5')} />
      <rect x="26" y="66" width="9" height="24" rx="4" fill={p.g(c)} />
      <rect x="38" y="68" width="9" height="22" rx="4" fill={p.g(c)} />
      <rect x="56" y="68" width="9" height="22" rx="4" fill={p.g(c)} />
      <rect x="66" y="66" width="9" height="24" rx="4" fill={p.g(c)} />
      <ellipse cx="50" cy="62" rx="30" ry="15" fill={p.g(c)} />
      <path d="M66 58 Q66 40 70 30 L84 34 Q80 48 78 62 Z" fill={p.g(c)} />
      <ellipse cx="80" cy="30" rx="12" ry="10" fill={p.g(c)} />
      <path d="M80 20 L86 2 L88 22 Z" fill={p.g('#ffd23f')} />
      <path d="M70 22 Q60 30 64 44 Q58 52 62 60" stroke="#ff9ad5" strokeWidth="6" fill="none" strokeLinecap="round" />
      <path d="M74 22 Q66 32 70 44" stroke="#9ad7ff" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M78 20 Q72 28 74 36" stroke="#c9a4ff" strokeWidth="4" fill="none" strokeLinecap="round" />
      <Eye x={82} y={28} r={3.4} look={1} />
      <Blush x={86} y={35} />
      <Shine x={40} y={54} rx={10} ry={3.5} o={0.6} />
    </>
  )
})

const dragon = S('dragon', 'drake', 'draken', 'en drake', 'figurer', (p) => {
  const c = '#9b6bf0'
  return (
    <>
      <GroundShadow rx={30} />
      <path d="M36 46 Q14 20 6 36 Q16 40 18 52 Z" fill={p.g('#6fd3c4')} />
      <path d="M64 46 Q86 20 94 36 Q84 40 82 52 Z" fill={p.g('#6fd3c4')} />
      <path d="M66 80 Q92 86 90 66 L96 64 L88 58 Q86 74 66 72 Z" fill={p.g(c)} />
      <ellipse cx="50" cy="70" rx="22" ry="20" fill={p.g(c)} />
      <ellipse cx="50" cy="74" rx="12" ry="13" fill="#ffe6a8" />
      <path d="M44 66 h12 M43 72 h14 M44 78 h12" stroke="#f0c46a" strokeWidth="1.5" />
      <ellipse cx="42" cy="90" rx="7" ry="4.2" fill={p.g(shade(c, -0.1))} />
      <ellipse cx="58" cy="90" rx="7" ry="4.2" fill={p.g(shade(c, -0.1))} />
      <path d="M36 22 L32 10 L42 18 Z M64 22 L68 10 L58 18 Z" fill={p.g('#ffd23f')} />
      <ellipse cx="50" cy="38" rx="22" ry="19" fill={p.g(c)} />
      <ellipse cx="50" cy="46" rx="13" ry="8" fill={p.g(shade(c, 0.25))} />
      <circle cx="45" cy="44" r="1.3" fill="#3a2a60" />
      <circle cx="55" cy="44" r="1.3" fill="#3a2a60" />
      <Eye x={41} y={34} r={4.4} />
      <Eye x={59} y={34} r={4.4} />
      <Smile x={50} y={49} w={8} />
      <Shine x={40} y={25} rx={6} ry={3} />
    </>
  )
})

function kid(hair: string, shirt: string, long: boolean): Painter {
  return (p) => (
    <>
      <GroundShadow rx={24} />
      {long && <path d="M28 34 Q24 62 32 66 L68 66 Q76 62 72 34 Z" fill={p.g(hair)} />}
      <rect x="36" y="74" width="11" height="18" rx="5" fill={p.g('#3d5a9e')} />
      <rect x="53" y="74" width="11" height="18" rx="5" fill={p.g('#3d5a9e')} />
      <ellipse cx="41" cy="92" rx="8" ry="4" fill={p.g('#ff5b6e')} />
      <ellipse cx="59" cy="92" rx="8" ry="4" fill={p.g('#ff5b6e')} />
      <rect x="22" y="56" width="9" height="20" rx="4.5" fill={p.g('#ffd2b0')} transform="rotate(18 26 56)" />
      <rect x="69" y="56" width="9" height="20" rx="4.5" fill={p.g('#ffd2b0')} transform="rotate(-18 74 56)" />
      <path d="M30 60 Q30 52 40 52 h20 Q70 52 70 60 V80 H30 Z" fill={p.g(shirt)} />
      <circle cx="50" cy="34" r="20" fill={p.g('#ffd2b0')} />
      <path
        d={long ? 'M30 32 Q30 12 50 12 Q70 12 70 32 Q62 22 50 24 Q38 22 30 32 Z' : 'M30 32 Q28 12 50 12 Q72 12 70 30 Q66 20 58 22 Q52 16 46 22 Q36 20 30 32 Z'}
        fill={p.g(hair)}
      />
      {long && <circle cx="70" cy="22" r="5" fill={p.g('#ff9ad5')} />}
      <Eye x={43} y={35} r={3.6} />
      <Eye x={57} y={35} r={3.6} />
      <Smile x={50} y={43} w={8} />
      <Blush x={37} y={42} />
      <Blush x={63} y={42} />
    </>
  )
}

const girl = S('girl', 'flicka', 'flickan', 'en flicka', 'figurer', kid('#7a4a2b', '#ffb03a', true))
const boy = S('boy', 'pojke', 'pojken', 'en pojke', 'figurer', kid('#2b2140', '#4fc3a1', false))

const mouse = S('mouse', 'mus', 'musen', 'en mus', 'figurer', (p) => {
  const c = '#b9b4c9'
  return (
    <>
      <GroundShadow rx={24} />
      <path d="M68 80 Q92 84 92 68" stroke="#ffb3c4" strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="30" cy="34" r="15" fill={p.g(c)} />
      <circle cx="70" cy="34" r="15" fill={p.g(c)} />
      <circle cx="30" cy="34" r="9" fill="#ffc6d3" />
      <circle cx="70" cy="34" r="9" fill="#ffc6d3" />
      <ellipse cx="50" cy="72" rx="20" ry="18" fill={p.g(c)} />
      <ellipse cx="50" cy="52" rx="19" ry="17" fill={p.g(c)} />
      <Eye x={43} y={50} r={3.6} />
      <Eye x={57} y={50} r={3.6} />
      <circle cx="50" cy="60" r="3" fill="#ff7d9c" />
      <path d="M40 60 h-12 M40 63 l-11 3 M60 60 h12 M60 63 l11 3" stroke="#5b6283" strokeWidth="1" />
      <Blush x={38} y={58} />
      <Blush x={62} y={58} />
    </>
  )
})

const snowman = S('snowman', 'snögubbe', 'snögubben', 'en snögubbe', 'figurer', (p) => (
  <>
    <GroundShadow rx={26} />
    <circle cx="50" cy="72" r="22" fill={p.g('#ffffff', { dark: 0.12 })} />
    <circle cx="50" cy="38" r="16" fill={p.g('#ffffff', { dark: 0.12 })} />
    <path d="M34 46 Q50 56 66 46 L66 52 Q50 60 34 52 Z" fill={p.g('#ff5b6e')} />
    <rect x="58" y="48" width="7" height="16" rx="3" fill={p.g('#ff5b6e')} />
    <rect x="36" y="14" width="28" height="8" rx="3" fill={p.g('#3a3f5c')} />
    <rect x="40" y="0" width="20" height="18" rx="3" fill={p.g('#3a3f5c')} />
    <Eye x={44} y={34} r={2.8} />
    <Eye x={56} y={34} r={2.8} />
    <path d="M50 39 L64 42 L50 43 Z" fill="#ff8a3d" />
    <circle cx="50" cy="66" r="2.4" fill="#3a3f5c" />
    <circle cx="50" cy="76" r="2.4" fill="#3a3f5c" />
    <path d="M30 62 L14 50 M70 62 L86 50" stroke="#8a5a35" strokeWidth="3" strokeLinecap="round" />
  </>
))

/* ------------------------------------------------------------------ */
/*  SAKER                                                               */
/* ------------------------------------------------------------------ */

const rocket = S('rocket', 'raket', 'raketen', 'en raket', 'saker', (p) => (
  <>
    <path d="M40 78 Q50 100 60 78 Z" fill={p.g('#ffb03a')} />
    <path d="M44 78 Q50 92 56 78 Z" fill="#fff3a8" />
    <path d="M34 60 L20 80 L36 76 Z" fill={p.g('#ff5b6e')} />
    <path d="M66 60 L80 80 L64 76 Z" fill={p.g('#ff5b6e')} />
    <path d="M50 4 Q72 22 68 62 L64 78 H36 L32 62 Q28 22 50 4 Z" fill={p.g('#f4f6fb', { dark: 0.15 })} />
    <path d="M50 4 Q62 12 66 24 H34 Q38 12 50 4 Z" fill={p.g('#ff5b6e')} />
    <circle cx="50" cy="42" r="10" fill={p.g('#5a77c8')} stroke="#c7cde0" strokeWidth="3" />
    <Shine x={46} y={39} rx={3.5} ry={2} o={0.8} />
    <path d="M44 72 V78 M50 72 V78 M56 72 V78" stroke="#c7cde0" strokeWidth="2" />
    <Shine x={40} y={30} rx={3} ry={10} rot={-6} o={0.5} />
  </>
))

const ball = S('ball', 'boll', 'bollen', 'en boll', 'saker', (p) => (
  <>
    <GroundShadow rx={26} />
    <circle cx="50" cy="52" r="34" fill={p.g('#ffffff', { dark: 0.18 })} />
    <path d="M50 40 L61 48 L57 61 H43 L39 48 Z" fill="#2b2f4a" />
    <path d="M50 40 V24 M61 48 L76 42 M57 61 L66 74 M43 61 L34 74 M39 48 L24 42" stroke="#2b2f4a" strokeWidth="2" />
    <path d="M44 20 L50 24 L56 20 Q50 18 44 20 Z M78 44 L76 42 L80 56 Q82 48 78 44 Z M20 56 L24 42 L22 44 Q18 50 20 56 Z M32 78 L34 74 L46 82 Q38 82 32 78 Z M68 78 L66 74 L54 82 Q62 82 68 78 Z" fill="#2b2f4a" />
    <Shine x={38} y={32} rx={9} ry={5} />
  </>
))

const goal = S('goal', 'mål', 'målet', 'ett mål', 'saker', (p) => (
  <>
    <GroundShadow rx={44} y={92} />
    <g stroke="#c7cde0" strokeWidth="1.2">
      {Array.from({ length: 9 }, (_, i) => (
        <line key={'v' + i} x1={14 + i * 9} y1="26" x2={14 + i * 9} y2="88" />
      ))}
      {Array.from({ length: 7 }, (_, i) => (
        <line key={'h' + i} x1="10" y1={30 + i * 9} x2="90" y2={30 + i * 9} />
      ))}
    </g>
    <path d="M8 90 V22 H92 V90" stroke={p.g('#ffffff', { dark: 0.2 })} strokeWidth="7" fill="none" strokeLinejoin="round" />
  </>
))

const trophy = S('trophy', 'pokal', 'pokalen', 'en pokal', 'saker', (p) => (
  <>
    <GroundShadow rx={22} />
    <path d="M24 22 Q8 22 12 40 Q16 52 32 52" stroke={p.g('#ffc93c')} strokeWidth="6" fill="none" />
    <path d="M76 22 Q92 22 88 40 Q84 52 68 52" stroke={p.g('#ffc93c')} strokeWidth="6" fill="none" />
    <path d="M22 12 H78 Q78 58 50 62 Q22 58 22 12 Z" fill={p.g('#ffc93c')} />
    <rect x="44" y="60" width="12" height="14" fill={p.g('#e8a91c')} />
    <rect x="30" y="74" width="40" height="16" rx="4" fill={p.g('#7a4a2b')} />
    <path d="M50 22 l4 8 9 1 -7 6 2 9 -8 -5 -8 5 2 -9 -7 -6 9 -1 z" fill="#fff6c8" />
    <Shine x={32} y={26} rx={3} ry={10} rot={-4} />
  </>
))

const book = S('book', 'bok', 'boken', 'en bok', 'saker', (p) => (
  <>
    <GroundShadow rx={32} />
    <path d="M14 26 Q32 18 50 28 V86 Q32 76 14 84 Z" fill={p.g('#fffaf0', { dark: 0.12 })} />
    <path d="M86 26 Q68 18 50 28 V86 Q68 76 86 84 Z" fill={p.g('#fffaf0', { dark: 0.12 })} />
    <path d="M10 30 V88 Q30 80 50 90 Q70 80 90 88 V30" stroke={p.g('#4f8df5')} strokeWidth="5" fill="none" strokeLinejoin="round" />
    <g stroke="#c7cde0" strokeWidth="2" strokeLinecap="round">
      <path d="M22 38 Q32 34 42 40 M22 48 Q32 44 42 50 M22 58 Q32 54 42 60" />
      <path d="M58 40 Q68 34 78 38 M58 50 Q68 44 78 48 M58 60 Q68 54 78 58" />
    </g>
  </>
))

const car = S('car', 'bil', 'bilen', 'en bil', 'saker', (p) => (
  <>
    <GroundShadow rx={40} />
    <path d="M28 46 Q34 26 52 26 Q68 26 76 46 Z" fill={p.g('#ff5b6e')} />
    <path d="M36 44 Q40 32 50 32 V44 Z M56 32 Q66 32 70 44 H56 Z" fill={p.g('#bfe8ff')} />
    <rect x="8" y="44" width="86" height="28" rx="12" fill={p.g('#ff5b6e')} />
    <circle cx="14" cy="56" r="4" fill="#fff3a8" />
    <rect x="84" y="52" width="8" height="6" rx="2" fill="#ffb03a" />
    <circle cx="28" cy="74" r="12" fill={p.g('#3a3f5c')} />
    <circle cx="28" cy="74" r="5" fill="#c7cde0" />
    <circle cx="74" cy="74" r="12" fill={p.g('#3a3f5c')} />
    <circle cx="74" cy="74" r="5" fill="#c7cde0" />
    <Shine x={40} y={50} rx={16} ry={3} rot={0} o={0.45} />
  </>
))

const boat = S('boat', 'båt', 'båten', 'en båt', 'saker', (p) => (
  <>
    <rect x="48" y="10" width="4" height="56" fill="#8a5a35" />
    <path d="M54 12 Q80 34 54 62 Z" fill={p.g('#ffffff', { dark: 0.12 })} />
    <path d="M46 20 Q26 40 46 62 Z" fill={p.g('#ffd23f')} />
    <path d="M52 8 L66 12 L52 16 Z" fill="#ff5b6e" />
    <path d="M8 66 H92 L80 88 H20 Z" fill={p.g('#4f8df5')} />
    <path d="M8 66 H92 L90 72 H10 Z" fill="#fff" opacity="0.6" />
    <circle cx="34" cy="78" r="3" fill="#fff" />
    <circle cx="50" cy="78" r="3" fill="#fff" />
    <circle cx="66" cy="78" r="3" fill="#fff" />
  </>
))

const gift = S('gift', 'paket', 'paketet', 'ett paket', 'saker', (p) => (
  <>
    <GroundShadow rx={32} />
    <rect x="16" y="40" width="68" height="50" rx="8" fill={p.g('#b072f0')} />
    <rect x="12" y="30" width="76" height="16" rx="6" fill={p.g('#c38cf8')} />
    <rect x="44" y="30" width="12" height="60" fill={p.g('#ffd23f')} />
    <path d="M50 30 Q30 10 26 22 Q24 32 50 30 Z M50 30 Q70 10 74 22 Q76 32 50 30 Z" fill={p.g('#ffd23f')} />
    <Shine x={26} y={52} rx={3} ry={8} rot={0} />
  </>
))

const wand = S('wand', 'trollstav', 'trollstaven', 'en trollstav', 'saker', (p) => (
  <>
    <rect x="22" y="40" width="8" height="58" rx="4" fill={p.g('#4a3a7a')} transform="rotate(-35 26 69)" />
    <path d="M62 6 l7 15 16 2 -12 11 3 16 -14 -8 -14 8 3 -16 -12 -11 16 -2 z" fill={p.g('#ffd23f')} />
    <Shine x={58} y={20} rx={4} ry={2} />
    <circle cx="90" cy="50" r="3" fill="#ff9ad5" />
    <circle cx="84" cy="62" r="2" fill="#9ad7ff" />
    <circle cx="94" cy="34" r="2" fill="#c9a4ff" />
  </>
))

const crown = S('crown', 'krona', 'kronan', 'en krona', 'saker', (p) => (
  <>
    <GroundShadow rx={30} y={84} />
    <path d="M14 76 L10 30 L32 50 L50 20 L68 50 L90 30 L86 76 Z" fill={p.g('#ffc93c')} strokeLinejoin="round" />
    <rect x="14" y="70" width="72" height="12" rx="4" fill={p.g('#e8a91c')} />
    <circle cx="10" cy="28" r="5" fill={p.g('#ff5b6e')} />
    <circle cx="50" cy="18" r="6" fill={p.g('#4f8df5')} />
    <circle cx="90" cy="28" r="5" fill={p.g('#34c47c')} />
    <circle cx="50" cy="58" r="5" fill={p.g('#ff5b6e')} />
    <Shine x={30} y={58} rx={3} ry={8} rot={10} />
  </>
))

const hat = S('hat', 'hatt', 'hatten', 'en hatt', 'saker', (p) => (
  <>
    <GroundShadow rx={38} y={82} />
    <ellipse cx="50" cy="74" rx="44" ry="12" fill={p.g('#3a3f5c')} />
    <path d="M24 72 V30 Q24 20 50 20 Q76 20 76 30 V72 Z" fill={p.g('#3a3f5c')} />
    <rect x="24" y="56" width="52" height="10" fill={p.g('#ff5b6e')} />
    <Shine x={34} y={34} rx={3} ry={12} rot={0} o={0.3} />
  </>
))

const house = S('house', 'hus', 'huset', 'ett hus', 'saker', (p) => (
  <>
    <GroundShadow rx={40} />
    <rect x="18" y="44" width="64" height="48" rx="4" fill={p.g('#ffe3b3')} />
    <path d="M8 48 L50 10 L92 48 Z" fill={p.g('#ff5b6e')} strokeLinejoin="round" />
    <rect x="66" y="16" width="10" height="20" fill={p.g('#c94455')} />
    <rect x="42" y="64" width="16" height="28" rx="6" fill={p.g('#8a5a35')} />
    <rect x="24" y="54" width="14" height="14" rx="3" fill={p.g('#bfe8ff')} stroke="#fff" strokeWidth="2" />
    <rect x="62" y="54" width="14" height="14" rx="3" fill={p.g('#bfe8ff')} stroke="#fff" strokeWidth="2" />
  </>
))

const castle = S('castle', 'slott', 'slottet', 'ett slott', 'saker', (p) => (
  <>
    <GroundShadow rx={44} />
    <rect x="22" y="40" width="56" height="52" fill={p.g('#e9e2ff')} />
    <rect x="6" y="30" width="20" height="62" rx="2" fill={p.g('#ddd3ff')} />
    <rect x="74" y="30" width="20" height="62" rx="2" fill={p.g('#ddd3ff')} />
    <path d="M4 32 L16 6 L28 32 Z M72 32 L84 6 L96 32 Z" fill={p.g('#9b6bf0')} />
    <path d="M38 40 L50 16 L62 40 Z" fill={p.g('#ff9ad5')} />
    <path d="M16 6 v-6 l8 3 -8 3 M84 6 v-6 l8 3 -8 3" fill="#ffd23f" stroke="#c7cde0" strokeWidth="0.6" />
    <path d="M40 92 V72 Q50 60 60 72 V92 Z" fill={p.g('#8a5a35')} />
    <rect x="12" y="48" width="8" height="12" rx="4" fill="#7a5bd0" />
    <rect x="80" y="48" width="8" height="12" rx="4" fill="#7a5bd0" />
    <rect x="46" y="46" width="8" height="12" rx="4" fill="#7a5bd0" />
  </>
))

const egg = S('egg', 'ägg', 'ägget', 'ett ägg', 'saker', (p) => (
  <>
    <GroundShadow rx={24} />
    <path d="M50 8 Q80 10 80 58 Q80 92 50 92 Q20 92 20 58 Q20 10 50 8 Z" fill={p.g('#f2ecd8', { dark: 0.15 })} />
    <circle cx="38" cy="40" r="6" fill="#9be08a" />
    <circle cx="62" cy="56" r="8" fill="#9be08a" />
    <circle cx="44" cy="74" r="5" fill="#9be08a" />
    <circle cx="64" cy="30" r="4" fill="#9be08a" />
    <Shine x={36} y={26} rx={5} ry={9} rot={20} />
  </>
))

const umbrella = S('umbrella', 'paraply', 'paraplyet', 'ett paraply', 'saker', (p) => (
  <>
    <path d="M50 46 V84 Q50 92 42 92 Q36 92 36 86" stroke="#3a3f5c" strokeWidth="4" fill="none" strokeLinecap="round" />
    <path d="M6 48 Q8 10 50 8 Q92 10 94 48 Q86 40 78 48 Q70 40 64 48 Q56 40 50 48 Q44 40 36 48 Q30 40 22 48 Q14 40 6 48 Z" fill={p.g('#ff6f91')} />
    <path d="M50 8 Q36 24 36 48 M50 8 Q64 24 64 48" stroke="#e04870" strokeWidth="1.5" fill="none" />
    <Shine x={28} y={24} rx={9} ry={4} />
  </>
))

/* ------------------------------------------------------------------ */
/*  NATUR / RYMD                                                        */
/* ------------------------------------------------------------------ */

const moon = S('moon', 'måne', 'månen', 'en måne', 'natur', (p) => (
  <>
    <circle cx="50" cy="50" r="40" fill={p.g('#fff1a8', { dark: 0.12 })} />
    <circle cx="34" cy="34" r="7" fill="#f2db7a" opacity="0.7" />
    <circle cx="68" cy="66" r="9" fill="#f2db7a" opacity="0.7" />
    <circle cx="70" cy="34" r="4" fill="#f2db7a" opacity="0.7" />
    <path d="M38 52 q4 -4 8 0 M56 52 q4 -4 8 0" stroke="#6a5a30" strokeWidth="2.2" fill="none" strokeLinecap="round" />
    <Smile x={51} y={62} w={9} />
    <Blush x={36} y={60} r={4} />
    <Blush x={66} y={60} r={4} />
  </>
))

const star = S('star', 'stjärna', 'stjärnan', 'en stjärna', 'natur', (p) => (
  <>
    <path d="M50 4 L62 34 L94 36 L69 56 L78 88 L50 70 L22 88 L31 56 L6 36 L38 34 Z" fill={p.g('#ffd23f')} strokeLinejoin="round" />
    <Eye x={42} y={46} r={3.6} />
    <Eye x={58} y={46} r={3.6} />
    <Smile x={50} y={56} w={7} />
    <Shine x={40} y={30} rx={4} ry={2} />
  </>
))

const planet = S('planet', 'planet', 'planeten', 'en planet', 'natur', (p) => (
  <>
    <ellipse cx="50" cy="52" rx="46" ry="12" fill="none" stroke={p.g('#ffb03a')} strokeWidth="5" transform="rotate(-16 50 52)" />
    <circle cx="50" cy="50" r="28" fill={p.g('#b072f0')} />
    <path d="M26 44 Q50 38 74 44 M24 56 Q50 50 76 58" stroke="#d6b0ff" strokeWidth="3" fill="none" opacity="0.7" />
    <path d="M6 64 Q50 46 94 38" stroke={p.g('#ffb03a')} strokeWidth="5" fill="none" transform="rotate(0)" />
    <Shine x={40} y={36} rx={8} ry={4} />
  </>
))

const sun = S('sun', 'sol', 'solen', 'en sol', 'natur', (p) => (
  <>
    {Array.from({ length: 12 }, (_, i) => (
      <rect key={i} x="47" y="0" width="6" height="16" rx="3" fill="#ffc93c" transform={`rotate(${i * 30} 50 50)`} />
    ))}
    <circle cx="50" cy="50" r="30" fill={p.g('#ffd23f')} />
    <Eye x={41} y={46} r={3.6} />
    <Eye x={59} y={46} r={3.6} />
    <Smile x={50} y={57} w={10} />
    <Blush x={34} y={56} r={4} />
    <Blush x={66} y={56} r={4} />
  </>
))

const cloud = S('cloud', 'moln', 'molnet', 'ett moln', 'natur', (p) => (
  <>
    <g fill={p.g('#ffffff', { dark: 0.14 })}>
      <ellipse cx="50" cy="64" rx="42" ry="18" />
      <circle cx="32" cy="54" r="18" />
      <circle cx="56" cy="44" r="24" />
      <circle cx="76" cy="58" r="15" />
    </g>
    <Shine x={40} y={36} rx={10} ry={4} o={0.8} />
  </>
))

const rainbow = S('rainbow', 'regnbåge', 'regnbågen', 'en regnbåge', 'natur', (p) => (
  <>
    {['#ff6f91', '#ffb03a', '#ffd23f', '#5fc46a', '#4f8df5', '#9b6bf0'].map((c, i) => (
      <path key={c} d={`M${8 + i * 5} 80 A${42 - i * 5} ${42 - i * 5} 0 0 1 ${92 - i * 5} 80`} stroke={c} strokeWidth="5.4" fill="none" />
    ))}
    <ellipse cx="14" cy="80" rx="12" ry="8" fill={p.g('#ffffff', { dark: 0.12 })} />
    <ellipse cx="86" cy="80" rx="12" ry="8" fill={p.g('#ffffff', { dark: 0.12 })} />
  </>
))

const tree = S('tree', 'träd', 'trädet', 'ett träd', 'natur', (p) => (
  <>
    <GroundShadow rx={28} />
    <path d="M44 94 L46 56 H54 L56 94 Z" fill={p.g('#9a6a42')} />
    <circle cx="50" cy="40" r="26" fill={p.g('#5fc46a')} />
    <circle cx="30" cy="54" r="16" fill={p.g('#4fb35c')} />
    <circle cx="70" cy="54" r="16" fill={p.g('#4fb35c')} />
    <circle cx="40" cy="30" r="3.5" fill="#ff5b6e" />
    <circle cx="64" cy="40" r="3.5" fill="#ff5b6e" />
    <circle cx="34" cy="56" r="3.5" fill="#ff5b6e" />
    <Shine x={42} y={24} rx={8} ry={4} o={0.4} />
  </>
))

const flower = S('flower', 'blomma', 'blomman', 'en blomma', 'natur', (p) => (
  <>
    <path d="M50 54 V94" stroke="#4fb35c" strokeWidth="5" strokeLinecap="round" />
    <path d="M50 80 Q30 66 28 78 Q38 86 50 80 Z" fill={p.g('#5fc46a')} />
    {Array.from({ length: 6 }, (_, i) => (
      <ellipse key={i} cx="50" cy="20" rx="11" ry="15" fill={p.g('#ff8fb8')} transform={`rotate(${i * 60} 50 38)`} />
    ))}
    <circle cx="50" cy="38" r="10" fill={p.g('#ffd23f')} />
  </>
))

const sunflower = S('sunflower', 'solros', 'solrosen', 'en solros', 'natur', (p) => (
  <>
    <path d="M50 58 V96" stroke="#4fb35c" strokeWidth="5" strokeLinecap="round" />
    <path d="M50 84 Q70 70 74 80 Q64 90 50 84 Z" fill={p.g('#5fc46a')} />
    {Array.from({ length: 14 }, (_, i) => (
      <ellipse key={i} cx="50" cy="12" rx="6" ry="14" fill={p.g('#ffc93c')} transform={`rotate(${i * (360 / 14)} 50 36)`} />
    ))}
    <circle cx="50" cy="36" r="13" fill={p.g('#8a5a35')} />
    <Eye x={45} y={34} r={2.8} />
    <Eye x={55} y={34} r={2.8} />
    <Smile x={50} y={40} w={6} />
  </>
))

const mushroom = S('mushroom', 'svamp', 'svampen', 'en svamp', 'natur', (p) => (
  <>
    <GroundShadow rx={28} />
    <path d="M38 52 Q36 92 50 92 Q64 92 62 52 Z" fill={p.g('#fff4e4')} />
    <path d="M8 56 Q10 14 50 12 Q90 14 92 56 Q50 66 8 56 Z" fill={p.g('#ff5b6e')} />
    <circle cx="30" cy="36" r="6" fill="#fff" />
    <circle cx="54" cy="26" r="7" fill="#fff" />
    <circle cx="74" cy="42" r="5" fill="#fff" />
    <Eye x={45} y={70} r={2.8} />
    <Eye x={55} y={70} r={2.8} />
    <Smile x={50} y={77} w={5} />
  </>
))

const volcano = S('volcano', 'vulkan', 'vulkanen', 'en vulkan', 'natur', (p) => (
  <>
    <GroundShadow rx={44} />
    <path d="M4 92 L36 28 H64 L96 92 Z" fill={p.g('#9a6a42')} />
    <path d="M36 28 H64 L60 40 Q56 34 52 44 Q48 34 44 42 Q40 34 38 38 Z" fill={p.g('#ff6a3d')} />
    <circle cx="44" cy="16" r="9" fill="#c7cde0" opacity="0.9" />
    <circle cx="56" cy="10" r="7" fill="#dde2ee" opacity="0.9" />
    <circle cx="62" cy="20" r="6" fill="#c7cde0" opacity="0.8" />
  </>
))

/* ------------------------------------------------------------------ */
/*  MAT                                                                 */
/* ------------------------------------------------------------------ */

const banana = S('banana', 'banan', 'bananen', 'en banan', 'mat', (p) => (
  <>
    <GroundShadow rx={30} y={86} />
    <path d="M14 30 Q14 80 60 82 Q86 82 92 66 Q70 74 50 66 Q28 56 24 26 Z" fill={p.g('#ffd84a')} />
    <path d="M18 28 Q26 64 56 74" stroke="#f0b72a" strokeWidth="2" fill="none" />
    <path d="M14 30 L12 20 L24 22 L24 26 Z" fill={p.g('#8a6a2a')} />
    <path d="M90 66 L96 64 L92 70 Z" fill="#5a4a2a" />
    <Shine x={30} y={52} rx={3} ry={10} rot={-30} o={0.6} />
  </>
))

const apple = S('apple', 'äpple', 'äpplet', 'ett äpple', 'mat', (p) => (
  <>
    <GroundShadow rx={28} />
    <path d="M50 28 Q20 14 14 46 Q12 80 36 90 Q44 92 50 88 Q56 92 64 90 Q88 80 86 46 Q80 14 50 28 Z" fill={p.g('#ff4d5e')} />
    <path d="M50 30 Q48 18 54 8" stroke="#7a4a2b" strokeWidth="4" fill="none" strokeLinecap="round" />
    <path d="M54 16 Q70 4 78 14 Q66 24 54 16 Z" fill={p.g('#5fc46a')} />
    <Shine x={30} y={42} rx={5} ry={10} rot={20} />
  </>
))

const cake = S('cake', 'tårta', 'tårtan', 'en tårta', 'mat', (p) => (
  <>
    <GroundShadow rx={38} />
    <rect x="12" y="48" width="76" height="42" rx="10" fill={p.g('#ffc6d8')} />
    <path d="M12 56 Q12 46 22 46 H78 Q88 46 88 56 Q82 64 76 56 Q70 66 62 56 Q56 66 50 56 Q44 66 38 56 Q30 66 24 56 Q18 64 12 56 Z" fill={p.g('#fffaf0')} />
    <rect x="12" y="72" width="76" height="6" fill="#ff8fb8" />
    <rect x="47" y="22" width="6" height="24" rx="2" fill={p.g('#4f8df5')} />
    <path d="M50 8 Q58 16 50 22 Q42 16 50 8 Z" fill={p.g('#ffb03a')} />
    <circle cx="30" cy="44" r="5" fill={p.g('#ff4d5e')} />
    <circle cx="70" cy="44" r="5" fill={p.g('#ff4d5e')} />
  </>
))

const icecream = S('icecream', 'glass', 'glassen', 'en glass', 'mat', (p) => (
  <>
    <path d="M30 50 L50 96 L70 50 Z" fill={p.g('#e8b06a')} />
    <path d="M34 58 L62 76 M40 52 L66 64 M66 58 L40 80 M60 52 L36 66" stroke="#c98a4b" strokeWidth="1.5" />
    <circle cx="50" cy="38" r="20" fill={p.g('#ffb3cf')} />
    <circle cx="36" cy="48" r="10" fill={p.g('#ffb3cf')} />
    <circle cx="64" cy="48" r="10" fill={p.g('#ffb3cf')} />
    <circle cx="50" cy="14" r="6" fill={p.g('#ff4d5e')} />
    <Shine x={42} y={28} rx={6} ry={3} />
  </>
))

const strawberry = S('strawberry', 'jordgubbe', 'jordgubben', 'en jordgubbe', 'mat', (p) => (
  <>
    <GroundShadow rx={26} />
    <path d="M50 92 Q14 70 16 40 Q20 24 50 26 Q80 24 84 40 Q86 70 50 92 Z" fill={p.g('#ff4d5e')} />
    {[
      [34, 44],
      [50, 40],
      [66, 44],
      [40, 58],
      [60, 58],
      [50, 72],
      [30, 54],
      [70, 54],
    ].map(([x, y], i) => (
      <ellipse key={i} cx={x} cy={y} rx="1.6" ry="2.4" fill="#fff3a8" />
    ))}
    <path d="M30 28 L42 22 L50 10 L58 22 L70 28 L58 32 L50 28 L42 32 Z" fill={p.g('#5fc46a')} />
  </>
))

const carrot = S('carrot', 'morot', 'moroten', 'en morot', 'mat', (p) => (
  <>
    <path d="M44 22 Q36 6 30 8 M50 20 V4 M56 22 Q64 6 70 8" stroke="#4fb35c" strokeWidth="5" fill="none" strokeLinecap="round" />
    <path d="M30 26 Q50 16 70 26 L52 94 Q50 98 48 94 Z" fill={p.g('#ff8a3d')} />
    <path d="M38 40 h8 M54 52 h8 M42 64 h7 M50 78 h5" stroke="#e06a1e" strokeWidth="2" strokeLinecap="round" />
  </>
))

export const STICKERS: StickerDef[] = [
  fox,
  dino,
  cat,
  dog,
  rabbit,
  mouse,
  bird,
  fish,
  whale,
  frog,
  robot,
  alien,
  astronaut,
  unicorn,
  dragon,
  girl,
  boy,
  snowman,
  rocket,
  ball,
  goal,
  trophy,
  book,
  car,
  boat,
  gift,
  wand,
  crown,
  hat,
  house,
  castle,
  egg,
  umbrella,
  moon,
  star,
  planet,
  sun,
  cloud,
  rainbow,
  tree,
  flower,
  sunflower,
  mushroom,
  volcano,
  banana,
  apple,
  cake,
  icecream,
  strawberry,
  carrot,
]

export const STICKER_MAP: Record<string, StickerDef> = Object.fromEntries(STICKERS.map((s) => [s.id, s]))

// Tokenising + word-class lookup used for colouring blocks.
export type WordClass = 'noun' | 'verb' | 'adj' | 'small' | 'punct' | 'phrase'

const VERBS = new Set(
  `äter flyger sover springer simmar dansar sparkar sitter sjunger skiner lyser har är hoppar seglar bor heter spelar leker
  ser läser skriver ritar bygger målar landar åker kör hittar letar gömmer gömmer kramar skrattar gråter flyr sprutar
  kläcks växer trollar badar fiskar tittar tänker gillar älskar kommer går står ligger vinner springer ramlar möter
  hjälper somnar vaknar lyfter blinkar sjöng åt flög sov hoppade dansade skrev blir får vill kan ska
  svävar vinkar ryter jublar räddar piper lagar snurrar sig`
    .split(/\s+/)
    .filter(Boolean),
)

const ADJ = new Set(
  `liten lilla små glad glada glatt stor stora stort röd rött röda vit vita ledsen ledsna grönt grön gröna fin fina
  snabbt snabb långsamt länge svart svarta blå blått gul gult rosa lila modig modiga snäll snälla arg arga trött trötta
  hungrig hungriga rolig roliga konstig konstiga stark starka magisk magiska mjuk mjuka hög höga vacker vackra
  jättestor pyttelite tyst tysta högt läskig läskiga busig busiga nyfiken nyfikna glittrande lycklig lyckliga smart stolt stolta`
    .split(/\s+/)
    .filter(Boolean),
)

const SMALL = new Set(
  `en ett i på till mot efter över och den det de du jag vi han hon vad vilken vilket under med av ut in upp ner
  bakom bredvid framför hos från som men så då sedan plötsligt när där här inte också alla vem var hur nu`
    .split(/\s+/)
    .filter(Boolean),
)

export function wordClass(token: string): WordClass {
  if (/^[.!?,]$/.test(token)) return 'punct'
  const t = token.toLowerCase()
  if (t.includes(' ')) {
    const first = t.split(' ')[0]
    if (VERBS.has(first)) return 'verb'
    if (SMALL.has(first) && ['det', 'en', 'till', 'och', 'plötsligt', 'sedan', 'då'].includes(first)) return 'phrase'
    if (SMALL.has(first)) return 'small'
    return 'phrase'
  }
  if (VERBS.has(t)) return 'verb'
  if (ADJ.has(t)) return 'adj'
  if (SMALL.has(t)) return 'small'
  return 'noun'
}

/** Split a sentence into tokens; punctuation becomes its own token. Keeps "{på ängen}" groups together. */
export function tokenize(sentence: string): string[] {
  const out: string[] = []
  const re = /\{([^}]+)\}|([^\s.!?,]+)|([.!?,])/g
  let m: RegExpExecArray | null
  while ((m = re.exec(sentence))) out.push(m[1] ?? m[2] ?? m[3])
  return out
}

export function joinTokens(tokens: string[]): string {
  return tokens
    .join(' ')
    .replace(/\s+([.!?,])/g, '$1')
    .trim()
}

export function capitalize(s: string) {
  return s ? s[0].toUpperCase() + s.slice(1) : s
}

export function normalise(s: string) {
  return s
    .toLowerCase()
    .replace(/\s+([.!?,])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
}

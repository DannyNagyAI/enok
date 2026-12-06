/* Ordmagi in more than one language.
   The world is language-neutral: a state is a set of ids (subject 'cat', verb 'sover' …).
   Only the words change. The same picture can be built in Swedish, Norwegian or English,
   which shows that it is the grammar that drives the picture – not a Swedish one-off. */
import { createContext, useContext } from 'react'
import { STICKER_MAP } from '../art/stickers'
import type { BgId } from '../art/backgrounds'

export type Lang = 'sv' | 'nb' | 'en'

export const LANGS: { id: Lang; label: string; flag: string; speech: string }[] = [
  { id: 'sv', label: 'Svenska', flag: '🇸🇪', speech: 'sv-SE' },
  { id: 'nb', label: 'Norsk', flag: '🇳🇴', speech: 'nb-NO' },
  { id: 'en', label: 'English', flag: '🇬🇧', speech: 'en-GB' },
]

export const isLang = (x: unknown): x is Lang => x === 'sv' || x === 'nb' || x === 'en'
export const speechLang = (l: Lang) => LANGS.find((x) => x.id === l)!.speech

/** Neuter nouns need "det" (sv, nb). English has one article for everything. */
interface Lex {
  /** definite noun: "katten", "dragen", "cat" */
  noun: Record<string, string>
  neuter: Set<string>
  adj: Record<string, { word: string; shows: string }>
  verb: Record<string, { word: string; inf: string }>
  prep: Record<string, string>
  world: Record<BgId | string, string>
}

const NB: Lex = {
  noun: {
    cat: 'katten', dog: 'hunden', dragon: 'dragen', robot: 'roboten', dino: 'dinosauren', rabbit: 'kaninen', unicorn: 'enhjørningen',
    frog: 'frosken', mouse: 'musen', astronaut: 'astronauten', rocket: 'raketten', cake: 'kaken', egg: 'egget', gift: 'gaven',
    castle: 'slottet', tree: 'treet', house: 'huset', car: 'bilen', boat: 'båten', cloud: 'skyen', mushroom: 'soppen', whale: 'hvalen', moon: 'månen',
  },
  neuter: new Set(['egg', 'castle', 'tree', 'house']),
  adj: {
    stora: { word: 'store', shows: 'større' },
    lilla: { word: 'lille', shows: 'mindre' },
    glada: { word: 'glade', shows: 'glad' },
    arga: { word: 'sinte', shows: 'sint' },
    magiska: { word: 'magiske', shows: 'magisk' },
    röda: { word: 'røde', shows: 'rød' },
    blå: { word: 'blå', shows: 'blå' },
    gröna: { word: 'grønne', shows: 'grønn' },
    gula: { word: 'gule', shows: 'gul' },
    rosa: { word: 'rosa', shows: 'rosa' },
  },
  verb: {
    sover: { word: 'sover', inf: 'sove' },
    hoppar: { word: 'hopper', inf: 'hoppe' },
    dansar: { word: 'danser', inf: 'danse' },
    flyger: { word: 'flyr', inf: 'fly' },
    springer: { word: 'løper', inf: 'løpe' },
    snurrar: { word: 'snurrer', inf: 'snurre' },
    simmar: { word: 'svømmer', inf: 'svømme' },
    sjunger: { word: 'synger', inf: 'synge' },
  },
  prep: { på: 'på', under: 'under', över: 'over', bredvid: 'ved siden av', bakom: 'bak', framför: 'foran', i: 'i' },
  world: {
    space: 'i verdensrommet', sea: 'i havet', forest: 'i skogen', moon: 'på månen', snow: 'i snøen',
    jungle: 'i jungelen', beach: 'på stranden', city: 'i byen', magic: 'i eventyrlandet', night: 'om natten',
  },
}

const EN: Lex = {
  noun: {
    cat: 'cat', dog: 'dog', dragon: 'dragon', robot: 'robot', dino: 'dinosaur', rabbit: 'rabbit', unicorn: 'unicorn',
    frog: 'frog', mouse: 'mouse', astronaut: 'astronaut', rocket: 'rocket', cake: 'cake', egg: 'egg', gift: 'present',
    castle: 'castle', tree: 'tree', house: 'house', car: 'car', boat: 'boat', cloud: 'cloud', mushroom: 'mushroom', whale: 'whale', moon: 'moon',
  },
  neuter: new Set(),
  adj: {
    stora: { word: 'big', shows: 'bigger' },
    lilla: { word: 'little', shows: 'smaller' },
    glada: { word: 'happy', shows: 'happy' },
    arga: { word: 'angry', shows: 'angry' },
    magiska: { word: 'magic', shows: 'magic' },
    röda: { word: 'red', shows: 'red' },
    blå: { word: 'blue', shows: 'blue' },
    gröna: { word: 'green', shows: 'green' },
    gula: { word: 'yellow', shows: 'yellow' },
    rosa: { word: 'pink', shows: 'pink' },
  },
  verb: {
    sover: { word: 'sleeps', inf: 'sleep' },
    hoppar: { word: 'jumps', inf: 'jump' },
    dansar: { word: 'dances', inf: 'dance' },
    flyger: { word: 'flies', inf: 'fly' },
    springer: { word: 'runs', inf: 'run' },
    snurrar: { word: 'spins', inf: 'spin' },
    simmar: { word: 'swims', inf: 'swim' },
    sjunger: { word: 'sings', inf: 'sing' },
  },
  prep: { på: 'on', under: 'under', över: 'over', bredvid: 'next to', bakom: 'behind', framför: 'in front of', i: 'in' },
  world: {
    space: 'in space', sea: 'in the sea', forest: 'in the forest', moon: 'on the moon', snow: 'in the snow',
    jungle: 'in the jungle', beach: 'on the beach', city: 'in the city', magic: 'in fairyland', night: 'at night',
  },
}

export const LEX: Record<Exclude<Lang, 'sv'>, Lex> = { nb: NB, en: EN }

export function nounIn(id: string, lang: Lang) {
  if (lang === 'sv') return STICKER_MAP[id]?.def ?? id
  return LEX[lang].noun[id] ?? id
}

/** "the cat" in running text (English needs the article, sv/nb have it on the noun) */
export const theNoun = (id: string, lang: Lang) => (lang === 'en' ? `the ${nounIn(id, lang)}` : nounIn(id, lang))

export function isNeuter(id: string, lang: Lang) {
  if (lang === 'sv') return (STICKER_MAP[id]?.indef ?? '').startsWith('ett ')
  return LEX[lang].neuter.has(id)
}

/* ------------------------------------------------------------------ */
/*  Everything Saga and the screen say                                  */
/* ------------------------------------------------------------------ */

export interface UiText {
  tabs: { vem: string; hur: string; gor: string; var: string; varld: string; place: string }
  start: { free: string; mission: string; riddle: string }
  missionBadge: string
  riddleBadge: string
  riddleTask: string
  riddleSpeak: string
  missionSpeak: (text: string) => string
  riddlePic: string
  yourPic: string
  riddleLabel: string
  readAloud: string
  hint: string
  hintGlow: string
  hintRemove: string
  needs: string
  done: string
  notYet: string
  sentence: string
  groups: string
  tapRemove: (w: string) => string
  tapSwap: (w: string) => string
  language: string
  // explanations
  isAdj: (w: string, who: string, shows: string) => string
  adjGone: (w: string, who: string) => string
  isNoun: (who: string) => string
  isVerb: (w: string, who: string) => string
  isPrep: (w: string, who: string) => string
  nowAt: (who: string, prep: string, place: string) => string
  notAt: (who: string, place: string) => string
  isWorld: (w: string) => string
  backHome: string
  // hint questions
  qRemoveAdj: (who: string) => string
  qRemoveWorld: string
  qRemovePlace: (who: string) => string
  qSubject: string
  qAdj: string
  qVerb: (who: string) => string
  qPrep: (who: string) => string
  qPlace: (who: string) => string
  qWorld: string
}

const cap = (s: string) => s[0].toUpperCase() + s.slice(1)

export const UI: Record<Lang, UiText> = {
  sv: {
    tabs: { vem: 'Vem?', hur: 'Hur?', gor: 'Gör vad?', var: 'Var?', varld: 'Värld?', place: 'Vad?' },
    start: { free: 'Byt ett ord – och se vad som händer!', mission: 'Tryck på orden nedanför – och se vad som händer!', riddle: 'Titta på gåtan. Bygg en mening så att din bild blir likadan!' },
    missionBadge: 'Uppdrag',
    riddleBadge: 'Bildgåta',
    riddleTask: 'Gör din bild likadan!',
    riddleSpeak: 'Vad händer på bilden? Gör din bild likadan.',
    missionSpeak: (t) => `Uppdrag. ${t}`,
    riddlePic: 'Gåtan',
    yourPic: 'Din bild',
    riddleLabel: 'Gåtan: en bild som du ska beskriva med ord',
    readAloud: 'Läs upp',
    hint: 'Ledtråd',
    hintGlow: 'Titta – ordet som lyser!',
    hintRemove: 'Ordet som lyser är för mycket. Tryck på det i meningen!',
    needs: 'Det här behövs',
    done: ' klar',
    notYet: ' inte än',
    sentence: 'Din mening',
    groups: 'Ordgrupper',
    tapRemove: (w) => `${w} – tryck för att ta bort`,
    tapSwap: (w) => `${w} – byt ord`,
    language: 'Språk',
    isAdj: (w, who, shows) => `”${w}” är ett adjektiv. Det gör ${who} ${shows}!`,
    adjGone: (w, who) => `Nu är ”${w}” borta. Titta på ${who}!`,
    isNoun: (who) => `”${who}” är ett substantiv. Nu handlar meningen om ${who}!`,
    isVerb: (w, who) => `”${w}” är ett verb. Det säger vad ${who} gör.`,
    isPrep: (w, who) => `”${w}” är ett litet ord som säger var. Titta var ${who} är nu!`,
    nowAt: (who, p, pl) => `Nu är ${who} ${p} ${pl}.`,
    notAt: (who, pl) => `Nu är ${who} inte vid ${pl} längre.`,
    isWorld: (w) => `”${w}” säger var allt händer.`,
    backHome: 'Nu är vi tillbaka på ängen.',
    qRemoveAdj: (who) => `Något är för mycket. Titta på hur ${who} ser ut – tryck bort ordet som inte stämmer.`,
    qRemoveWorld: 'Titta på världen. Stämmer den? Tryck bort ordet som är för mycket.',
    qRemovePlace: (who) => `Titta var ${who} är. Tryck bort ordet som är för mycket.`,
    qSubject: 'Vem handlar det om? Titta under Vem?',
    qAdj: 'Hur ser den ut? Titta under Hur?',
    qVerb: (who) => `Vad gör ${who}? Titta under Gör vad?`,
    qPrep: (who) => `Var är ${who}? På, under, bredvid …? Titta under Var?`,
    qPlace: (who) => `Vid vad är ${who}? Titta under Var?`,
    qWorld: 'Var händer allt? Titta under Värld?',
  },
  nb: {
    tabs: { vem: 'Hvem?', hur: 'Hvordan?', gor: 'Gjør hva?', var: 'Hvor?', varld: 'Verden?', place: 'Hva?' },
    start: { free: 'Bytt et ord – og se hva som skjer!', mission: 'Trykk på ordene nedenfor – og se hva som skjer!', riddle: 'Se på gåten. Lag en setning så bildet ditt blir likt!' },
    missionBadge: 'Oppdrag',
    riddleBadge: 'Bildegåte',
    riddleTask: 'Gjør bildet ditt likt!',
    riddleSpeak: 'Hva skjer på bildet? Gjør bildet ditt likt.',
    missionSpeak: (t) => `Oppdrag. ${t}`,
    riddlePic: 'Gåten',
    yourPic: 'Ditt bilde',
    riddleLabel: 'Gåten: et bilde du skal beskrive med ord',
    readAloud: 'Les opp',
    hint: 'Hint',
    hintGlow: 'Se – ordet som lyser!',
    hintRemove: 'Ordet som lyser er for mye. Trykk på det i setningen!',
    needs: 'Dette trengs',
    done: ' ferdig',
    notYet: ' ikke ennå',
    sentence: 'Setningen din',
    groups: 'Ordgrupper',
    tapRemove: (w) => `${w} – trykk for å fjerne`,
    tapSwap: (w) => `${w} – bytt ord`,
    language: 'Språk',
    isAdj: (w, who, shows) => `«${w}» er et adjektiv. Det gjør ${who} ${shows}!`,
    adjGone: (w, who) => `Nå er «${w}» borte. Se på ${who}!`,
    isNoun: (who) => `«${who}» er et substantiv. Nå handler setningen om ${who}!`,
    isVerb: (w, who) => `«${w}» er et verb. Det forteller hva ${who} gjør.`,
    isPrep: (w, who) => `«${w}» er et lite ord som forteller hvor. Se hvor ${who} er nå!`,
    nowAt: (who, p, pl) => `Nå er ${who} ${p} ${pl}.`,
    notAt: (who, pl) => `Nå er ${who} ikke ved ${pl} lenger.`,
    isWorld: (w) => `«${w}» forteller hvor alt skjer.`,
    backHome: 'Nå er vi tilbake på enga.',
    qRemoveAdj: (who) => `Noe er for mye. Se hvordan ${who} ser ut – trykk bort ordet som ikke stemmer.`,
    qRemoveWorld: 'Se på verdenen. Stemmer den? Trykk bort ordet som er for mye.',
    qRemovePlace: (who) => `Se hvor ${who} er. Trykk bort ordet som er for mye.`,
    qSubject: 'Hvem handler det om? Se under Hvem?',
    qAdj: 'Hvordan ser den ut? Se under Hvordan?',
    qVerb: (who) => `Hva gjør ${who}? Se under Gjør hva?`,
    qPrep: (who) => `Hvor er ${who}? På, under, ved siden av …? Se under Hvor?`,
    qPlace: (who) => `Ved hva er ${who}? Se under Hvor?`,
    qWorld: 'Hvor skjer alt? Se under Verden?',
  },
  en: {
    tabs: { vem: 'Who?', hur: 'How?', gor: 'Does what?', var: 'Where?', varld: 'World?', place: 'What?' },
    start: { free: 'Change a word – and see what happens!', mission: 'Tap the words below – and see what happens!', riddle: 'Look at the riddle. Build a sentence so your picture matches!' },
    missionBadge: 'Mission',
    riddleBadge: 'Picture riddle',
    riddleTask: 'Make your picture match!',
    riddleSpeak: 'What is happening in the picture? Make your picture match.',
    missionSpeak: (t) => `Mission. ${t}`,
    riddlePic: 'Riddle',
    yourPic: 'Your picture',
    riddleLabel: 'The riddle: a picture to describe with words',
    readAloud: 'Read aloud',
    hint: 'Hint',
    hintGlow: 'Look – the glowing word!',
    hintRemove: 'The glowing word is too much. Tap it in the sentence!',
    needs: 'What is needed',
    done: ' done',
    notYet: ' not yet',
    sentence: 'Your sentence',
    groups: 'Word groups',
    tapRemove: (w) => `${w} – tap to remove`,
    tapSwap: (w) => `${w} – change word`,
    language: 'Language',
    isAdj: (w, who, shows) => `“${w}” is an adjective. It makes ${who} ${shows}!`,
    adjGone: (w, who) => `Now “${w}” is gone. Look at ${who}!`,
    isNoun: (who) => `“${who.replace(/^the /, '')}” is a noun. Now the sentence is about ${who}!`,
    isVerb: (w, who) => `“${w}” is a verb. It tells what ${who} does.`,
    isPrep: (w, who) => `“${w}” is a small word that tells where. Look where ${who} is now!`,
    nowAt: (who, p, pl) => `Now ${who} is ${p} ${pl}.`,
    notAt: (who, pl) => `Now ${who} is not at ${pl} any more.`,
    isWorld: (w) => `“${w}” tells where it all happens.`,
    backHome: 'Now we are back in the meadow.',
    qRemoveAdj: (who) => `Something is too much. Look at how ${who} looks – tap away the word that does not fit.`,
    qRemoveWorld: 'Look at the world. Does it match? Tap away the word that is too much.',
    qRemovePlace: (who) => `Look where ${who} is. Tap away the word that is too much.`,
    qSubject: 'Who is it about? Look under Who?',
    qAdj: 'What does it look like? Look under How?',
    qVerb: (who) => `What does ${who} do? Look under Does what?`,
    qPrep: (who) => `Where is ${who}? On, under, next to …? Look under Where?`,
    qPlace: (who) => `Next to what is ${who}? Look under Where?`,
    qWorld: 'Where does it all happen? Look under World?',
  },
}

export { cap }

/* ------------------------------------------------------------------ */
/*  Which language the Ordmagi on screen speaks                         */
/* ------------------------------------------------------------------ */

export const WordLangContext = createContext<Lang>('sv')
export const useWordLang = () => useContext(WordLangContext)

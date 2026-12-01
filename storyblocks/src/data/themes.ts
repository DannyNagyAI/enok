import type { BgId } from '../art/backgrounds'

export interface Theme {
  id: string
  title: string
  color: string
  icon: string
  bgs: BgId[]
  stickers: string[]
  verbs: string[]
  adjectives: string[]
  /** Guided adventure: one question per scene role */
  intro: string
}

export const SMALL_WORDS = ['och', 'en', 'ett', 'i', 'på', 'till', 'med', 'över', 'under', 'som', 'är', 'har', 'inte', 'också']
export const PUNCT = ['.', '!', '?', ',']

/** Sentence starters per part of the story */
export const STARTERS = {
  intro: ['Det var en gång', 'En dag', 'Här bor'],
  middle: ['Plötsligt', 'Sedan', 'Då'],
  end: ['Till slut', 'Nu', 'Och så'],
}

export const STORY_GUIDE = {
  intro: { title: 'Början', question: 'Vem är med i sagan? Var är de?' },
  middle: { title: 'Mitten', question: 'Vad händer? Något spännande!' },
  end: { title: 'Slutet', question: 'Hur slutar sagan?' },
}

export const THEMES: Theme[] = [
  {
    id: 'dino',
    title: 'Dinosaurier',
    color: '#5fc46a',
    icon: 'dino',
    bgs: ['jungle', 'meadow', 'forest'],
    stickers: ['dino', 'egg', 'volcano', 'tree', 'banana', 'bird', 'sun', 'cloud', 'mushroom', 'fox'],
    verbs: ['äter', 'springer', 'hoppar', 'sover', 'hittar', 'kläcks', 'ryter', 'leker'],
    adjectives: ['stor', 'liten', 'hungrig', 'glad', 'modig', 'grön'],
    intro: 'Ett ägg i djungeln börjar knaka…',
  },
  {
    id: 'space',
    title: 'Rymden',
    color: '#5a77c8',
    icon: 'rocket',
    bgs: ['space', 'moon', 'night'],
    stickers: ['rocket', 'astronaut', 'alien', 'moon', 'planet', 'star', 'robot', 'sun', 'dino'],
    verbs: ['flyger', 'landar', 'åker', 'svävar', 'hittar', 'möter', 'vinkar', 'dansar'],
    adjectives: ['snabb', 'glittrande', 'konstig', 'modig', 'liten', 'jättestor'],
    intro: 'En raket står redo att lyfta…',
  },
  {
    id: 'football',
    title: 'Fotboll',
    color: '#34c47c',
    icon: 'ball',
    bgs: ['stadium', 'meadow', 'city'],
    stickers: ['ball', 'goal', 'trophy', 'girl', 'boy', 'dog', 'sun', 'cloud', 'fox'],
    verbs: ['sparkar', 'springer', 'vinner', 'jublar', 'spelar', 'ramlar', 'skrattar', 'hoppar'],
    adjectives: ['snabb', 'glad', 'stark', 'trött', 'modig', 'stolt'],
    intro: 'Idag är det stor match…',
  },
  {
    id: 'animals',
    title: 'Djur',
    color: '#ff9f2e',
    icon: 'cat',
    bgs: ['meadow', 'forest', 'sea'],
    stickers: ['cat', 'dog', 'rabbit', 'mouse', 'frog', 'bird', 'fish', 'whale', 'carrot', 'flower'],
    verbs: ['hoppar', 'simmar', 'springer', 'sover', 'äter', 'leker', 'gömmer sig', 'sjunger'],
    adjectives: ['liten', 'mjuk', 'busig', 'nyfiken', 'snäll', 'hungrig'],
    intro: 'Djuren vaknar en solig morgon…',
  },
  {
    id: 'magic',
    title: 'Magiska världar',
    color: '#b072f0',
    icon: 'unicorn',
    bgs: ['magic', 'night', 'snow'],
    stickers: ['unicorn', 'dragon', 'castle', 'wand', 'crown', 'rainbow', 'mushroom', 'star', 'girl', 'boy'],
    verbs: ['trollar', 'flyger', 'hittar', 'dansar', 'sover', 'gömmer', 'räddar', 'sjunger'],
    adjectives: ['magisk', 'vacker', 'modig', 'liten', 'glittrande', 'busig'],
    intro: 'Bakom regnbågen finns ett hemligt land…',
  },
  {
    id: 'robots',
    title: 'Robotar',
    color: '#2bb3a3',
    icon: 'robot',
    bgs: ['lab', 'city', 'space'],
    stickers: ['robot', 'car', 'rocket', 'gift', 'boy', 'girl', 'star', 'book', 'alien'],
    verbs: ['bygger', 'piper', 'dansar', 'hjälper', 'hittar', 'kör', 'blinkar', 'lagar'],
    adjectives: ['smart', 'stark', 'snabb', 'glad', 'liten', 'konstig'],
    intro: 'I verkstaden vaknar en liten robot…',
  },
]

export const THEME_MAP = Object.fromEntries(THEMES.map((t) => [t.id, t]))

/** The three guided adventures shown first */
export const ADVENTURES = ['dino', 'space', 'magic']

/** Word Builder exercises – hand-written and reviewed. */

export type WordType = 'spell' | 'missingLetter' | 'match' | 'compound' | 'listen' | 'spelling' | 'rhyme'

export interface WordExercise {
  id: string
  type: WordType
  prompt: string
  /** target word */
  word?: string
  sticker?: string
  /** missingLetter: index of the hidden letter */
  gap?: number
  options?: string[]
  /** match: word ↔ sticker pairs */
  pairs?: { word: string; sticker: string }[]
  /** compound: parts in order */
  parts?: string[]
  /** rhyme: the given word + options as stickers */
  rhymeWith?: { word: string; sticker: string }
  rhymeOptions?: { word: string; sticker: string }[]
  /** extra distracting letters (spell/listen) */
  extraLetters?: string[]
}

export const WORD_TYPE_INFO: Record<WordType, { title: string; short: string; icon: string; color: string; lgr: string[] }> = {
  spell: { title: 'Pussla ordet', short: 'Bokstäver i rätt ordning', icon: 'cat', color: '#ff6f91', lgr: ['Sambandet mellan ljud och bokstav'] },
  missingLetter: { title: 'Bokstaven som saknas', short: 'Vilken bokstav fattas?', icon: 'ball', color: '#4f8df5', lgr: ['Språkljud och bokstäver'] },
  match: { title: 'Ord och bild', short: 'Para ihop', icon: 'fish', color: '#34c47c', lgr: ['Ord och begrepp', 'Läsa enkla ord'] },
  compound: { title: 'Sammansatta ord', short: 'Två ord blir ett', icon: 'snowman', color: '#b072f0', lgr: ['Ordbildning', 'Ord och begrepp'] },
  listen: { title: 'Lyssna och bygg', short: 'Hör ordet', icon: 'mouse', color: '#ff9f2e', lgr: ['Sambandet mellan ljud och bokstav'] },
  spelling: { title: 'Stavning', short: 'Vilket är rätt?', icon: 'star', color: '#2bb3a3', lgr: ['Stavning av vanliga ord'] },
  rhyme: { title: 'Rim', short: 'Vad låter likt?', icon: 'hat', color: '#e07b06', lgr: ['Rim och ramsor', 'Språkljud'] },
}

export const WORD_TYPES: WordType[] = ['spell', 'missingLetter', 'match', 'compound', 'listen', 'spelling', 'rhyme']

export const WORDS: WordExercise[] = [
  // Pussla ihop bokstäver
  { id: 'ws1', type: 'spell', prompt: 'Pussla ihop ordet!', word: 'katt', sticker: 'cat' },
  { id: 'ws2', type: 'spell', prompt: 'Pussla ihop ordet!', word: 'sol', sticker: 'sun' },
  { id: 'ws3', type: 'spell', prompt: 'Pussla ihop ordet!', word: 'bok', sticker: 'book' },
  { id: 'ws4', type: 'spell', prompt: 'Pussla ihop ordet!', word: 'glass', sticker: 'icecream' },

  // Bokstaven som saknas
  { id: 'wm1', type: 'missingLetter', prompt: 'Vilken bokstav saknas?', word: 'boll', gap: 1, options: ['o', 'i', 'a'], sticker: 'ball' },
  { id: 'wm2', type: 'missingLetter', prompt: 'Vilken bokstav saknas?', word: 'hus', gap: 1, options: ['u', 'y', 'o'], sticker: 'house' },
  { id: 'wm3', type: 'missingLetter', prompt: 'Vilken bokstav saknas?', word: 'fisk', gap: 1, options: ['i', 'e', 'y'], sticker: 'fish' },

  // Matcha ord med bilder
  {
    id: 'wa1',
    type: 'match',
    prompt: 'Para ihop ord och bild.',
    pairs: [
      { word: 'katt', sticker: 'cat' },
      { word: 'hund', sticker: 'dog' },
      { word: 'fisk', sticker: 'fish' },
    ],
  },
  {
    id: 'wa2',
    type: 'match',
    prompt: 'Para ihop ord och bild.',
    pairs: [
      { word: 'sol', sticker: 'sun' },
      { word: 'måne', sticker: 'moon' },
      { word: 'stjärna', sticker: 'star' },
    ],
  },
  {
    id: 'wa3',
    type: 'match',
    prompt: 'Para ihop ord och bild.',
    pairs: [
      { word: 'bil', sticker: 'car' },
      { word: 'båt', sticker: 'boat' },
      { word: 'raket', sticker: 'rocket' },
    ],
  },

  // Sammansatta ord
  { id: 'wc1', type: 'compound', prompt: 'Bygg ett nytt ord av två ord!', word: 'snögubbe', parts: ['snö', 'gubbe'], options: ['snö', 'gubbe', 'sol', 'boll'], sticker: 'snowman' },
  { id: 'wc2', type: 'compound', prompt: 'Bygg ett nytt ord av två ord!', word: 'regnbåge', parts: ['regn', 'båge'], options: ['regn', 'båge', 'hus', 'snö'], sticker: 'rainbow' },
  { id: 'wc3', type: 'compound', prompt: 'Bygg ett nytt ord av två ord!', word: 'fotboll', parts: ['fot', 'boll'], options: ['fot', 'boll', 'båt', 'regn'], sticker: 'ball' },

  // Lyssna och bygg
  { id: 'wl1', type: 'listen', prompt: 'Lyssna och bygg ordet.', word: 'mus', sticker: 'mouse', extraLetters: ['a'] },
  { id: 'wl2', type: 'listen', prompt: 'Lyssna och bygg ordet.', word: 'ägg', sticker: 'egg', extraLetters: ['e'] },
  { id: 'wl3', type: 'listen', prompt: 'Lyssna och bygg ordet.', word: 'hatt', sticker: 'hat', extraLetters: ['o'] },

  // Stavning
  { id: 'wt1', type: 'spelling', prompt: 'Vilket ord är rätt stavat?', word: 'stjärna', options: ['stjärna', 'sjärna', 'stjerna'], sticker: 'star' },
  { id: 'wt2', type: 'spelling', prompt: 'Vilket ord är rätt stavat?', word: 'tårta', options: ['torta', 'tårta', 'tårtta'], sticker: 'cake' },

  // Rim
  {
    id: 'wr1',
    type: 'rhyme',
    prompt: 'Vad rimmar på katt?',
    rhymeWith: { word: 'katt', sticker: 'cat' },
    word: 'hatt',
    rhymeOptions: [
      { word: 'hund', sticker: 'dog' },
      { word: 'hatt', sticker: 'hat' },
      { word: 'sol', sticker: 'sun' },
    ],
  },
  {
    id: 'wr2',
    type: 'rhyme',
    prompt: 'Vad rimmar på hus?',
    rhymeWith: { word: 'hus', sticker: 'house' },
    word: 'mus',
    rhymeOptions: [
      { word: 'bil', sticker: 'car' },
      { word: 'glass', sticker: 'icecream' },
      { word: 'mus', sticker: 'mouse' },
    ],
  },
]

export const VOWELS = new Set('aeiouyåäö'.split(''))

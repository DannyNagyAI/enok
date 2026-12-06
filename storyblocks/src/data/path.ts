import type { BgId } from '../art/backgrounds'

/**
 * Äventyrsstigen – a calm, predictable route through the exercises.
 * Each stone is a short round of 3 tasks; difficulty rises slowly.
 */
export interface Stone {
  id: string
  kind: 'sentences' | 'words'
  title: string
  icon: string
  ids: string[]
}

export interface World {
  id: string
  title: string
  bg: BgId
  hero: string
  stones: Stone[]
}

export const WORLDS: World[] = [
  {
    id: 'w1',
    title: 'Djungeln',
    bg: 'jungle',
    hero: 'dino',
    stones: [
      { id: 'w1s1', kind: 'sentences', title: 'Första meningarna', icon: 'dino', ids: ['b1', 'b4', 'b5'] },
      { id: 'w1s2', kind: 'words', title: 'Pussla ord', icon: 'cat', ids: ['ws1', 'ws2', 'ws3'] },
      { id: 'w1s3', kind: 'sentences', title: 'Ordet som saknas', icon: 'bird', ids: ['m1', 'm2', 'm3'] },
      { id: 'w1s4', kind: 'words', title: 'Ord och bild', icon: 'fish', ids: ['wa1', 'wa2', 'wa3'] },
      { id: 'w1s5', kind: 'sentences', title: 'Bygg mer', icon: 'dog', ids: ['b3', 'b6', 'b7'] },
      { id: 'w1s6', kind: 'sentences', title: 'Punkt och frågetecken', icon: 'star', ids: ['p1', 'p2', 'p3'] },
    ],
  },
  {
    id: 'w2',
    title: 'Rymden',
    bg: 'space',
    hero: 'rocket',
    stones: [
      { id: 'w2s1', kind: 'sentences', title: 'Ut i rymden', icon: 'rocket', ids: ['b2', 'b8', 'b10'] },
      { id: 'w2s2', kind: 'words', title: 'Bokstaven som saknas', icon: 'ball', ids: ['wm1', 'wm2', 'wm3'] },
      { id: 'w2s3', kind: 'sentences', title: 'Tokiga meningar', icon: 'frog', ids: ['s1', 's2', 's3'] },
      { id: 'w2s4', kind: 'words', title: 'Rim och stavning', icon: 'hat', ids: ['wr1', 'wr2', 'wt1'] },
      { id: 'w2s5', kind: 'sentences', title: 'Två blir en', icon: 'rabbit', ids: ['k1', 'k2', 'k3'] },
      { id: 'w2s6', kind: 'sentences', title: 'Min egen mening', icon: 'robot', ids: ['c1', 'c2', 'c3'] },
    ],
  },
  {
    id: 'w3',
    title: 'Sagolandet',
    bg: 'magic',
    hero: 'unicorn',
    stones: [
      { id: 'w3s1', kind: 'sentences', title: 'Längre meningar', icon: 'whale', ids: ['l1', 'l2', 'l3'] },
      { id: 'w3s2', kind: 'words', title: 'Sammansatta ord', icon: 'snowman', ids: ['wc1', 'wc2', 'wc3'] },
      { id: 'w3s3', kind: 'sentences', title: 'Plötsligt…', icon: 'dragon', ids: ['b9', 'b11', 'm4'] },
      { id: 'w3s4', kind: 'words', title: 'Lyssna och bygg', icon: 'mouse', ids: ['wl1', 'wl2', 'wl3'] },
      { id: 'w3s5', kind: 'sentences', title: 'Slå ihop mer', icon: 'unicorn', ids: ['k4', 'k5', 'd1'] },
      { id: 'w3s6', kind: 'sentences', title: 'Beskriv och skriv', icon: 'book', ids: ['d2', 'd3', 'w1'] },
    ],
  },
]

export const ALL_STONES = WORLDS.flatMap((w) => w.stones)

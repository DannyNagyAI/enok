import type { SceneSpec } from '../art/Scene'
import type { BgId } from '../art/backgrounds'

/**
 * Sentence exercises. All answers are hand-written and reviewed –
 * no generated answer keys. Multiple correct answers are listed where
 * the task allows it.
 *
 * Multi-word blocks are written with braces: "{på ängen}".
 */

export type SentenceType = 'build' | 'combine' | 'missing' | 'longer' | 'silly' | 'punct' | 'choose' | 'describe' | 'write'

export interface ChoiceOption {
  text: string
  sticker?: string
  bg?: BgId
  anim?: 'hop' | 'dance' | 'fly' | 'float' | 'spin' | 'wiggle'
}

export interface SentenceExercise {
  id: string
  type: SentenceType
  /** Short instruction, read aloud */
  prompt: string
  scene: SceneSpec
  /** Accepted answers. The first is the model answer. */
  answers: string[]
  /** Extra blocks (distractors or optional words) */
  extra?: string[]
  /** For missing/silly/punct: the sentence that starts on the line ("_" = empty slot) */
  start?: string
  /** Words where capitals must be kept (names) */
  names?: string[]
  /** For "choose": columns of options */
  columns?: { label: string; options: ChoiceOption[] }[]
  /** For "write": support words & sentence starter */
  support?: string[]
  starter?: string
  /** For "combine": the short sentences to merge */
  sources?: string[]
  /** A small hint for when the child gets stuck */
  hint?: string
}

export const TYPE_INFO: Record<SentenceType, { title: string; short: string; icon: string; color: string; lgr: string[] }> = {
  build: {
    title: 'Bygg en mening',
    short: 'Pussla ihop orden',
    icon: 'dino',
    color: '#4f8df5',
    lgr: ['Meningsbyggnad', 'Stor bokstav och punkt'],
  },
  combine: {
    title: 'Slå ihop meningar',
    short: 'Två blir en',
    icon: 'rabbit',
    color: '#ff8a3d',
    lgr: ['Meningsbyggnad', 'Sambandsord (och)', 'Bearbetning av text'],
  },
  missing: {
    title: 'Ordet som saknas',
    short: 'Hitta rätt ord',
    icon: 'bird',
    color: '#34c47c',
    lgr: ['Ord och begrepp', 'Läsförståelse på meningsnivå'],
  },
  longer: {
    title: 'Gör meningen längre',
    short: 'Lägg till fler ord',
    icon: 'whale',
    color: '#b072f0',
    lgr: ['Beskrivande ord', 'Meningsbyggnad'],
  },
  silly: {
    title: 'Tokiga meningar',
    short: 'Rätta det tokiga',
    icon: 'frog',
    color: '#ff9f2e',
    lgr: ['Meningsbyggnad', 'Bearbetning av text'],
  },
  punct: {
    title: 'Stor bokstav & tecken',
    short: 'Punkt, ? och !',
    icon: 'star',
    color: '#ff6f91',
    lgr: ['Stor bokstav, punkt, frågetecken och utropstecken'],
  },
  choose: {
    title: 'Min egen mening',
    short: 'Välj och skapa',
    icon: 'robot',
    color: '#2bb3a3',
    lgr: ['Kreativt skrivande', 'Meningsbyggnad'],
  },
  describe: {
    title: 'Beskriv bilden',
    short: 'Vad ser du?',
    icon: 'snowman',
    color: '#5a77c8',
    lgr: ['Beskrivande texter', 'Ord och begrepp'],
  },
  write: {
    title: 'Skriv själv',
    short: 'Med stödord',
    icon: 'book',
    color: '#e07b06',
    lgr: ['Skriva egna meningar', 'Stavning av vanliga ord'],
  },
}

export const SENTENCES: SentenceExercise[] = [
  /* ----------------------------- BUILD ----------------------------- */
  {
    id: 'b1',
    type: 'build',
    prompt: 'Bygg meningen!',
    scene: {
      bg: 'jungle',
      actors: [
        { s: 'dino', x: 330, y: 320, size: 270, anim: 'wiggle', delay: 0 },
        { s: 'banana', x: 540, y: 400, size: 120, anim: 'vanish', delay: 0.7 },
      ],
    },
    answers: ['Dinosaurien äter en banan.'],
  },
  {
    id: 'b2',
    type: 'build',
    prompt: 'Bygg meningen!',
    scene: {
      bg: 'space',
      actors: [
        { s: 'moon', x: 650, y: 110, size: 150, anim: 'wiggle', delay: 1.9 },
        { s: 'rocket', x: 200, y: 360, size: 180, rot: 30, anim: 'launch', to: [400, -230] },
      ],
    },
    answers: ['Raketen flyger till månen.', 'Raketen flyger mot månen.'],
    extra: ['mot'],
  },
  {
    id: 'b3',
    type: 'build',
    prompt: 'Bygg meningen!',
    scene: {
      bg: 'room',
      actors: [{ s: 'cat', x: 300, y: 380, size: 180, anim: 'float' }],
    },
    answers: ['Katten sover på mattan.', 'På mattan sover katten.'],
    hint: 'Vem sover? Börja med katten.',
  },
  {
    id: 'b4',
    type: 'build',
    prompt: 'Bygg meningen!',
    scene: {
      bg: 'meadow',
      actors: [
        { s: 'ball', x: 360, y: 410, size: 80, anim: 'roll', to: [260, 0] },
        { s: 'dog', x: 190, y: 370, size: 170, anim: 'swim', to: [300, 0], delay: 0.2 },
      ],
    },
    answers: ['Hunden springer efter bollen.'],
  },
  {
    id: 'b5',
    type: 'build',
    prompt: 'Bygg meningen!',
    scene: {
      bg: 'sea',
      actors: [
        { s: 'fish', x: 230, y: 240, size: 160, anim: 'swim', to: [330, -20] },
        { s: 'fish', x: 560, y: 360, size: 80, flip: true, anim: 'wiggle', delay: 0.4 },
      ],
    },
    answers: ['Fisken simmar i havet.', 'I havet simmar fisken.'],
  },
  {
    id: 'b6',
    type: 'build',
    prompt: 'Bygg meningen!',
    scene: {
      bg: 'lab',
      actors: [{ s: 'robot', x: 380, y: 330, size: 220, anim: 'dance' }],
    },
    answers: ['Roboten dansar i verkstaden.', 'I verkstaden dansar roboten.'],
  },
  {
    id: 'b7',
    type: 'build',
    prompt: 'Bygg meningen!',
    scene: {
      bg: 'stadium',
      actors: [
        { s: 'goal', x: 650, y: 360, size: 230 },
        { s: 'girl', x: 210, y: 360, size: 180, anim: 'hop' },
        { s: 'ball', x: 320, y: 420, size: 70, anim: 'fly', to: [320, -70], delay: 0.3 },
      ],
    },
    answers: ['Flickan sparkar bollen mot målet.'],
  },
  {
    id: 'b8',
    type: 'build',
    prompt: 'Bygg meningen!',
    scene: {
      bg: 'magic',
      actors: [
        { s: 'castle', x: 560, y: 340, size: 260 },
        { s: 'dragon', x: 190, y: 190, size: 150, anim: 'fly', to: [440, -50] },
      ],
    },
    answers: ['Draken flyger över slottet.', 'Över slottet flyger draken.'],
  },

  {
    id: 'b9',
    type: 'build',
    prompt: 'Bygg meningen! Den börjar med Plötsligt.',
    scene: {
      bg: 'forest',
      actors: [{ s: 'frog', x: 380, y: 380, size: 170, anim: 'hop' }],
    },
    answers: ['Plötsligt hoppar grodan.', 'Grodan hoppar plötsligt.'],
    hint: 'Efter "Plötsligt" kommer ordet som säger vad som händer.',
  },
  {
    id: 'b10',
    type: 'build',
    prompt: 'Bygg meningen!',
    scene: {
      bg: 'forest',
      actors: [{ s: 'fox', x: 400, y: 370, size: 190, anim: 'wiggle' }],
    },
    answers: ['I skogen bor en räv.', 'En räv bor i skogen.'],
    hint: 'Börja med "I skogen". Vad kommer sedan?',
  },
  {
    id: 'b11',
    type: 'build',
    prompt: 'Bygg meningen! Den börjar med På natten.',
    scene: {
      bg: 'night',
      actors: [
        { s: 'moon', x: 600, y: 140, size: 160, anim: 'grow' },
        { s: 'cat', x: 300, y: 380, size: 160, anim: 'float' },
      ],
    },
    answers: ['{På natten} sover katten.', 'Katten sover {på natten}.'],
    hint: 'Efter "På natten" kommer ordet som säger vad katten gör.',
  },

  /* ----------------------------- COMBINE ----------------------------- */
  {
    id: 'k1',
    type: 'combine',
    prompt: 'Slå ihop de två meningarna till en!',
    sources: ['Hunden springer.', 'Hunden är glad.'],
    scene: { bg: 'meadow', actors: [{ s: 'dog', x: 300, y: 370, size: 170, anim: 'swim', to: [260, 0] }] },
    answers: ['Den glada hunden springer.'],
    extra: ['är'],
    hint: 'Säg "Den glada hunden" och sedan vad den gör.',
  },
  {
    id: 'k2',
    type: 'combine',
    prompt: 'Slå ihop de två meningarna till en!',
    sources: ['Fisken simmar.', 'Fisken är liten.'],
    scene: { bg: 'sea', actors: [{ s: 'fish', x: 260, y: 260, size: 110, anim: 'swim', to: [300, 0] }] },
    answers: ['Den lilla fisken simmar.'],
    extra: ['liten'],
    hint: 'Det heter "den lilla fisken", inte "den liten fisken".',
  },
  {
    id: 'k3',
    type: 'combine',
    prompt: 'Slå ihop med ordet och!',
    sources: ['Flickan sparkar bollen.', 'Pojken sparkar bollen.'],
    scene: {
      bg: 'stadium',
      actors: [
        { s: 'girl', x: 220, y: 360, size: 170, anim: 'hop' },
        { s: 'boy', x: 380, y: 360, size: 170, anim: 'hop', delay: 0.2 },
        { s: 'ball', x: 520, y: 420, size: 70, anim: 'roll', to: [200, 0], delay: 0.4 },
      ],
    },
    answers: ['Flickan och pojken sparkar bollen.', 'Pojken och flickan sparkar bollen.'],
    hint: 'Vilka sparkar bollen? Båda två – med "och" emellan.',
  },
  {
    id: 'k4',
    type: 'combine',
    prompt: 'Slå ihop med ordet och!',
    sources: ['Draken är stor.', 'Draken är snäll.'],
    scene: { bg: 'magic', actors: [{ s: 'dragon', x: 400, y: 320, size: 240, anim: 'dance' }] },
    answers: ['Draken är stor och snäll.', 'Draken är snäll och stor.'],
    hint: '"Draken är" behövs bara en gång.',
  },
  {
    id: 'k5',
    type: 'combine',
    prompt: 'Slå ihop med ordet och!',
    sources: ['Solen skiner.', 'Barnen badar.'],
    scene: {
      bg: 'beach',
      actors: [
        { s: 'sun', x: 130, y: 100, size: 130, anim: 'spin' },
        { s: 'girl', x: 400, y: 380, size: 150, anim: 'hop' },
        { s: 'boy', x: 560, y: 380, size: 150, anim: 'hop', delay: 0.2 },
      ],
    },
    answers: ['Solen skiner och barnen badar.', 'Barnen badar och solen skiner.'],
    hint: 'Sätt "och" mellan de två meningarna.',
  },

  /* ----------------------------- MISSING ----------------------------- */
  {
    id: 'm1',
    type: 'missing',
    prompt: 'Vilket ord saknas?',
    scene: {
      bg: 'forest',
      actors: [
        { s: 'tree', x: 420, y: 300, size: 300 },
        { s: 'bird', x: 440, y: 200, size: 100, anim: 'hop' },
      ],
    },
    start: 'Fågeln _ i trädet.',
    answers: ['Fågeln sitter i trädet.', 'Fågeln sjunger i trädet.'],
    extra: ['sitter', 'sjunger', 'simmar'],
    hint: 'Kan en fågel simma i ett träd?',
  },
  {
    id: 'm2',
    type: 'missing',
    prompt: 'Vilket ord saknas?',
    scene: {
      bg: 'beach',
      actors: [
        { s: 'sun', x: 600, y: 130, size: 170, anim: 'spin' },
        { s: 'umbrella', x: 260, y: 370, size: 170 },
      ],
    },
    start: 'Solen _ på himlen.',
    answers: ['Solen skiner på himlen.', 'Solen lyser på himlen.'],
    extra: ['skiner', 'lyser', 'äter'],
  },
  {
    id: 'm3',
    type: 'missing',
    prompt: 'Vilket ord saknas?',
    scene: {
      bg: 'meadow',
      actors: [
        { s: 'rabbit', x: 330, y: 360, size: 180, anim: 'hop' },
        { s: 'carrot', x: 470, y: 400, size: 90, rot: 30, anim: 'vanish', delay: 0.9 },
      ],
    },
    start: 'Kaninen äter en _.',
    answers: ['Kaninen äter en morot.'],
    extra: ['morot', 'bil', 'moln'],
    hint: 'Titta på bilden. Vad äter kaninen?',
  },
  {
    id: 'm4',
    type: 'missing',
    prompt: 'Vilket ord saknas?',
    scene: {
      bg: 'snow',
      actors: [
        { s: 'snowman', x: 400, y: 330, size: 230, anim: 'wiggle' },
        { s: 'hat', x: 560, y: 420, size: 90, anim: 'hop', delay: 0.4 },
      ],
    },
    start: 'Snögubben har en _ hatt.',
    answers: ['Snögubben har en svart hatt.'],
    extra: ['svart', 'grön', 'gul'],
    hint: 'Vilken färg har hatten?',
  },

  /* ----------------------------- LONGER ----------------------------- */
  {
    id: 'l1',
    type: 'longer',
    prompt: 'Gör meningen längre!',
    scene: {
      bg: 'meadow',
      actors: [{ s: 'dog', x: 300, y: 370, size: 150, anim: 'swim', to: [240, 0] }],
    },
    start: 'En hund springer.',
    extra: ['liten', 'glad', 'snabbt'],
    answers: [
      'En liten hund springer.',
      'En glad hund springer.',
      'En hund springer snabbt.',
      'En liten hund springer snabbt.',
      'En glad hund springer snabbt.',
      'En glad liten hund springer.',
      'En liten glad hund springer.',
      'En glad liten hund springer snabbt.',
      'En liten glad hund springer snabbt.',
    ],
    hint: 'Hur ser hunden ut? Lägg ett ord framför "hund".',
  },
  {
    id: 'l2',
    type: 'longer',
    prompt: 'Gör meningen längre!',
    scene: {
      bg: 'sea',
      actors: [{ s: 'fish', x: 260, y: 250, size: 130, anim: 'swim', to: [300, 30] }],
    },
    start: 'En fisk simmar.',
    extra: ['liten', 'i', 'havet'],
    answers: [
      'En liten fisk simmar.',
      'En fisk simmar i havet.',
      'En liten fisk simmar i havet.',
      'I havet simmar en fisk.',
      'I havet simmar en liten fisk.',
    ],
    hint: 'Var simmar fisken?',
  },
  {
    id: 'l3',
    type: 'longer',
    prompt: 'Gör meningen längre!',
    scene: {
      bg: 'lab',
      actors: [{ s: 'robot', x: 400, y: 330, size: 210, anim: 'dance' }],
    },
    start: 'Roboten dansar.',
    extra: ['glatt', 'i', 'verkstaden'],
    answers: [
      'Roboten dansar glatt.',
      'Roboten dansar i verkstaden.',
      'Roboten dansar glatt i verkstaden.',
      'I verkstaden dansar roboten.',
      'I verkstaden dansar roboten glatt.',
    ],
    hint: 'Hur dansar roboten? Var dansar den?',
  },

  /* ----------------------------- SILLY ----------------------------- */
  {
    id: 's1',
    type: 'silly',
    prompt: 'Hoppsan! Rätta den tokiga meningen.',
    scene: {
      bg: 'sea',
      actors: [{ s: 'fish', x: 380, y: 260, size: 170, anim: 'swim', to: [160, 0] }],
    },
    start: 'Fisken flyger i havet.',
    extra: ['simmar'],
    answers: ['Fisken simmar i havet.'],
    hint: 'Kan fiskar flyga? Byt ut ett ord.',
  },
  {
    id: 's2',
    type: 'silly',
    prompt: 'Hoppsan! Rätta den tokiga meningen.',
    scene: {
      bg: 'stadium',
      actors: [
        { s: 'boy', x: 280, y: 360, size: 180, anim: 'hop' },
        { s: 'ball', x: 400, y: 420, size: 70, anim: 'roll', to: [260, 0], delay: 0.3 },
      ],
    },
    start: 'Bollen sparkar pojken.',
    answers: ['Pojken sparkar bollen.'],
    hint: 'Vem sparkar? Byt plats på två ord.',
  },
  {
    id: 's3',
    type: 'silly',
    prompt: 'Hoppsan! Rätta den tokiga meningen.',
    scene: {
      bg: 'sea',
      actors: [{ s: 'whale', x: 400, y: 270, size: 260, anim: 'float' }],
    },
    start: 'Valen bor i skogen.',
    extra: ['havet', 'sängen'],
    answers: ['Valen bor i havet.'],
    hint: 'Var bor en val på riktigt?',
  },

  /* ----------------------------- PUNCT ----------------------------- */
  {
    id: 'p1',
    type: 'punct',
    prompt: 'Lägg till stor bokstav och ett tecken.',
    scene: {
      bg: 'forest',
      actors: [{ s: 'fox', x: 400, y: 340, size: 230, anim: 'wiggle' }],
    },
    start: 'vad heter du _',
    extra: ['.', '?', '!'],
    answers: ['Vad heter du?'],
    hint: 'Det är en fråga. Vilket tecken passar?',
  },
  {
    id: 'p2',
    type: 'punct',
    prompt: 'Lägg till stor bokstav och ett tecken.',
    scene: {
      bg: 'meadow',
      actors: [
        { s: 'house', x: 540, y: 330, size: 230 },
        { s: 'fox', x: 280, y: 370, size: 170, anim: 'hop' },
      ],
    },
    start: 'saga bor i ett hus _',
    names: ['Saga'],
    extra: ['.', '?', '!'],
    answers: ['Saga bor i ett hus.'],
    hint: 'Saga är ett namn. Namn börjar med stor bokstav.',
  },
  {
    id: 'p3',
    type: 'punct',
    prompt: 'Lägg till stor bokstav och ett tecken.',
    scene: {
      bg: 'magic',
      actors: [
        { s: 'rainbow', x: 400, y: 260, size: 380, anim: 'grow' },
        { s: 'rabbit', x: 200, y: 400, size: 130, anim: 'hop', delay: 0.3 },
      ],
    },
    start: 'vilken fin regnbåge _',
    extra: ['.', '?', '!'],
    answers: ['Vilken fin regnbåge!', 'Vilken fin regnbåge.'],
    hint: 'Man blir glad och förvånad. Vilket tecken visar det?',
  },

  /* ----------------------------- CHOOSE ----------------------------- */
  {
    id: 'c1',
    type: 'choose',
    prompt: 'Välj ord och bygg din egen mening!',
    scene: { bg: 'meadow', actors: [] },
    answers: ['Katten hoppar {på ängen}.'],
    columns: [
      {
        label: 'Vem?',
        options: [
          { text: 'Katten', sticker: 'cat' },
          { text: 'Hunden', sticker: 'dog' },
          { text: 'Grodan', sticker: 'frog' },
        ],
      },
      {
        label: 'Gör vad?',
        options: [
          { text: 'hoppar', anim: 'hop' },
          { text: 'dansar', anim: 'dance' },
          { text: 'sover', anim: 'float' },
        ],
      },
      {
        label: 'Var?',
        options: [
          { text: 'på ängen', bg: 'meadow' },
          { text: 'i skogen', bg: 'forest' },
          { text: 'på stranden', bg: 'beach' },
        ],
      },
    ],
  },
  {
    id: 'c2',
    type: 'choose',
    prompt: 'Välj ord och bygg din egen mening!',
    scene: { bg: 'space', actors: [] },
    answers: ['Roboten flyger {i rymden}.'],
    columns: [
      {
        label: 'Vem?',
        options: [
          { text: 'Roboten', sticker: 'robot' },
          { text: 'Astronauten', sticker: 'astronaut' },
          { text: 'Utomjordingen', sticker: 'alien' },
        ],
      },
      {
        label: 'Gör vad?',
        options: [
          { text: 'flyger', anim: 'fly' },
          { text: 'dansar', anim: 'dance' },
          { text: 'hoppar', anim: 'hop' },
        ],
      },
      {
        label: 'Var?',
        options: [
          { text: 'på månen', bg: 'moon' },
          { text: 'i rymden', bg: 'space' },
          { text: 'i staden', bg: 'city' },
        ],
      },
    ],
  },
  {
    id: 'c3',
    type: 'choose',
    prompt: 'Välj ord och bygg din egen mening!',
    scene: { bg: 'magic', actors: [] },
    answers: ['Draken sover {i sagolandet}.'],
    columns: [
      {
        label: 'Vem?',
        options: [
          { text: 'Draken', sticker: 'dragon' },
          { text: 'Enhörningen', sticker: 'unicorn' },
          { text: 'Kaninen', sticker: 'rabbit' },
        ],
      },
      {
        label: 'Gör vad?',
        options: [
          { text: 'sover', anim: 'float' },
          { text: 'dansar', anim: 'dance' },
          { text: 'snurrar', anim: 'spin' },
        ],
      },
      {
        label: 'Var?',
        options: [
          { text: 'i sagolandet', bg: 'magic' },
          { text: 'i snön', bg: 'snow' },
          { text: 'på natten', bg: 'night' },
        ],
      },
    ],
  },

  /* ----------------------------- DESCRIBE ----------------------------- */
  {
    id: 'd1',
    type: 'describe',
    prompt: 'Beskriv bilden!',
    scene: {
      bg: 'room',
      actors: [{ s: 'apple', x: 400, y: 320, size: 260, anim: 'grow' }],
    },
    start: 'Äpplet är',
    extra: ['rött', 'stort', 'och', 'grönt', '.'],
    answers: ['Äpplet är rött.', 'Äpplet är stort.', 'Äpplet är rött och stort.', 'Äpplet är stort och rött.'],
    hint: 'Vilken färg har äpplet? Är det stort eller litet?',
  },
  {
    id: 'd2',
    type: 'describe',
    prompt: 'Beskriv bilden!',
    scene: {
      bg: 'snow',
      actors: [{ s: 'snowman', x: 400, y: 320, size: 260, anim: 'dance' }],
    },
    start: 'Snögubben är',
    extra: ['glad', 'vit', 'och', 'ledsen', '.'],
    answers: ['Snögubben är glad.', 'Snögubben är vit.', 'Snögubben är glad och vit.', 'Snögubben är vit och glad.'],
    hint: 'Ler snögubben? Vilken färg har snö?',
  },
  {
    id: 'd3',
    type: 'describe',
    prompt: 'Beskriv bilden!',
    scene: {
      bg: 'night',
      actors: [
        { s: 'moon', x: 560, y: 150, size: 170, anim: 'grow' },
        { s: 'star', x: 200, y: 120, size: 80, anim: 'spin', delay: 0.2 },
        { s: 'star', x: 330, y: 70, size: 60, anim: 'spin', delay: 0.5 },
      ],
    },
    start: 'Månen',
    extra: ['lyser', 'på', 'natten', 'sover', '.'],
    answers: ['Månen lyser på natten.', 'Månen sover på natten.', 'Månen lyser.', 'Månen sover.'],
    hint: 'Vad gör månen? När syns den?',
  },

  /* ----------------------------- WRITE ----------------------------- */
  {
    id: 'w1',
    type: 'write',
    prompt: 'Skriv en mening om bilden.',
    scene: {
      bg: 'room',
      actors: [
        { s: 'girl', x: 300, y: 350, size: 200, anim: 'hop' },
        { s: 'cake', x: 520, y: 400, size: 150, anim: 'grow', delay: 0.3 },
      ],
    },
    answers: ['Flickan har en stor tårta.', 'Flickan har en tårta.'],
    starter: 'Flickan',
    support: ['har', 'en', 'stor', 'tårta', 'glad', 'äter'],
  },
  {
    id: 'w2',
    type: 'write',
    prompt: 'Skriv en mening om bilden.',
    scene: {
      bg: 'beach',
      actors: [
        { s: 'sun', x: 140, y: 100, size: 130, anim: 'spin' },
        { s: 'boat', x: 480, y: 270, size: 180, anim: 'swim', to: [140, 0] },
      ],
    },
    answers: ['Båten seglar på havet.'],
    starter: 'Båten',
    support: ['seglar', 'på', 'havet', 'solen', 'skiner'],
  },
  {
    id: 'w3',
    type: 'write',
    prompt: 'Skriv en mening om bilden.',
    scene: {
      bg: 'magic',
      actors: [
        { s: 'rainbow', x: 470, y: 280, size: 320 },
        { s: 'unicorn', x: 220, y: 370, size: 190, anim: 'fly', to: [440, -10] },
      ],
    },
    answers: ['Enhörningen hoppar över regnbågen.'],
    starter: 'Enhörningen',
    support: ['hoppar', 'över', 'regnbågen', 'vacker', 'flyger'],
  },
]

export const SENTENCE_MAP = Object.fromEntries(SENTENCES.map((s) => [s.id, s]))
export const SENTENCE_TYPES: SentenceType[] = ['build', 'combine', 'missing', 'longer', 'silly', 'punct', 'choose', 'describe', 'write']

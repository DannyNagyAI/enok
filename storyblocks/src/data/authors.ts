/**
 * Författarhemligheter.
 *
 * Innehållet är skrivet utifrån väldokumenterade och allmänt kända
 * uppgifter. Inga påhittade citat används. Varje kort har status
 * `reviewed: false` tills det faktagranskats av redaktör/pedagog
 * före publicering – se README.
 */
export interface AuthorCard {
  id: string
  name: string
  years: string
  secret: string
  story: string[]
  challenge: string
  sticker: string
  color: string
  reviewed: boolean
}

export const AUTHORS: AuthorCard[] = [
  {
    id: 'lindgren',
    name: 'Astrid Lindgren',
    years: '1907–2002',
    secret: 'Börja med ett tokigt namn',
    story: [
      'En dag var Astrids dotter Karin sjuk i sängen.',
      'Karin bad sin mamma berätta om Pippi Långstrump. Namnet hade Karin hittat på själv!',
      'Astrid började berätta om en flicka som var lika tokig som namnet. Så föddes Pippi.',
    ],
    challenge: 'Hitta på ett tokigt namn på en figur. Vad gör en figur som heter så?',
    sticker: 'girl',
    color: '#ff8a3d',
    reviewed: false,
  },
  {
    id: 'tolkien',
    name: 'J.R.R. Tolkien',
    years: '1892–1973',
    secret: 'Skapa en egen värld',
    story: [
      'Tolkien var lärare. En gång när han rättade prov hittade han ett tomt papper.',
      'Där skrev han en mening om en hobbit som bodde i ett hål i marken.',
      'Han ritade kartor och hittade till och med på egna språk till sin fantasivärld.',
    ],
    challenge: 'Rita en karta över din egen värld. Vad heter platserna?',
    sticker: 'dragon',
    color: '#5fc46a',
    reviewed: false,
  },
  {
    id: 'potter',
    name: 'Beatrix Potter',
    years: '1866–1943',
    secret: 'Ge djuren egna personligheter',
    story: [
      'Beatrix Potter älskade djur och hade kaniner som husdjur. Hon ritade dem ofta.',
      'En gång skrev hon ett brev med bilder till en sjuk pojke som hette Noel.',
      'I brevet berättade hon om en kanin som hette Peter. Brevet blev sedan boken om Pelle Kanin.',
    ],
    challenge: 'Välj ett djur. Ge det ett namn, en favoritsak och något det är rädd för.',
    sticker: 'rabbit',
    color: '#4f8df5',
    reviewed: false,
  },
  {
    id: 'dahl',
    name: 'Roald Dahl',
    years: '1916–1990',
    secret: 'Spara dina idéer',
    story: [
      'Roald Dahl skrev ner sina idéer i en skrivbok så att han inte skulle glömma dem.',
      'Han skrev sina böcker i en liten skrivarstuga i trädgården.',
    ],
    challenge: 'Gör en egen idébok. Skriv eller rita en ny idé när du kommer på en.',
    sticker: 'book',
    color: '#b072f0',
    reviewed: false,
  },
  {
    id: 'jansson',
    name: 'Tove Jansson',
    years: '1914–2001',
    secret: 'Rita och skriv tillsammans',
    story: [
      'Tove Jansson både skrev och ritade böckerna om Mumintrollen.',
      'Hon var också konstnär och målade tavlor.',
      'På somrarna bodde hon ofta på en liten ö ute i havet.',
    ],
    challenge: 'Rita din figur först. Skriv sedan en mening om vad den tycker om.',
    sticker: 'whale',
    color: '#2bb3a3',
    reviewed: false,
  },
  {
    id: 'seuss',
    name: 'Dr. Seuss',
    years: '1904–1991',
    secret: 'Få ord kan räcka långt',
    story: [
      'Dr. Seuss fick en utmaning: skriv en hel bok med bara 50 olika ord.',
      'Han klarade det! Boken heter Green Eggs and Ham – på svenska ungefär Gröna ägg och skinka.',
    ],
    challenge: 'Skriv en liten saga med bara orden i dina ordblock.',
    sticker: 'egg',
    color: '#ff6f91',
    reviewed: false,
  },
  {
    id: 'beskow',
    name: 'Elsa Beskow',
    years: '1874–1953',
    secret: 'Låt naturen bli levande',
    story: [
      'Elsa Beskow skrev och målade bilderböcker.',
      'I hennes sagor bor små barn i skogen, och blommor och svampar kan bli levande – som i Tomtebobarnen.',
    ],
    challenge: 'Välj något i naturen. Vad skulle det säga om det kunde prata?',
    sticker: 'mushroom',
    color: '#ff9f2e',
    reviewed: false,
  },
]
